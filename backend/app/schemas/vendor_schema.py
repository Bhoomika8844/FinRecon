
from pydantic import BaseModel, ConfigDict


class VendorCreate(BaseModel):
    name: str
    tax_id: str
    contact_email: str | None = None
    contact_phone: str | None = None
    status: str = "ACTIVE"


class VendorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    tax_id: str
    contact_email: str | None = None
    contact_phone: str | None = None
    status: str
    created_at: object | None = None
