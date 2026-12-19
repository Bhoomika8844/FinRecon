
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.core.database import get_db


router = APIRouter(
    prefix="/api/v1",
    tags=["Dashboard"]
)


@router.get("/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):

    try:
        # ----------------------------------------
        # INVOICE AND RECONCILIATION SUMMARY
        # ----------------------------------------

        summary_query = text("""
            SELECT
                COUNT(*) AS total_invoices,

                COUNT(*) FILTER (
                    WHERE UPPER(COALESCE(latest.status, '')) = 'VERIFIED'
                      AND NOT EXISTS (
                          SELECT 1
                          FROM reconciliation_results rr2
                          JOIN exception_cases ec
                              ON ec.reconciliation_result_id = rr2.id
                          WHERE rr2.invoice_id = i.id
                            AND UPPER(ec.status) NOT IN (
                                'RESOLVED',
                                'CLOSED',
                                'APPROVED',
                                'REJECTED'
                            )
                      )
                ) AS verified_invoices,

                COUNT(*) FILTER (
                    WHERE EXISTS (
                        SELECT 1
                        FROM reconciliation_results rr2
                        JOIN exception_cases ec
                            ON ec.reconciliation_result_id = rr2.id
                        WHERE rr2.invoice_id = i.id
                          AND UPPER(ec.status) NOT IN (
                              'RESOLVED',
                              'CLOSED',
                              'APPROVED',
                              'REJECTED'
                          )
                    )
                ) AS exception_invoices,

                COUNT(*) FILTER (
                    WHERE UPPER(COALESCE(latest.status, '')) <> 'VERIFIED'
                      AND NOT EXISTS (
                          SELECT 1
                          FROM reconciliation_results rr2
                          JOIN exception_cases ec
                              ON ec.reconciliation_result_id = rr2.id
                          WHERE rr2.invoice_id = i.id
                            AND UPPER(ec.status) NOT IN (
                                'RESOLVED',
                                'CLOSED',
                                'APPROVED',
                                'REJECTED'
                            )
                      )
                ) AS pending_invoices

            FROM invoices i

            LEFT JOIN LATERAL (
                SELECT rr.status
                FROM reconciliation_results rr
                WHERE rr.invoice_id = i.id
                ORDER BY
                    rr.reconciled_at DESC NULLS LAST,
                    rr.created_at DESC
                LIMIT 1
            ) latest ON TRUE
        """)

        summary = db.execute(summary_query).mappings().one()

        # ----------------------------------------
        # OPEN EXCEPTIONS AND AMOUNT AT RISK
        # ----------------------------------------

        exception_query = text("""
            SELECT
                COUNT(*) AS open_exceptions,
                COALESCE(SUM(amount_at_risk), 0) AS amount_at_risk

            FROM exception_cases

            WHERE UPPER(status) NOT IN (
                'RESOLVED',
                'CLOSED',
                'APPROVED',
                'REJECTED'
            )
        """)

        exception_data = (
            db.execute(exception_query).mappings().one()
        )

        # ----------------------------------------
        # MONTHLY INVOICE PROCESSING
        # ----------------------------------------

        monthly_query = text("""
            WITH months AS (
                SELECT generate_series(
                    date_trunc('month', CURRENT_DATE)
                        - INTERVAL '11 months',
                    date_trunc('month', CURRENT_DATE),
                    INTERVAL '1 month'
                ) AS month_start
            )

            SELECT
                TO_CHAR(months.month_start, 'Mon') AS month,
                COUNT(invoices.id) AS processed

            FROM months

            LEFT JOIN invoices
                ON date_trunc('month', invoices.created_at)
                   = months.month_start

            GROUP BY months.month_start

            ORDER BY months.month_start
        """)

        monthly_data = (
            db.execute(monthly_query).mappings().all()
        )

        # ----------------------------------------
        # RECENT INVOICES
        # ----------------------------------------

        recent_query = text("""
            SELECT
                i.id,
                i.invoice_number,
                COALESCE(v.name, 'Unknown vendor') AS vendor,
                i.invoice_date,
                i.total_amount,

                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM reconciliation_results rr2
                        JOIN exception_cases ec
                            ON ec.reconciliation_result_id = rr2.id
                        WHERE rr2.invoice_id = i.id
                          AND UPPER(ec.status) NOT IN (
                              'RESOLVED',
                              'CLOSED',
                              'APPROVED',
                              'REJECTED'
                          )
                    )
                    THEN 'EXCEPTION'

                    WHEN UPPER(COALESCE(latest.status, '')) = 'VERIFIED'
                    THEN 'VERIFIED'

                    ELSE 'PENDING'
                END AS display_status

            FROM invoices i

            LEFT JOIN vendors v
                ON v.id = i.vendor_id

            LEFT JOIN LATERAL (
                SELECT rr.status
                FROM reconciliation_results rr
                WHERE rr.invoice_id = i.id
                ORDER BY
                    rr.reconciled_at DESC NULLS LAST,
                    rr.created_at DESC
                LIMIT 1
            ) latest ON TRUE

            ORDER BY i.created_at DESC
            LIMIT 5
        """)

        recent_invoices = (
            db.execute(recent_query).mappings().all()
        )

        # ----------------------------------------
        # RESPONSE
        # ----------------------------------------

        total = int(summary["total_invoices"] or 0)
        verified = int(summary["verified_invoices"] or 0)
        exceptions = int(summary["exception_invoices"] or 0)
        pending = int(summary["pending_invoices"] or 0)

        return {
            "success": True,
            "data": {
                "total_invoices": total,
                "verified_invoices": verified,

                "open_exceptions": int(
                    exception_data["open_exceptions"] or 0
                ),

                "amount_at_risk": float(
                    exception_data["amount_at_risk"] or 0
                ),

                "status_summary": {
                    "verified": verified,
                    "pending": pending,
                    "exceptions": exceptions
                },

                "monthly_processing": [
                    {
                        "month": row["month"],
                        "processed": int(row["processed"])
                    }
                    for row in monthly_data
                ],

                "recent_invoices": [
                    {
                        "id": row["id"],
                        "invoice_number": row["invoice_number"],
                        "vendor": row["vendor"],
                        "date": (
                            row["invoice_date"].isoformat()
                            if row["invoice_date"]
                            else None
                        ),
                        "amount": float(row["total_amount"] or 0),
                        "status": row["display_status"]
                    }
                    for row in recent_invoices
                ]
            }
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to load dashboard data: {str(error)}"
        )
