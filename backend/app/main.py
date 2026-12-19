
import re
from pathlib import Path
from uuid import uuid4

import ollama

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.services.pdf_service import extract_pdf_text
from app.agents.reconciliation_agent import run_extraction
from app.services.reconciliation_service import reconcile_documents
from app.schemas.document_schema import ReconciliationRequest

from app.services.rag_service import (
    index_document,
    get_rag_status,
    get_stored_chunks,
    search_documents,
)

from app.services.ai_assistant_service import generate_ai_answer

from app.routers.vendor_router import router as vendor_router
from app.routers.exception_router import router as exception_router
from app.routers.approval_router import router as approval_router
from app.routers.audit_router import router as audit_router
from app.routers.dashboard_router import router as dashboard_router
from app.routers.reconciliation_save_router import (
    router as reconciliation_save_router
)


# --------------------------------------------------
# APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="FinRecon AI API",
    description="AI-powered Financial Reconciliation Platform",
    version="1.0.0"
)


# --------------------------------------------------
# CHAT REQUEST MODEL
# --------------------------------------------------

class ChatRequest(BaseModel):
    question: str = Field(
        min_length=1,
        max_length=2000,
        description="Question about FinRecon financial documents"
    )


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------------------------
# ROUTERS
# --------------------------------------------------

app.include_router(vendor_router)
app.include_router(exception_router)
app.include_router(approval_router)
app.include_router(audit_router)
app.include_router(dashboard_router)
app.include_router(reconciliation_save_router)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

UPLOAD_DIR = BASE_DIR / "storage" / "documents"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_DOCUMENT_TYPES = {
    "purchase_order",
    "goods_received_note",
    "vendor_invoice"
}


# --------------------------------------------------
# HELPERS
# --------------------------------------------------

def extract_identifier_from_filename(
    filename: str,
    document_type: str
):
    """
    Extract a document identifier from its original filename.
    """

    name = Path(filename).stem.upper()

    patterns = {
        "purchase_order": [
            r"\b(PO-[A-Z0-9-]+)\b",
        ],
        "goods_received_note": [
            r"\b(GRN-[A-Z0-9-]+)\b",
        ],
        "vendor_invoice": [
            r"\b(INV-[A-Z0-9-]+)\b",
        ],
    }

    for pattern in patterns.get(document_type, []):
        match = re.search(pattern, name)

        if match:
            return match.group(1)

    return None


def get_document_number(document, *keys):
    for key in keys:
        value = document.get(key)

        if value:
            return str(value).strip()

    return None


def fill_document_number_fallback(
    extracted_data: dict,
    document_type: str,
    filename: str
):
    """
    Fill missing document identifiers from the filename.
    """

    filename_identifier = extract_identifier_from_filename(
        filename,
        document_type
    )

    if document_type == "purchase_order":
        extracted_data["po_number"] = (
            extracted_data.get("po_number")
            or filename_identifier
        )

        extracted_data["document_number"] = (
            extracted_data.get("document_number")
            or extracted_data.get("po_number")
        )

    elif document_type == "goods_received_note":
        extracted_data["grn_number"] = (
            extracted_data.get("grn_number")
            or filename_identifier
        )

        extracted_data["document_number"] = (
            extracted_data.get("document_number")
            or extracted_data.get("grn_number")
        )

    elif document_type == "vendor_invoice":
        extracted_data["invoice_number"] = (
            extracted_data.get("invoice_number")
            or filename_identifier
        )

        extracted_data["document_number"] = (
            extracted_data.get("document_number")
            or extracted_data.get("invoice_number")
        )

    return extracted_data


# --------------------------------------------------
# ROOT AND HEALTH
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "success": True,
        "message": "FinRecon AI API is running!",
        "status": "healthy"
    }


@app.get("/api/v1/health")
def health_check():
    return {
        "success": True,
        "status": "healthy",
        "service": "FinRecon AI Backend"
    }


@app.get("/api/v1/db/health")
def database_health():

    from app.core.database import check_database_connection

    try:
        check_database_connection()

        return {
            "success": True,
            "status": "connected",
            "database": "finrecon_db"
        }

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {str(error)}"
        )


