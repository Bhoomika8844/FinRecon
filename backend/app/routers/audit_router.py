
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter(
    prefix="/api/v1/audit",
    tags=["Audit Trail"]
)


@router.get("")
def get_audit_logs(db: Session = Depends(get_db)):

    query = text("""
        SELECT
            a.id,
            a.user_id,
            u.full_name,
            a.action,
            a.entity_type,
            a.entity_id,
            a.details,
            a.created_at
        FROM audit_logs a
        LEFT JOIN users u ON a.user_id = u.id
        ORDER BY a.created_at DESC, a.id DESC
    """)

    rows = db.execute(query).mappings().all()

    return [
        {
            "id": row["id"],
            "user": {
                "id": row["user_id"],
                "fullName": row["full_name"]
            } if row["user_id"] else None,
            "action": row["action"],
            "entityType": row["entity_type"],
            "entityId": row["entity_id"],
            "details": row["details"],
            "createdAt": row["created_at"]
        }
        for row in rows
    ]
