
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from difflib import SequenceMatcher


# ---------------- CONFIGURATION ----------------

PRICE_TOLERANCE = Decimal("0.01")
QUANTITY_TOLERANCE = Decimal("0.0001")
MONEY_PRECISION = Decimal("0.01")


# ---------------- DECIMAL HELPERS ----------------

def to_decimal(value, default="0"):
    """Safely convert numeric values to Decimal."""
    if value is None or value == "":
        return Decimal(default)

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        return Decimal(default)


def money(value):
    """Round money to two decimal places."""
    return to_decimal(value).quantize(
        MONEY_PRECISION,
        rounding=ROUND_HALF_UP
    )


def output_number(value):
    """Convert Decimal to JSON/database-friendly number."""
    return float(value)


# ---------------- DESCRIPTION MATCHING ----------------

def normalize(value):
    return " ".join(
        (value or "").lower().strip().split()
    )


def descriptions_match(first, second):
    first = normalize(first)
    second = normalize(second)

    if not first or not second:
        return False

    if first == second:
        return True

    similarity = SequenceMatcher(
        None, first, second
    ).ratio()

    return similarity >= 0.75


def find_matching_item(items, description):
    return next(
        (
            item for item in items
            if descriptions_match(
                item.get("description"),
                description
            )
        ),
        None
    )


def find_unused_matching_item(items, description, used):
    """Find a matching item that has not already been consumed."""
    for index, item in enumerate(items):
        if index in used:
            continue

        if descriptions_match(
            item.get("description"),
            description
        ):
            return index, item

    return None, None


# ---------------- RECONCILIATION ENGINE ----------------

def reconcile_documents(
    po,
    grn,
    invoice,
    price_tolerance=PRICE_TOLERANCE,
    quantity_tolerance=QUANTITY_TOLERANCE,
):
    exceptions = []
    partial_delivery_items = []

    amount_at_risk = Decimal("0")

    po_items = po.get("items") or []
    grn_items = grn.get("items") or []
    invoice_items = invoice.get("items") or []

    used_po_items = set()
    used_grn_items = set()
    seen_invoice_descriptions = set()

    price_tolerance = to_decimal(price_tolerance)
    quantity_tolerance = to_decimal(quantity_tolerance)

    for invoice_item in invoice_items:

        description = invoice_item.get("description")
        normalized_description = normalize(description)

        # Detect repeated invoice line descriptions.
        if normalized_description in seen_invoice_descriptions:
            exceptions.append({
                "item": description,
                "issue": "Duplicate invoice line item",
                "exception_type": "DUPLICATE_INVOICE_LINE",
                "amount_at_risk": 0.0,
            })
            continue

        seen_invoice_descriptions.add(normalized_description)

        # Find corresponding PO and GRN items.
        po_index, po_item = find_unused_matching_item(
            po_items,
            description,
            used_po_items
        )

        grn_index, grn_item = find_unused_matching_item(
            grn_items,
            description,
            used_grn_items
        )

        if po_item is None or grn_item is None:
            exceptions.append({
                "item": description,
                "issue": "Matching PO or GRN item not found",
                "exception_type": "MISSING_MATCHED_ITEM",
                "amount_at_risk": 0.0,
            })
            continue

        used_po_items.add(po_index)
        used_grn_items.add(grn_index)

        # Read quantities and prices.
        ordered_qty = to_decimal(
            po_item.get("quantity")
        )

        billed_qty = to_decimal(
            invoice_item.get("quantity")
        )

        # Prefer accepted quantity if supplied.
        if grn_item.get("accepted_quantity") is not None:
            received_qty = to_decimal(
                grn_item.get("accepted_quantity")
            )
        else:
            received_qty = to_decimal(
                grn_item.get("quantity")
            )

            rejected_qty = to_decimal(
                grn_item.get("rejected_quantity")
            )

            received_qty = max(
                Decimal("0"),
                received_qty - rejected_qty
            )

        po_price = to_decimal(
            po_item.get("unit_price")
        )

        invoice_price = to_decimal(
            invoice_item.get("unit_price")
        )

        # Reject invalid negative values.
        if min(
            ordered_qty,
            received_qty,
            billed_qty,
            po_price,
            invoice_price
        ) < 0:

            exceptions.append({
                "item": description,
                "issue": "Negative quantity or price detected",
                "exception_type": "INVALID_DOCUMENT_VALUE",
                "amount_at_risk": 0.0,
            })
            continue

        # ---------------- PARTIAL DELIVERY ----------------

        if received_qty + quantity_tolerance < ordered_qty:
            partial_delivery_items.append({
                "item": description,
                "ordered_quantity": output_number(ordered_qty),
                "received_quantity": output_number(received_qty),
                "remaining_quantity": output_number(
                    ordered_qty - received_qty
                ),
            })

        # ---------------- QUANTITY CHECK ----------------

        if billed_qty > received_qty + quantity_tolerance:

            excess_qty = billed_qty - received_qty

            risk = money(excess_qty * po_price)

            amount_at_risk += risk

            exceptions.append({
                "item": description,
                "issue": "Invoice quantity exceeds received quantity",
                "exception_type": "QUANTITY_MISMATCH",
                "ordered_quantity": output_number(ordered_qty),
                "received_quantity": output_number(received_qty),
                "billed_quantity": output_number(billed_qty),
                "excess_quantity": output_number(excess_qty),
                "amount_at_risk": output_number(risk),
            })

        # ---------------- ORDER QUANTITY CHECK ----------------

        if billed_qty > ordered_qty + quantity_tolerance:

            exceptions.append({
                "item": description,
                "issue": "Invoice quantity exceeds ordered quantity",
                "exception_type": "ORDER_QUANTITY_MISMATCH",
                "ordered_quantity": output_number(ordered_qty),
                "billed_quantity": output_number(billed_qty),
                "amount_at_risk": 0.0,
            })

        # ---------------- PRICE CHECK ----------------

        if invoice_price > po_price + price_tolerance:

            price_difference = invoice_price - po_price

            price_risk = money(
                billed_qty * price_difference
            )

            amount_at_risk += price_risk

            exceptions.append({
                "item": description,
                "issue": "Invoice unit price exceeds PO price",
                "exception_type": "PRICE_MISMATCH",
                "po_unit_price": output_number(po_price),
                "invoice_unit_price": output_number(invoice_price),
                "amount_at_risk": output_number(price_risk),
            })

    # ---------------- FINAL RESULT ----------------

    final_amount_at_risk = money(amount_at_risk)

    return {
        "status": "exception" if exceptions else "verified",
        "amount_at_risk": output_number(final_amount_at_risk),
        "exception_count": len(exceptions),
        "exceptions": exceptions,
        "partial_delivery_items": partial_delivery_items,
    }