@app.get("/api/v1/ai/health")
def ai_health():

    try:
        models = ollama.list()

        names = [
            model.model
            for model in models.models
        ]

        return {
            "success": True,
            "status": "connected",
            "model": "qwen2.5:3b",
            "installed_models": names
        }

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Ollama unavailable: {str(error)}"
        )


# --------------------------------------------------
# RAG HEALTH
# --------------------------------------------------

@app.get("/api/v1/rag/health")
def rag_health():

    try:
        return get_rag_status()

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"RAG service unavailable: {str(error)}"
        )


# --------------------------------------------------
# RAG STORED CHUNK INSPECTION
# --------------------------------------------------

@app.get("/api/v1/rag/chunks")
def rag_chunks(
    limit: int = 20,
    offset: int = 0
):
    """
    Retrieve stored document chunks from ChromaDB.
    """

    try:

        if limit < 1 or limit > 100:
            raise HTTPException(
                status_code=400,
                detail="Limit must be between 1 and 100."
            )

        if offset < 0:
            raise HTTPException(
                status_code=400,
                detail="Offset cannot be negative."
            )

        return get_stored_chunks(
            limit=limit,
            offset=offset
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Unable to retrieve RAG chunks: {str(error)}"
        )


# --------------------------------------------------
# RAG SEMANTIC SEARCH
# --------------------------------------------------

@app.get("/api/v1/rag/search")
def rag_search(
    q: str,
    n_results: int = 3
):
    """
    Perform semantic retrieval over indexed documents.
    """

    try:

        if not q.strip():
            raise HTTPException(
                status_code=400,
                detail="Search query cannot be empty."
            )

        if n_results < 1 or n_results > 10:
            raise HTTPException(
                status_code=400,
                detail="n_results must be between 1 and 10."
            )

        return search_documents(
            query=q,
            n_results=n_results
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"RAG semantic search failed: {str(error)}"
        )


# --------------------------------------------------
# FINRECON AI ASSISTANT CHAT
# --------------------------------------------------

@app.post("/api/v1/ai/chat")
async def ai_chat(request: ChatRequest):
    """
    Answer financial document questions using RAG and Ollama.

    The assistant explains retrieved evidence.
    It does not modify reconciliation results or approvals.
    """

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    try:

        result = await run_in_threadpool(
            generate_ai_answer,
            question
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"AI Assistant is currently unavailable: {str(error)}"
        )


# --------------------------------------------------
# PDF UPLOAD, AI EXTRACTION AND RAG INDEXING
# --------------------------------------------------

@app.post("/api/v1/documents/upload")
async def upload_document(
    document_type: str = Form(...),
    file: UploadFile = File(...)
):

    # Validate document type.
    if document_type not in ALLOWED_DOCUMENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid document type."
        )

    # Validate filename.
    if (
        not file.filename
        or Path(file.filename).suffix.lower() != ".pdf"
    ):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    # Read uploaded file.
    content = await file.read(MAX_FILE_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 10 MB."
        )

    # Validate PDF signature.
    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    try:

        # Extract PDF text.
        extracted_text = extract_pdf_text(content)

        # Diagnostic output.
        print("\n========== PDF EXTRACTED TEXT ==========")
        print(extracted_text[:6000])
        print("========== END PDF TEXT ==========\n")

        # Run LangGraph extraction workflow.
        workflow_result = await run_in_threadpool(
            run_extraction,
            extracted_text,
            document_type
        )

        if (
            not workflow_result
            or "extracted_data" not in workflow_result
        ):
            raise ValueError(
                "AI extraction returned invalid data."
            )

        extracted_data = workflow_result["extracted_data"]

        # Apply filename fallback.
        extracted_data = fill_document_number_fallback(
            extracted_data,
            document_type,
            file.filename
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Document extraction failed: {str(error)}"
        )

    # --------------------------------------------------
    # SAVE ORIGINAL PDF
    # --------------------------------------------------

    document_id = str(uuid4())

    stored_filename = f"{document_id}.pdf"

    document_path = UPLOAD_DIR / stored_filename

    document_path.write_bytes(content)

    # --------------------------------------------------
    # INDEX DOCUMENT IN CHROMADB
    # --------------------------------------------------

    rag_result = {
        "indexed": False,
        "message": "RAG indexing not completed."
    }

    try:

        document_metadata = {
            "document_type": document_type,

            "document_number": (
                extracted_data.get("document_number")
                or extracted_data.get("po_number")
                or extracted_data.get("grn_number")
                or extracted_data.get("invoice_number")
            ),

            "vendor_name": extracted_data.get("vendor_name"),

            "vendor_tax_id": extracted_data.get("vendor_tax_id"),

            "original_filename": file.filename
        }

        rag_result = await run_in_threadpool(
            index_document,
            document_id,
            extracted_text,
            document_metadata
        )

    except Exception as rag_error:

        # RAG failure should not stop normal PDF upload.
        print(f"RAG indexing warning: {rag_error}")

        rag_result = {
            "indexed": False,
            "message": str(rag_error)
        }

    # --------------------------------------------------
    # RESPONSE
    # --------------------------------------------------

    return {
        "success": True,
        "message": "Document uploaded and analyzed successfully.",

        "document": {
            "document_id": document_id,
            "document_type": document_type,
            "original_filename": file.filename,
            "stored_filename": stored_filename,
            "file_size": len(content),
            "extracted_data": extracted_data,
            "rag_indexing": rag_result
        }
    }


