"""
Embeds document chunks into ChromaDB and extracts key concepts via Gemini Pro.
"""
import json
import re
import time
import logging
from pathlib import Path

import google.generativeai as genai
import chromadb
from chromadb.utils.embedding_functions import GoogleGenerativeAiEmbeddingFunction
from google.api_core.exceptions import ResourceExhausted

from config import settings

logger = logging.getLogger(__name__)

# Initialize Gemini and ChromaDB
genai.configure(api_key=settings.GOOGLE_API_KEY)
_pro_model = genai.GenerativeModel(settings.GEMINI_PRO_MODEL)

Path(settings.CHROMA_DB_PATH).mkdir(parents=True, exist_ok=True)
_chroma_client = chromadb.PersistentClient(path=settings.CHROMA_DB_PATH)
_embed_fn = GoogleGenerativeAiEmbeddingFunction(
    api_key=settings.GOOGLE_API_KEY,
    model_name=settings.GEMINI_EMBED_MODEL,
)


def _get_or_create_collection(document_id: int) -> chromadb.Collection:
    return _chroma_client.get_or_create_collection(
        name=f"doc_{document_id}",
        embedding_function=_embed_fn,
    )


def embed_chunks(document_id: int, chunks: list[str]) -> None:
    """Embed all chunks for a document into ChromaDB."""
    collection = _get_or_create_collection(document_id)
    ids = [f"chunk_{document_id}_{i}" for i in range(len(chunks))]
    metadatas = [{"document_id": document_id, "chunk_index": i} for i in range(len(chunks))]
    # ChromaDB add is idempotent with the same ids
    collection.upsert(documents=chunks, ids=ids, metadatas=metadatas)


def similarity_search(document_id: int, query: str, k: int = 5) -> list[str]:
    """Return the k most-relevant chunks for a given query."""
    collection = _get_or_create_collection(document_id)
    results = collection.query(query_texts=[query], n_results=min(k, collection.count()))
    return results["documents"][0] if results["documents"] else []


def _sample_text_from_chunks(chunks: list[str], max_chars: int = 12_000) -> str:
    """Select evenly-spaced chunks to stay within token budget."""
    if not chunks:
        return ""
    total = sum(len(c) for c in chunks)
    if total <= max_chars:
        return "\n\n---\n\n".join(chunks)

    avg = total / len(chunks)
    n = max(4, min(len(chunks), int(max_chars / avg)))
    if n >= len(chunks):
        selected = chunks
    elif n == 1:
        selected = [chunks[0]]
    else:
        step = (len(chunks) - 1) / (n - 1)
        selected = [chunks[round(i * step)] for i in range(n)]
    return "\n\n---\n\n".join(selected)


def _parse_retry_delay(exc: ResourceExhausted) -> float:
    """Extract retry_delay seconds from the gRPC error metadata, default 60s."""
    try:
        for detail in exc.errors:
            if hasattr(detail, "retry_delay"):
                return float(detail.retry_delay.seconds) + 5
    except Exception:
        pass
    # Parse from string as fallback
    msg = str(exc)
    m = re.search(r"retry in (\d+(?:\.\d+)?)", msg, re.IGNORECASE)
    if m:
        return float(m.group(1)) + 5
    return 65.0


def _gemini_generate_with_retry(prompt: str, max_retries: int = 3) -> str:
    """Call Gemini with automatic backoff on rate-limit errors."""
    for attempt in range(max_retries):
        try:
            response = _pro_model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.3,
                    response_mime_type="application/json",
                ),
            )
            return response.text.strip()
        except ResourceExhausted as exc:
            if attempt == max_retries - 1:
                raise
            wait = _parse_retry_delay(exc)
            logger.warning(
                "Gemini rate limit hit (attempt %d/%d). Waiting %.0fs before retry...",
                attempt + 1, max_retries, wait,
            )
            time.sleep(wait)
    raise RuntimeError("Exceeded max retries for Gemini API")


def extract_concepts(document_id: int, chunks: list[str]) -> list[dict]:
    """
    Use Gemini to extract key concepts from a document.
    Automatically retries on rate-limit errors.
    Returns a list of concept dicts matching the DB schema.
    """
    sampled_text = _sample_text_from_chunks(chunks)

    prompt = f"""You are an expert tutor. Extract key concepts from the study material below.

Return ONLY a JSON array, no other text:
[
  {{"name": "concept name (3-7 words)", "description": "2-3 sentence explanation", "difficulty": 3, "topic_tags": ["tag1", "tag2"]}}
]

Rules:
- difficulty: 1 (beginner) to 5 (expert)
- topic_tags: max 4 short phrases
- Extract 10 to {settings.MAX_CONCEPTS_PER_DOC} concepts
- Focus on the most important ideas a student must learn

STUDY MATERIAL:
{sampled_text}
"""
    raw = _gemini_generate_with_retry(prompt)
    # Strip markdown code fences if present
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    concepts = json.loads(raw)
    # Validate and clamp difficulty
    for c in concepts:
        c["difficulty"] = max(1, min(5, int(c.get("difficulty", 3))))
        c["topic_tags"] = c.get("topic_tags", [])[:4]
    return concepts[: settings.MAX_CONCEPTS_PER_DOC]


def delete_document_collection(document_id: int) -> None:
    """Remove ChromaDB collection when a document is deleted."""
    try:
        _chroma_client.delete_collection(f"doc_{document_id}")
    except Exception:
        pass
