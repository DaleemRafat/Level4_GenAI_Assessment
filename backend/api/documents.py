"""Documents API — upload, list, delete."""
import os
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from config import settings
from core.concept_extractor import delete_document_collection, embed_chunks, extract_concepts
from core.document_processor import process_document
from database import tracker

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
ALLOWED_MIME = {
    "application/pdf", "text/plain",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


@router.post("/upload", status_code=201)
async def upload_document(
    user_id: int = Form(...),
    file: Optional[UploadFile] = File(None),
    pasted_text: Optional[str] = Form(None),
    title: Optional[str] = Form(None),
):
    """
    Accept a file upload (PDF/DOCX/TXT) or pasted text.
    Processes, embeds, and extracts concepts automatically.
    """
    if not file and not pasted_text:
        raise HTTPException(400, "Provide either a file or pasted_text")

    # Validate user
    user = tracker.get_user_by_id(user_id)
    if not user:
        raise HTTPException(404, "User not found")

    # Determine source type
    if pasted_text:
        source_type = "paste"
        file_bytes = None
        doc_title = title or "Pasted Text"
    else:
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(400, f"Unsupported file type: {ext}")
        mb = file.size / (1024 * 1024) if file.size else 0
        if mb > settings.MAX_UPLOAD_MB:
            raise HTTPException(413, f"File exceeds {settings.MAX_UPLOAD_MB} MB limit")
        file_bytes = await file.read()
        source_type = ext.lstrip(".")
        doc_title = title or file.filename

    # Process document text + chunking
    processed = process_document(file_bytes, source_type, pasted_text)

    # Duplicate check
    if tracker.document_hash_exists(user_id, processed["content_hash"]):
        raise HTTPException(409, "This document has already been uploaded")

    # Persist document record
    doc_id = tracker.create_document(
        user_id=user_id,
        title=doc_title,
        source_type=source_type,
        content_hash=processed["content_hash"],
        page_count=processed["page_count"],
        word_count=processed["word_count"],
    )

    try:
        # Embed into ChromaDB
        embed_chunks(doc_id, processed["chunks"])

        # Extract concepts via Gemini (sampled chunks to save tokens)
        concepts_raw = extract_concepts(doc_id, processed["chunks"])
        concept_ids = tracker.upsert_concepts(doc_id, concepts_raw)

        # Initialise mastery rows for this user × every concept
        for cid in concept_ids:
            tracker.upsert_concept_mastery(user_id, cid)

    except Exception as exc:
        # Rollback: remove document row and ChromaDB collection so the user can retry
        try:
            delete_document_collection(doc_id)
        except Exception:
            pass
        tracker.delete_document(doc_id)

        err_str = str(exc)
        if "ResourceExhausted" in err_str or "429" in err_str or "quota" in err_str.lower():
            raise HTTPException(
                503,
                "AI quota exceeded — the Gemini free tier has a per-minute rate limit. "
                "Please wait 60 seconds and try again. "
                "Your document was NOT saved so you can re-upload it immediately after waiting.",
            )
        raise HTTPException(500, f"Document processing failed: {err_str[:200]}")

    return {
        "document_id": doc_id,
        "title": doc_title,
        "word_count": processed["word_count"],
        "page_count": processed["page_count"],
        "chunk_count": len(processed["chunks"]),
        "concept_count": len(concept_ids),
    }


@router.get("/user/{user_id}")
def list_documents(user_id: int):
    user = tracker.get_user_by_id(user_id)
    if not user:
        raise HTTPException(404, "User not found")
    return tracker.list_documents(user_id)


@router.get("/{doc_id}")
def get_document(doc_id: int):
    doc = tracker.get_document(doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    return doc.__dict__


@router.delete("/{doc_id}", status_code=204)
def delete_document(doc_id: int):
    doc = tracker.get_document(doc_id)
    if not doc:
        raise HTTPException(404, "Document not found")
    delete_document_collection(doc_id)
    tracker.delete_document(doc_id)
