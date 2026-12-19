
import json
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db


router = APIRouter(
    prefix="/api/v1/reconciliation",
    tags=["Reconciliation"]
)


def parse_date(value, field_name):
    if not value:
        raise HTTPException(
            status_code=422,
            detail=f"{field_name} is missing. Please check document extraction."
        )

    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid date for {field_name}: {value}"
        )


def money(value):
    try:
        return Decimal(str(value or 0))
    except (InvalidOperation, ValueError):
        raise HTTPException(
            status_code=422,
            detail="Invalid monetary value in extracted document."
        )


def json_items(document):
    items = document.get("items") or []
    return json.dumps(items, default=str)


def severity_for(amount):
    if amount >= Decimal("100000"):
        return "CRITICAL"
    if amount >= Decimal("25000"):
        return "HIGH"
    if amount > 0:
        return "MEDIUM"
    return "LOW"


@router.post("/save")
def save_reconciliation(data: dict, db: Session = Depends(get_db)):
    vendor_id = data.get("vendor_id")
    po = data.get("purchase_order") or {}
    grn = data.get("goods_received_note") or {}
    invoice = data.get("vendor_invoice") or {}
    result = data.get("reconciliation_result") or {}

    if not vendor_id:
        raise HTTPException(status_code=422, detail="Vendor ID is required.")

    if not po.get("document_number") and not po.get("po_number"):
        raise HTTPException(status_code=422, detail="PO number is missing.")

    po_number = po.get("po_number") or po.get("document_number")
    grn_number = grn.get("grn_number") or grn.get("document_number")
    invoice_number = (
        invoice.get("invoice_number") or invoice.get("document_number")
    )

    if not grn_number or not invoice_number:
        raise HTTPException(
            status_code=422,
            detail="GRN number or invoice number is missing."
        )

    po_date = parse_date(po.get("document_date"), "PO date")
    grn_date = parse_date(grn.get("document_date"), "GRN received date")
    invoice_date = parse_date(
        invoice.get("document_date"),
        "Invoice date"
    )

    due_date = None
    if invoice.get("due_date"):
        due_date = parse_date(invoice["due_date"], "Invoice due date")

    po_total = money(po.get("total_amount"))
    invoice_subtotal = money(invoice.get("subtotal"))
    invoice_tax = money(invoice.get("tax_amount"))
    invoice_total = money(invoice.get("total_amount"))

    exceptions = result.get("exceptions") or []
    result_status = str(result.get("status", "")).lower()

    if result_status not in {"verified", "exception"}:
        raise HTTPException(
            status_code=422,
            detail="A valid reconciliation result is required."
        )

    db_status = "MATCHED" if result_status == "verified" else "MISMATCHED"

    quantity_mismatch = any(
        "quantity" in str(item.get("issue", "")).lower()
        for item in exceptions
    )
    price_mismatch = any(
        "price" in str(item.get("issue", "")).lower()
        for item in exceptions
    )

    total_exposure = money(result.get("amount_at_risk"))

    try:
        # Validate vendor.
        vendor = db.execute(
            text("""
                SELECT id
                FROM vendors
                WHERE id = :vendor_id
            """),
            {"vendor_id": vendor_id}
        ).first()

        if not vendor:
            raise HTTPException(status_code=404, detail="Vendor not found.")

        # Prevent accidental duplicate document records.
        duplicate = db.execute(
            text("""
                SELECT
                    EXISTS (
                        SELECT 1 FROM purchase_orders
                        WHERE po_number = :po_number
                    ) AS po_exists,
                    EXISTS (
                        SELECT 1 FROM goods_receipts
                        WHERE grn_number = :grn_number
                    ) AS grn_exists,
                    EXISTS (
                        SELECT 1 FROM invoices
                        WHERE invoice_number = :invoice_number
                    ) AS invoice_exists
            """),
            {
                "po_number": po_number,
                "grn_number": grn_number,
                "invoice_number": invoice_number
            }
        ).mappings().first()

        if duplicate["po_exists"] or duplicate["grn_exists"] or duplicate["invoice_exists"]:
            raise HTTPException(
                status_code=409,
                detail=(
                    "One or more document numbers already exist. "
                    "Use new document numbers or review the existing records."
                )
            )

        # 1. Save Purchase Order.
        po_row = db.execute(
            text("""
                INSERT INTO purchase_orders (
                    po_number, vendor_id, order_date,
                    currency, items, total_amount, status
                )
                VALUES (
                    :po_number, :vendor_id, :order_date,
                    :currency, CAST(:items AS JSONB), :total_amount, 'OPEN'
                )
                RETURNING id
            """),
            {
                "po_number": po_number,
                "vendor_id": vendor_id,
                "order_date": po_date,
                "currency": po.get("currency") or "INR",
                "items": json_items(po),
                "total_amount": po_total
            }
        ).mappings().first()

        po_id = po_row["id"]

        # 2. Save Goods Receipt Note.
        grn_row = db.execute(
            text("""
                INSERT INTO goods_receipts (
                    grn_number, purchase_order_id,
                    received_date, items, notes
                )
                VALUES (
                    :grn_number, :po_id,
                    :received_date, CAST(:items AS JSONB), :notes
                )
                RETURNING id
            """),
            {
                "grn_number": grn_number,
                "po_id": po_id,
                "received_date": grn_date,
                "items": json_items(grn),
                "notes": grn.get("notes")
            }
        ).mappings().first()

        # 3. Save Vendor Invoice.
        invoice_row = db.execute(
            text("""
                INSERT INTO invoices (
                    invoice_number, vendor_id, purchase_order_id,
                    invoice_date, due_date, currency, items,
                    subtotal, tax_amount, total_amount, status
                )
                VALUES (
                    :invoice_number, :vendor_id, :po_id,
                    :invoice_date, :due_date, :currency,
                    CAST(:items AS JSONB), :subtotal,
                    :tax_amount, :total_amount, :status
                )
                RETURNING id
            """),
            {
                "invoice_number": invoice_number,
                "vendor_id": vendor_id,
                "po_id": po_id,
                "invoice_date": invoice_date,
                "due_date": due_date,
                "currency": invoice.get("currency") or "INR",
                "items": json_items(invoice),
                "subtotal": invoice_subtotal,
                "tax_amount": invoice_tax,
                "total_amount": invoice_total,
                "status": "VERIFIED" if db_status == "MATCHED" else "UNDER_REVIEW"
            }
        ).mappings().first()

        invoice_id = invoice_row["id"]

        # 4. Save reconciliation result.
        reconciliation_row = db.execute(
            text("""
                INSERT INTO reconciliation_results (
                    invoice_id, purchase_order_id, status,
                    quantity_mismatch, price_mismatch, tax_mismatch,
                    total_exposure, summary, reconciled_at
                )
                VALUES (
                    :invoice_id, :po_id, :status,
                    :quantity_mismatch, :price_mismatch, FALSE,
                    :exposure, :summary, NOW()
                )
                RETURNING id
            """),
            {
                "invoice_id": invoice_id,
                "po_id": po_id,
                "status": db_status,
                "quantity_mismatch": quantity_mismatch,
                "price_mismatch": price_mismatch,
                "exposure": total_exposure,
                "summary": (
                    f"Reconciliation {result_status}. "
                    f"{len(exceptions)} exception(s) detected."
                )
            }
        ).mappings().first()

        reconciliation_id = reconciliation_row["id"]

        # 5. Save every detected exception.
        saved_exceptions = []

        for item in exceptions:
            issue = str(item.get("issue") or "Reconciliation mismatch")
            issue_lower = issue.lower()
            risk = money(item.get("amount_at_risk"))

            if "quantity" in issue_lower:
                exception_type = "QUANTITY_MISMATCH"
            elif "price" in issue_lower:
                exception_type = "PRICE_MISMATCH"
            else:
                exception_type = "DOCUMENT_MISMATCH"

            exception_row = db.execute(
                text("""
                    INSERT INTO exception_cases (
                        reconciliation_result_id,
                        exception_type, description,
                        expected_amount, actual_amount,
                        amount_at_risk, severity, status
                    )
                    VALUES (
                        :reconciliation_id,
                        :exception_type, :description,
                        :expected_amount, :actual_amount,
                        :risk, :severity, 'OPEN'
                    )
                    RETURNING id
                """),
                {
                    "reconciliation_id": reconciliation_id,
                    "exception_type": exception_type,
                    "description": (
                        f"{item.get('item') or 'Document item'}: {issue}"
                    ),
                    "expected_amount": (
                        money(item["expected_amount"])
                        if item.get("expected_amount") is not None
                        else None
                    ),
                    "actual_amount": (
                        money(item["actual_amount"])
                        if item.get("actual_amount") is not None
                        else None
                    ),
                    "risk": risk,
                    "severity": severity_for(risk)
                }
            ).mappings().first()

            saved_exceptions.append(exception_row["id"])

        # 6. Audit the saved reconciliation.
        db.execute(
            text("""
                INSERT INTO audit_logs (
                    user_id, action, entity_type, entity_id, details
                )
                VALUES (
                    NULL, 'RECONCILIATION_SAVED',
                    'INVOICE', :invoice_id, CAST(:details AS JSONB)
                )
            """),
            {
                "invoice_id": invoice_id,
                "details": json.dumps({
                    "purchaseOrderId": po_id,
                    "goodsReceiptId": grn_row["id"],
                    "invoiceId": invoice_id,
                    "reconciliationResultId": reconciliation_id,
                    "exceptionIds": saved_exceptions,
                    "status": db_status,
                    "amountAtRisk": str(total_exposure)
                })
            }
        )

        db.commit()

        return {
            "success": True,
            "message": "Reconciliation and related records saved.",
            "purchaseOrderId": po_id,
            "goodsReceiptId": grn_row["id"],
            "invoiceId": invoice_id,
            "reconciliationResultId": reconciliation_id,
            "exceptionIds": saved_exceptions,
            "status": db_status,
            "amountAtRisk": str(total_exposure)
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not save reconciliation: {str(exc)}"
        )
