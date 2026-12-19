
import re
from datetime import datetime

from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate

from app.schemas.document_schema import DocumentExtraction


MODEL_NAME = "qwen2.5:3b"

llm = ChatOllama(
    model=MODEL_NAME,
    temperature=0,
)

structured_llm = llm.with_structured_output(
    DocumentExtraction,
    method="json_schema",
)


prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
You are an expert financial document extraction assistant.

Extract information from Purchase Orders, Goods Received Notes,
and Vendor Invoices.

RULES:
- Read the complete supplied PDF text.
- Extract only information explicitly present in the document.
- Never invent document numbers, vendor details, dates or amounts.
- Use null when a value is unavailable.
- Extract every product line.
- Return numeric values without currency symbols.
- Do not confuse ordered, received and invoiced quantities.
- Preserve document numbers exactly as printed.
- Do not use headings such as INVOICE or PURCHASE ORDER
  as vendor names.

DOCUMENT IDENTIFICATION:

Purchase Order:
- document_number = PO number
- po_number = PO number

Goods Received Note:
- document_number = GRN number
- grn_number = GRN number
- po_number = referenced Purchase Order number

Vendor Invoice:
- document_number = invoice number
- invoice_number = invoice number
- po_number = referenced Purchase Order number

Look carefully for these labels and variations:
- PO No, PO Number, P.O. No, Purchase Order No
- GRN No, GRN Number, Goods Receipt No
- Invoice No, Invoice Number, Tax Invoice No
- Reference PO, PO Reference, Purchase Order Reference
- Vendor Name, Supplier Name, Vendor, Supplier, Billed By
- GSTIN, GST Number, GSTIN/UIN, Tax ID

Document numbers may appear:
- On the same line as their label.
- On the next line after their label.
- In a document header or table.

Do not confuse the referenced PO number with the GRN
or invoice number.

VENDOR:
- Extract the supplier/vendor name, not the customer/buyer name.
- Look for Vendor Name, Supplier Name, Billed By or Billed From.
- Do not return document headings as vendor names.
- Extract GSTIN exactly as printed.

DATE:
- PO: PO Date, Order Date, Document Date.
- GRN: GRN Date, Received Date, Receipt Date.
- Invoice: Invoice Date, Date of Invoice.
- Return YYYY-MM-DD.
- Never use Due Date as Document Date.
- Never use the current date.

FINANCIAL INFORMATION:
Extract explicitly printed:
- Currency
- Subtotal
- Tax amount
- Total amount

Do not calculate missing totals.

LINE ITEMS:
Extract:
- line_number
- description
- quantity
- unit_price
- tax_rate
- line_total

Extract every clearly visible product line.
Do not confuse subtotal, tax and total with line item values.

Return structured data matching the supplied schema.
        """
    ),
    (
        "human",
        """
Document category: {document_type}

Extract the information from this PDF text.

----- PDF TEXT START -----

{document_text}

