
from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer


# ---------------- CONFIGURATION ----------------

BASE_DIR = Path(__file__).resolve().parents[2]

CHROMA_DIR = BASE_DIR / "storage" / "chroma_db"

COLLECTION_NAME = "finrecon_documents"

EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

CHUNK_SIZE = 1000
CHUNK_OVERLAP = 150


# ---------------- INITIALIZE MODEL AND DATABASE ----------------

_client = None
_collection = None
_embedding_model = None


def get_embedding_model():
    global _embedding_model

    if _embedding_model is None:
        _embedding_model = SentenceTransformer(EMBEDDING_MODEL)

    return _embedding_model


def get_collection():
    global _client, _collection

    if _collection is None:
        CHROMA_DIR.mkdir(parents=True, exist_ok=True)

        _client = chromadb.PersistentClient(
            path=str(CHROMA_DIR)
        )

        _collection = _client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"}
        )

    return _collection


# ---------------- TEXT CHUNKING ----------------

def split_text(text: str):
    text = (text or "").strip()

    if not text:
        return []

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + CHUNK_SIZE, len(text))

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break

        start = end - CHUNK_OVERLAP

    return chunks


# ---------------- DOCUMENT INDEXING ----------------

def index_document(
    document_id: str,
    document_text: str,
    metadata: dict
):
    if not document_text or not document_text.strip():
        raise ValueError("Cannot index an empty document.")

    chunks = split_text(document_text)

    if not chunks:
        raise ValueError("No text chunks were generated.")

    model = get_embedding_model()
    collection = get_collection()

    embeddings = model.encode(
        chunks,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    safe_metadata = {
        key: str(value)
        for key, value in metadata.items()
        if value is not None
    }

    ids = [
        f"{document_id}_{index}"
        for index in range(len(chunks))
    ]

    chunk_metadata = [
        {
            **safe_metadata,
            "document_id": document_id,
            "chunk_index": index
        }
        for index in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        documents=chunks,
        embeddings=embeddings.tolist(),
        metadatas=chunk_metadata
    )

    return {
        "indexed": True,
        "document_id": document_id,
        "chunks_created": len(chunks),
        "collection": COLLECTION_NAME
    }


# ---------------- VIEW STORED CHUNKS ----------------

def get_stored_chunks(
    limit: int = 20,
    offset: int = 0
):
    collection = get_collection()

    results = collection.get(
        limit=limit,
        offset=offset,
        include=["documents", "metadatas"]
    )

    chunks = []

    for index, chunk_id in enumerate(results["ids"]):
        chunks.append({
            "chunk_id": chunk_id,
            "content": results["documents"][index],
            "metadata": results["metadatas"][index]
        })

    return {
        "success": True,
        "total_chunks": collection.count(),
        "limit": limit,
        "offset": offset,
        "chunks": chunks
    }


# ---------------- SEMANTIC RETRIEVAL ----------------

def search_documents(
    query: str,
    n_results: int = 3,
    filters: dict | None = None
):
    query = (query or "").strip()

    if not query:
        raise ValueError("Search query cannot be empty.")

    collection = get_collection()

    total_chunks = collection.count()

    if total_chunks == 0:
        return {
            "success": True,
            "query": query,
            "results_count": 0,
            "results": []
        }

    # Validate and normalize metadata filters.
    where_filter = None

    if filters:
        where_filter = {
            str(key): str(value)
            for key, value in filters.items()
            if key and value is not None and str(value).strip()
        }

        if not where_filter:
            where_filter = None

    n_results = max(
        1,
        min(n_results, total_chunks)
    )

    model = get_embedding_model()

    query_embedding = model.encode(
        query,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    query_options = {
        "query_embeddings": [query_embedding.tolist()],
        "n_results": n_results,
        "include": [
            "documents",
            "metadatas",
            "distances"
        ]
    }

    # Apply metadata filtering when requested.
    if where_filter:
        query_options["where"] = where_filter

    results = collection.query(**query_options)

    matches = []

    result_ids = results.get("ids", [[]])[0]
    result_documents = results.get("documents", [[]])[0]
    result_metadatas = results.get("metadatas", [[]])[0]
    result_distances = results.get("distances", [[]])[0]

    for index, chunk_id in enumerate(result_ids):
        matches.append({
            "chunk_id": chunk_id,
            "content": result_documents[index],
            "metadata": result_metadatas[index],
            "distance": result_distances[index]
        })

    return {
        "success": True,
        "query": query,
        "filters_applied": where_filter,
        "results_count": len(matches),
        "results": matches
    }


# ---------------- RAG HEALTH ----------------

def get_rag_status():
    collection = get_collection()

    return {
        "success": True,
        "status": "connected",
        "embedding_model": EMBEDDING_MODEL,
        "collection": COLLECTION_NAME,
        "stored_chunks": collection.count(),
        "storage_path": str(CHROMA_DIR)
    }
