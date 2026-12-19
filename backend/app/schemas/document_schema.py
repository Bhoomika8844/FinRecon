
from pydantic import BaseModel, Field


class LineItem(BaseModel):
    line_number: int | None = None
    description: str | None = None
    quantity: float | None = None
    unit_price: float | None = None
    tax_rate: float | None = None
    line_total: float | None = None


class DocumentExtraction(BaseModel):
    document_type: str | None = None
    document_number: str | None = None
    vendor_name: str | None = None
    vendor_tax_id: str | None = None
    po_number: str | None = None
    invoice_number: str | None = None
    grn_number: str | None = None
    document_date: str | None = None
    due_date: str | None = None
    currency: str | None = None
    subtotal: float | None = None
    tax_amount: float | None = None
    total_amount: float | None = None
    items: list[LineItem] = Field(default_factory=list)


class ReconciliationRequest(BaseModel):
    vendor_id: int
    purchase_order: DocumentExtraction
    goods_received_note: DocumentExtraction
    vendor_invoice: DocumentExtraction
