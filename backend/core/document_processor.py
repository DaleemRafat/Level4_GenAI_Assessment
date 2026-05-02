"""
Unified document loader: PDF, DOCX, TXT, or plain-text paste.
Returns a list of text chunks ready for embedding.
"""
import hashlib
import io
from typing import Optional

import pdfplumber
from docx import Document as DocxDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import settings


def _hash_text(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()[:32]


def _split_text(text: str) -> list[str]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    return splitter.split_text(text)


def load_pdf(file_bytes: bytes) -> tuple[str, int]:
    """Extract text from PDF bytes. Returns (full_text, page_count)."""
    text_parts = []
    page_count = 0
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        page_count = len(pdf.pages)
        for page in pdf.pages:
            extracted = page.extract_text()
            if extracted:
                text_parts.append(extracted.strip())
    return "\n\n".join(text_parts), page_count


def load_docx(file_bytes: bytes) -> tuple[str, int]:
    """Extract text from DOCX bytes. Returns (full_text, paragraph_count)."""
    doc = DocxDocument(io.BytesIO(file_bytes))
    paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs), len(paragraphs)


def load_txt(file_bytes: bytes) -> tuple[str, int]:
    """Decode plain text bytes."""
    text = file_bytes.decode("utf-8", errors="replace").strip()
    lines = [l for l in text.splitlines() if l.strip()]
    return text, len(lines)


def load_text_paste(text: str) -> tuple[str, int]:
    lines = [l for l in text.splitlines() if l.strip()]
    return text.strip(), len(lines)


def process_document(
    file_bytes: Optional[bytes],
    source_type: str,
    pasted_text: Optional[str] = None,
) -> dict:
    """
    Unified entry point.
    source_type: 'pdf' | 'docx' | 'txt' | 'paste'
    Returns:
        {
            full_text: str,
            chunks: list[str],
            content_hash: str,
            word_count: int,
            page_count: int,
        }
    """
    if source_type == "pdf":
        full_text, page_count = load_pdf(file_bytes)
    elif source_type == "docx":
        full_text, page_count = load_docx(file_bytes)
    elif source_type == "txt":
        full_text, page_count = load_txt(file_bytes)
    elif source_type == "paste":
        full_text, page_count = load_text_paste(pasted_text or "")
    else:
        raise ValueError(f"Unsupported source_type: {source_type}")

    chunks = _split_text(full_text)
    return {
        "full_text": full_text,
        "chunks": chunks,
        "content_hash": _hash_text(full_text),
        "word_count": len(full_text.split()),
        "page_count": page_count,
    }