----- PDF TEXT END -----
        """
    ),
])

extraction_chain = prompt | structured_llm


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------

def normalize_date(value: str):
    if not value:
        return None

    value = str(value).strip().replace(",", "")

    formats = [
        "%Y-%m-%d",
        "%Y/%m/%d",
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%d.%m.%Y",
        "%d-%b-%Y",
        "%d-%B-%Y",
        "%d %b %Y",
        "%d %B %Y",
        "%B %d %Y",
        "%b %d %Y",
        "%m/%d/%Y",
    ]

    for date_format in formats:
        try:
            return datetime.strptime(
                value,
                date_format
            ).strftime("%Y-%m-%d")
        except ValueError:
            continue

    return None


def clean_value(value: str):
    if not value:
        return None

    value = re.sub(r"\s+", " ", str(value)).strip()
    value = value.strip(" :#-")

    if not value:
        return None

    return value


# --------------------------------------------------
# LABEL-BASED EXTRACTION
# --------------------------------------------------

def extract_label_value(text: str, labels: list[str]):
    """
    Supports:
      PO Number: PO-123
      PO Number - PO-123
      PO Number
      PO-123
    """

    lines = [
        re.sub(r"\s+", " ", line).strip()
        for line in text.splitlines()
    ]

    for index, line in enumerate(lines):
        if not line:
            continue

        for label in labels:
            pattern = (
                r"^\s*(?:"
                + label
                + r")\s*(?::|#|-)?\s*(.*?)\s*$"
            )

            match = re.search(
                pattern,
                line,
                re.IGNORECASE
            )

            if not match:
                continue

            value = clean_value(match.group(1))

            if value:
                return value

            if index + 1 < len(lines):
                next_line = clean_value(lines[index + 1])

                if next_line:
                    if not re.match(
                        r"^[A-Za-z][A-Za-z /()]{1,30}\s*:",
                        next_line
                    ):
                        return next_line

    flattened = re.sub(r"\s+", " ", text)

    for label in labels:
        pattern = (
            r"\b(?:"
            + label
            + r")\b\s*(?::|#|-)\s*"
            r"([A-Za-z0-9][A-Za-z0-9./_-]*)"
        )

        match = re.search(
            pattern,
            flattened,
            re.IGNORECASE
        )

        if match:
            return clean_value(match.group(1))

    return None


# --------------------------------------------------
# DOCUMENT NUMBER EXTRACTION
# --------------------------------------------------

def extract_document_identifiers(
    text: str,
    document_type: str
):
    patterns = {
        "purchase_order": {
            "document_number": [
                r"Purchase\s*Order\s*(?:Number|No\.?|#)",
                r"P\.?\s*O\.?\s*(?:Number|No\.?|#)",
                r"Order\s*(?:Number|No\.?)",
            ],
            "po_number": [
                r"Purchase\s*Order\s*(?:Number|No\.?|#)",
                r"P\.?\s*O\.?\s*(?:Number|No\.?|#)",
                r"Order\s*(?:Number|No\.?)",
            ],
        },

        "goods_received_note": {
            "document_number": [
                r"Goods\s*Received\s*Note\s*(?:Number|No\.?|#)",
                r"Goods\s*Receipt\s*(?:Number|No\.?|#)",
                r"G\.?\s*R\.?\s*N\.?\s*(?:Number|No\.?|#)",
                r"Receipt\s*(?:Number|No\.?|#)",
            ],
            "grn_number": [
                r"Goods\s*Received\s*Note\s*(?:Number|No\.?|#)",
                r"Goods\s*Receipt\s*(?:Number|No\.?|#)",
                r"G\.?\s*R\.?\s*N\.?\s*(?:Number|No\.?|#)",
                r"Receipt\s*(?:Number|No\.?|#)",
            ],
            "po_number": [
                r"Reference\s*P\.?\s*O\.?\s*(?:Number|No\.?|#)",
                r"Purchase\s*Order\s*(?:Number|No\.?|#)",
                r"P\.?\s*O\.?\s*(?:Number|No\.?|#)",
            ],
        },

        "vendor_invoice": {
            "document_number": [
                r"Tax\s*Invoice\s*(?:Number|No\.?|#)",
                r"Invoice\s*(?:Number|No\.?|#)",
                r"Bill\s*(?:Number|No\.?|#)",
            ],
            "invoice_number": [
                r"Tax\s*Invoice\s*(?:Number|No\.?|#)",
                r"Invoice\s*(?:Number|No\.?|#)",
                r"Bill\s*(?:Number|No\.?|#)",
            ],
            "po_number": [
                r"Reference\s*P\.?\s*O\.?\s*(?:Number|No\.?|#)",
                r"Purchase\s*Order\s*(?:Number|No\.?|#)",
                r"P\.?\s*O\.?\s*(?:Number|No\.?|#)",
            ],
        },
    }

    result = {}

    for field, labels in patterns.get(document_type, {}).items():
        value = extract_label_value(text, labels)

        if value:
            result[field] = value

    return result


# --------------------------------------------------
# VENDOR EXTRACTION - UPDATED
# --------------------------------------------------

INVALID_VENDOR_NAMES = {
    "invoice",
    "tax invoice",
    "purchase order",
    "goods received note",
    "goods receipt note",
    "grn",
    "vendor",
    "supplier",
    "customer",
    "buyer",
    "bill to",
    "ship to",
    "billed to",
    "sold to",
}


def is_valid_vendor_name(value: str):
    if not value:
        return False

    value = clean_value(value)

    if not value:
        return False

    if value.lower() in INVALID_VENDOR_NAMES:
        return False

    if re.match(
        r"^(invoice|purchase order|goods received|"
        r"vendor|supplier|customer|gstin|date)\b",
        value,
        re.IGNORECASE,
    ):
        return False

    return True


def extract_vendor_details(text: str):
    """
    Extract the supplier name without mistaking document
    headings such as INVOICE for vendor names.

    GSTIN extraction is independent of vendor-name extraction.
    """

    vendor_name = None

    lines = [
        re.sub(r"\s+", " ", line).strip()
        for line in text.splitlines()
    ]

    labels = [
        "Vendor Name",
        "Supplier Name",
        "Billed By",
        "Billed From",
        "Vendor",
        "Supplier",
    ]

    for index, line in enumerate(lines):
        if not line:
            continue

        for label in labels:
            # Require a separator after the label.
            # This prevents "Vendor Invoice" from becoming
            # the vendor name "Invoice".
            pattern = (
                r"^\s*"
                + re.escape(label)
                + r"\s*(?::|#|-)\s*(.*?)\s*$"
            )

            match = re.match(
                pattern,
                line,
                re.IGNORECASE
            )

            candidate = None

            if match:
                candidate = clean_value(match.group(1))

            elif line.lower() == label.lower():
                # Vendor name may be on the next line.
                if index + 1 < len(lines):
                    candidate = clean_value(lines[index + 1])

            if is_valid_vendor_name(candidate):
                vendor_name = candidate
                break

        if vendor_name:
            break

    # Extract GSTIN independently.
    gst_match = re.search(
        r"\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b",
        text,
        re.IGNORECASE
    )

    tax_id = None

    if gst_match:
        tax_id = gst_match.group(0).upper()

    return {
        "vendor_name": vendor_name,
        "vendor_tax_id": tax_id,
    }


# --------------------------------------------------
# CURRENCY EXTRACTION
# --------------------------------------------------

def extract_currency(text: str):
    currency_patterns = [
        (r"\bINR\b", "INR"),
        (r"\bRs\.?\b", "INR"),
        (r"₹", "INR"),
        (r"\bUSD\b", "USD"),
        (r"\$", "USD"),
        (r"\bEUR\b", "EUR"),
        (r"€", "EUR"),
        (r"\bGBP\b", "GBP"),
        (r"£", "GBP"),
    ]

    for pattern, currency in currency_patterns:
        if re.search(pattern, text, re.IGNORECASE):
            return currency

    return None


# --------------------------------------------------
# FINANCIAL AMOUNT EXTRACTION
# --------------------------------------------------

def extract_financial_value(text: str, labels: list[str]):
    """
    Extract a clearly labelled amount.
    Does not calculate or derive missing amounts.
    """

    for line in text.splitlines():
        for label in labels:
            pattern = (
                r"(?:"
                + label
                + r")\s*[:\-]?\s*"
                r"(?:₹|Rs\.?|INR)?\s*"
                r"([\d,]+(?:\.\d{1,2})?)"
            )

            match = re.search(
                pattern,
                line,
                re.IGNORECASE
            )

            if match:
                try:
                    return float(
                        match.group(1).replace(",", "")
                    )
                except ValueError:
                    pass

    return None


# --------------------------------------------------
# DOCUMENT DATE EXTRACTION
# --------------------------------------------------

def extract_document_date(text: str, document_type: str):
    date_labels = {
        "purchase_order": (
            r"PO\s*Date|Purchase\s*Order\s*Date|"
            r"Order\s*Date|Document\s*Date"
        ),
        "goods_received_note": (
            r"GRN\s*Date|Goods\s*Received\s*Date|"
            r"Received\s*Date|Receipt\s*Date|"
            r"Document\s*Date"
        ),
        "vendor_invoice": (
            r"Invoice\s*Date|Date\s*of\s*Invoice|"
            r"Document\s*Date"
        ),
    }

    labels = date_labels.get(document_type)

    if not labels:
        return None

    date_pattern = (
        r"(?<![A-Za-z])("
        + labels
        + r")(?![A-Za-z])\s*[:#-]?\s*"
        r"("
        r"\d{4}-\d{1,2}-\d{1,2}|"
        r"\d{4}/\d{1,2}/\d{1,2}|"
        r"\d{1,2}[/-]\d{1,2}[/-]\d{4}|"
        r"\d{1,2}\.\d{1,2}\.\d{4}|"
        r"\d{1,2}[- ](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|"
        r"Sep|Oct|Nov|Dec)[a-z]*[- ]\d{4}|"
        r"[A-Za-z]+\s+\d{1,2},?\s+\d{4}"
        r")"
    )

    for match in re.finditer(
        date_pattern,
        text,
        re.IGNORECASE
    ):
        normalized = normalize_date(match.group(2))

        if normalized:
            return normalized

    return None


# --------------------------------------------------
# MAIN DOCUMENT EXTRACTION
# --------------------------------------------------

def analyze_document(
    text: str,
    document_type: str
) -> DocumentExtraction:

    if not text or not text.strip():
        raise ValueError(
            "No readable text was extracted from the uploaded PDF."
        )

    if document_type not in {
        "purchase_order",
        "goods_received_note",
        "vendor_invoice",
    }:
        raise ValueError("Invalid document type.")

    # AI structured extraction.
    result = extraction_chain.invoke({
        "document_type": document_type,
        "document_text": text[:30000],
    })

    result.document_type = document_type

    # 1. Deterministic document identifier extraction.
    identifiers = extract_document_identifiers(
        text,
        document_type
    )

    for field, value in identifiers.items():
        if value:
            setattr(result, field, value)

    # 2. Vendor details.
    vendor_details = extract_vendor_details(text)

    if vendor_details["vendor_name"]:
        result.vendor_name = vendor_details["vendor_name"]

    elif result.vendor_name and not is_valid_vendor_name(
        result.vendor_name
    ):
        # Do not retain incorrect AI-generated headings.
        result.vendor_name = None

    if vendor_details["vendor_tax_id"]:
        result.vendor_tax_id = vendor_details["vendor_tax_id"]

    # 3. Document date.
    pdf_date = extract_document_date(
        text,
        document_type
    )

    if pdf_date:
        result.document_date = pdf_date

    elif result.document_date:
        result.document_date = normalize_date(
            result.document_date
        )

    # 4. Currency, only when explicitly visible in the PDF.
    currency = extract_currency(text)

    if currency:
        result.currency = currency

    # 5. Explicitly labelled financial amounts.
    subtotal = extract_financial_value(
        text,
        [
            r"Sub\s*Total",
            r"Subtotal",
            r"Taxable\s*Value",
        ]
    )

    tax_amount = extract_financial_value(
        text,
        [
            r"Total\s*Tax",
            r"Tax\s*Amount",
            r"GST\s*Amount",
            r"Total\s*GST",
        ]
    )

    total_amount = extract_financial_value(
        text,
        [
            r"Grand\s*Total",
            r"Invoice\s*Total",
            r"Total\s*Amount",
            r"Net\s*Payable",
            r"Amount\s*Payable",
        ]
    )

    if subtotal is not None:
        result.subtotal = subtotal

    if tax_amount is not None:
        result.tax_amount = tax_amount

    if total_amount is not None:
        result.total_amount = total_amount

    # 6. Type-specific document number fallback.
    if not result.document_number:
        if document_type == "purchase_order":
            result.document_number = result.po_number

        elif document_type == "goods_received_note":
            result.document_number = result.grn_number

        elif document_type == "vendor_invoice":
            result.document_number = result.invoice_number

    return result
