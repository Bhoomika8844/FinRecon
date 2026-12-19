
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.core.database import get_db
from app.services.ai_assistant_service import generate_exception_explanation

router = APIRouter(
    prefix="/api/v1/exceptions",
    tags=["Exceptions"]
)


@router.get("")
def get_exceptions(db: Session = Depends(get_db)):
    query = text("""
        SELECT
            id,
            reconciliation_result_id,
            exception_type,
            description,
            expected_amount,
            actual_amount,
            amount_at_risk,
            severity,
            status,
            created_at
        FROM exception_cases
        ORDER BY id DESC
    """)

    rows = db.execute(query).mappings().all()

    return [
        {
            "id": row["id"],
            "reconciliationResultId": row["reconciliation_result_id"],
            "exceptionType": row["exception_type"],
            "description": row["description"],
            "expectedAmount": row["expected_amount"],
            "actualAmount": row["actual_amount"],
            "amountAtRisk": row["amount_at_risk"],
            "severity": row["severity"],
            "status": row["status"],
            "createdAt": row["created_at"]
        }
        for row in rows
    ]


@router.patch("/{exception_id}/status")
def update_exception_status(
    exception_id: int,
    status: str,
    db: Session = Depends(get_db)
):
    allowed_statuses = {
        "OPEN",
        "UNDER_REVIEW",
        "RESOLVED",
        "REJECTED"
    }

    status = status.upper()

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid exception status."
        )

    existing = db.execute(
        text("""
            SELECT id, status
            FROM exception_cases
            WHERE id = :id
            FOR UPDATE
        """),
        {"id": exception_id}
    ).mappings().first()

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Exception not found."
        )

    try:
        db.execute(
            text("""
                UPDATE exception_cases
                SET status = :status
                WHERE id = :id
            """),
            {
                "status": status,
                "id": exception_id
            }
        )

        db.execute(
            text("""
                INSERT INTO audit_logs (
                    user_id,
                    action,
                    entity_type,
                    entity_id,
                    details,
                    created_at
                )
                VALUES (
                    NULL,
                    'STATUS_UPDATED',
                    'EXCEPTION',
                    :entity_id,
                    CAST(:details AS JSONB),
                    NOW()
                )
            """),
            {
                "entity_id": exception_id,
                "details": json.dumps({
                    "previousStatus": existing["status"],
                    "newStatus": status
                })
            }
        )

        db.commit()

        return {
            "success": True,
            "message": "Exception status updated successfully.",
            "id": exception_id,
            "previousStatus": existing["status"],
            "status": status
        }

    except Exception:
        db.rollback()
        raise


@router.get("/{exception_id}/ai-explanation")
def get_ai_exception_explanation(
    exception_id: int,
    db: Session = Depends(get_db)
):
    query = text("""
        SELECT
            id,
            reconciliation_result_id,
            exception_type,
            description,
            expected_amount,
            actual_amount,
            amount_at_risk,
            severity,
            status,
            created_at
        FROM exception_cases
        WHERE id = :id
    """)

    exception = db.execute(
        query,
        {"id": exception_id}
    ).mappings().first()

    if not exception:
        raise HTTPException(
            status_code=404,
            detail="Exception not found."
        )

    exception_data = {
        "id": exception["id"],
        "reconciliation_result_id": exception["reconciliation_result_id"],
        "exception_type": exception["exception_type"],
        "description": exception["description"],
        "expected_amount": str(exception["expected_amount"])
        if exception["expected_amount"] is not None else None,
        "actual_amount": str(exception["actual_amount"])
        if exception["actual_amount"] is not None else None,
        "amount_at_risk": str(exception["amount_at_risk"]),
        "severity": exception["severity"],
        "status": exception["status"],
        "created_at": str(exception["created_at"])
    }

    try:
        ai_result = generate_exception_explanation(exception_data)

        return {
            "success": True,
            "exception": exception_data,
            "ai_explanation": ai_result
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="AI exception explanation is temporarily unavailable."
        )