# --------------------------------------------------
# RECONCILIATION ANALYSIS
# --------------------------------------------------

@app.post("/api/v1/reconciliation/analyze")
def analyze_reconciliation(
    request: ReconciliationRequest,
    db: Session = Depends(get_db)
):

    try:

        # Convert Pydantic documents into dictionaries.
        po = request.purchase_order.model_dump()

        grn = request.goods_received_note.model_dump()

        invoice = request.vendor_invoice.model_dump()

        # --------------------------------------------------
        # 1. VALIDATE SELECTED VENDOR
        # --------------------------------------------------

        from sqlalchemy import text

        vendor = db.execute(
            text("""
                SELECT id, name, status
                FROM vendors
                WHERE id = :vendor_id
            """),
            {
                "vendor_id": request.vendor_id
            }
        ).mappings().first()

        if not vendor:
            raise HTTPException(
                status_code=404,
                detail="Selected vendor was not found."
            )

        if vendor["status"] != "ACTIVE":
            raise HTTPException(
                status_code=400,
                detail="Selected vendor is inactive."
            )

        # --------------------------------------------------
        # 2. VALIDATE DOCUMENT NUMBERS
        # --------------------------------------------------

        po_number = get_document_number(
            po,
            "po_number",
            "document_number"
        )

        grn_number = get_document_number(
            grn,
            "grn_number",
            "document_number"
        )

        invoice_number = get_document_number(
            invoice,
            "invoice_number",
            "document_number"
        )

        if not po_number or not grn_number or not invoice_number:

            raise HTTPException(
                status_code=400,
                detail=(
                    "PO number, GRN number and invoice number "
                    "must be extracted before reconciliation."
                )
            )

        # --------------------------------------------------
        # 3. RUN DETERMINISTIC RECONCILIATION
        # --------------------------------------------------

        result = reconcile_documents(
            po,
            grn,
            invoice
        )

        result_status = str(
            result.get("status", "")
        ).lower()

        if result_status not in {"verified", "exception"}:

            raise ValueError(
                f"Unexpected reconciliation status: {result_status}"
            )

        # --------------------------------------------------
        # 4. PREPARE RESPONSE
        # --------------------------------------------------

        is_verified = result_status == "verified"

        database_status = (
            "MATCHED"
            if is_verified
            else "MISMATCHED"
        )

        invoice_status = (
            "VERIFIED"
            if is_verified
            else "UNDER_REVIEW"
        )

        exceptions = result.get("exceptions") or []

        return {
            "success": True,
            "message": "Reconciliation analysis completed.",

            "vendor": {
                "id": vendor["id"],
                "name": vendor["name"]
            },

            "documents": {
                "purchase_order": po_number,
                "goods_received_note": grn_number,
                "vendor_invoice": invoice_number
            },

            "result": result,
            "database_status": database_status,
            "invoice_status": invoice_status,
            "exception_count": len(exceptions),
            "amount_at_risk": result.get("amount_at_risk", 0)
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Reconciliation analysis failed: {str(error)}"
        )
