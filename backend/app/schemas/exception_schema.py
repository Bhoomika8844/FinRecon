
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class ExceptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reconciliation_result_id: int
    exception_type: str
    description: str
    expected_amount: Decimal | None = None
    actual_amount: Decimal | None = None
    amount_at_risk: Decimal
    severity: str
    status: str
    created_at: datetime | None = None
