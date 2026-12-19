
from typing import TypedDict

from langgraph.graph import StateGraph, START, END

from app.services.ai_service import analyze_document


class ExtractionState(TypedDict):
    text: str
    document_type: str
    extracted_data: dict


def extract_node(state: ExtractionState):

    result = analyze_document(
        text=state["text"],
        document_type=state["document_type"],
    )

    return {
        "extracted_data": result.model_dump()
    }


builder = StateGraph(ExtractionState)

builder.add_node("extract_document", extract_node)

builder.add_edge(START, "extract_document")
builder.add_edge("extract_document", END)

extraction_workflow = builder.compile()


def run_extraction(text: str, document_type: str):

    result = extraction_workflow.invoke({
        "text": text,
        "document_type": document_type,
        "extracted_data": {},
    })

    return result
