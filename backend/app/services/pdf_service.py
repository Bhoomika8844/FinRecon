import fitz
from fastapi import HTTPException


def extract_pdf_text(content: bytes) -> str:
    try:
        with fitz.open(stream=content, filetype="pdf") as pdf:
            text = "\n".join(page.get_text() for page in pdf)

        if not text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in PDF. Scanned PDFs need OCR."
            )

        return text

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Could not read PDF: {str(error)}"
        )
