
from sqlalchemy import (
    Column,
    BigInteger,
    String,
    Text,
    Numeric,
    DateTime,
    ForeignKey,
    func,
)
from app.core.database import Base


class ExceptionCase(Base):
    __tablename__ = "exception_cases"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)

    reconciliation_result_id = Column(
        BigInteger,
        ForeignKey("reconciliation_results.id"),
        nullable=False,
    )

    exception_type = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    expected_amount = Column(Numeric(15, 2), nullable=True)
    actual_amount = Column(Numeric(15, 2), nullable=True)
    amount_at_risk = Column(
        Numeric(15, 2),
        nullable=False,
        default=0,
    )
    severity = Column(String, nullable=False, default="MEDIUM")
    status = Column(String, nullable=False, default="OPEN")
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
