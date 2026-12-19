
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter(prefix="/api/v1", tags=["Users and Approvals"])


@router.get("/users")
def get_users(db: Session = Depends(get_db)):
    query = text("""
        SELECT id, full_name, email, role, active
        FROM users
        WHERE active = TRUE
        ORDER BY id
    """)

    rows = db.execute(query).mappings().all()

    return [
        {
            "id": row["id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "role": row["role"],
            "active": row["active"]
        }
        for row in rows
    ]


@router.post("/approvals")
def create_approval(data: dict, db: Session = Depends(get_db)):
    exception_id = (data.get("exceptionCase") or {}).get("id")
    reviewer_id = (data.get("reviewer") or {}).get("id")
    decision = str(data.get("decision", "")).upper()
    comments = data.get("comments")

    allowed_decisions = {
        "APPROVED",
        "REJECTED",
        "NEEDS_CLARIFICATION"
    }

    if not exception_id or not reviewer_id:
        raise HTTPException(
            status_code=400,
            detail="Exception ID and reviewer ID are required."
        )

    if decision not in allowed_decisions:
        raise HTTPException(
            status_code=400,
            detail="Invalid approval decision."
        )

    exception = db.execute(
        text("""
            SELECT id, status
            FROM exception_cases
            WHERE id = :id
            FOR UPDATE
        """),
        {"id": exception_id}
    ).mappings().first()

    if not exception:
        raise HTTPException(
            status_code=404,
            detail="Exception not found."
        )

    reviewer = db.execute(
        text("""
            SELECT id
            FROM users
            WHERE id = :id AND active = TRUE
        """),
        {"id": reviewer_id}
    ).first()

    if not reviewer:
        raise HTTPException(
            status_code=400,
            detail="Active reviewer not found."
        )

    # Use only statuses permitted by the database constraint.
    if decision == "APPROVED":
        new_status = "RESOLVED"
    elif decision == "REJECTED":
        new_status = "REJECTED"
    else:
        new_status = "UNDER_REVIEW"

    try:
        approval_result = db.execute(
            text("""
                INSERT INTO approvals (
                    exception_case_id,
                    reviewer_id,
                    decision,
                    comments,
                    decided_at
                )
                VALUES (
                    :exception_id,
                    :reviewer_id,
                    :decision,
                    :comments,
                    NOW()
                )
                RETURNING id
            """),
            {
                "exception_id": exception_id,
                "reviewer_id": reviewer_id,
                "decision": decision,
                "comments": comments
            }
        ).mappings().first()

        db.execute(
            text("""
                UPDATE exception_cases
                SET status = :status
                WHERE id = :id
            """),
            {
                "status": new_status,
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
                    :user_id,
                    :action,
                    'EXCEPTION',
                    :entity_id,
                    CAST(:details AS JSONB),
                    NOW()
                )
            """),
            {
                "user_id": reviewer_id,
                "action": decision,
                "entity_id": exception_id,
                "details": json.dumps({
                    "approvalId": approval_result["id"],
                    "decision": decision,
                    "comments": comments,
                    "previousStatus": exception["status"],
                    "newStatus": new_status
                })
            }
        )

        db.commit()

        return {
            "success": True,
            "message": "Approval decision saved successfully.",
            "approvalId": approval_result["id"],
            "exceptionId": exception_id,
            "decision": decision,
            "status": new_status
        }

    except Exception:
        db.rollback()
        raise
