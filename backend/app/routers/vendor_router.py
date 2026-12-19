
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.models.vendor import Vendor
from app.schemas.vendor_schema import VendorCreate, VendorResponse


router = APIRouter(
    prefix="/api/v1/vendors",
    tags=["Vendors"]
)


@router.get("", response_model=list[VendorResponse])
def get_vendors(db: Session = Depends(get_db)):
    return db.query(Vendor).order_by(Vendor.id.desc()).all()


@router.post("", response_model=VendorResponse, status_code=201)
def create_vendor(
    vendor_data: VendorCreate,
    db: Session = Depends(get_db)
):
    existing = db.query(Vendor).filter(
        Vendor.tax_id == vendor_data.tax_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A vendor with this tax ID already exists."
        )

    vendor = Vendor(**vendor_data.model_dump())

    try:
        db.add(vendor)
        db.commit()
        db.refresh(vendor)
        return vendor

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not create vendor. Check the vendor details."
        )


@router.delete("/{vendor_id}")
def delete_vendor(
    vendor_id: int,
    db: Session = Depends(get_db)
):
    vendor = db.query(Vendor).filter(
        Vendor.id == vendor_id
    ).first()

    if not vendor:
        raise HTTPException(
            status_code=404,
            detail="Vendor not found."
        )

    try:
        db.delete(vendor)
        db.commit()
        return {
            "success": True,
            "message": "Vendor deleted successfully."
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This vendor is linked to existing financial records and cannot be deleted."
        )
