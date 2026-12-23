"""Read uploaded files into plain text with no AI and no API key.

- text, CSV, JSON and Markdown: decoded directly
- PDF: the selectable text is read with pypdf (scanned PDFs have none)
- photos: printed text is read offline by OCR if the optional 'ocr' extra is installed

OCR reads words and numbers off a nameplate, label or screen. It does not look at a photo of
equipment and diagnose it, and it can misread characters, so every value is reviewed."""

from __future__ import annotations

import io
from functools import lru_cache
from typing import Any

from agx.pipeline.limits import MAX_FILE_BYTES, MAX_TEXT_CHARS

IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"}
TEXT_TYPES = {"text/plain", "text/csv", "application/json", "text/markdown"}


@lru_cache(maxsize=1)
def _ocr_engine() -> Any | None:
    try:
        from rapidocr_onnxruntime import RapidOCR
    except Exception:
        return None
    return RapidOCR()


def ocr_available() -> bool:
    try:
        import rapidocr_onnxruntime  # noqa: F401
    except Exception:
        return False
    return True


def _read_pdf(data: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(data))
    return "\n".join((page.extract_text() or "") for page in reader.pages[:30])


def _read_image(data: bytes) -> str:
    engine = _ocr_engine()
    result, _ = engine(data)
    # Each item is [box, text, confidence]; keep the text in reading order.
    return "\n".join(item[1] for item in (result or []))


def extract_text(filename: str, content_type: str, data: bytes) -> tuple[str, list[str]]:
    """Returns (text, warnings). Never raises: an unreadable file becomes a warning."""
    if len(data) > MAX_FILE_BYTES:
        return "", [f"{filename} is larger than {MAX_FILE_BYTES // (1024 * 1024)} MB and was skipped."]
    try:
        if content_type in TEXT_TYPES:
            return data.decode("utf-8", errors="replace")[:MAX_TEXT_CHARS], []
        if content_type == "application/pdf":
            text = _read_pdf(data)[:MAX_TEXT_CHARS]
            if not text.strip():
                return "", [f"{filename} has no selectable text (it may be a scan). Please type the key values."]
            return text, []
        if content_type in IMAGE_TYPES:
            if not ocr_available():
                return "", [f"{filename}: reading photos needs the free OCR add-on "
                            "(see the README), so please type the key values."]
            text = _read_image(data)[:MAX_TEXT_CHARS]
            if not text.strip():
                return "", [f"No readable text was found in {filename}. Please type the key values."]
            return text, [f"Text in {filename} was read by OCR and may contain mistakes. Check every value."]
    except Exception:
        return "", [f"{filename} could not be read. Please type the key values."]
    return "", [f"{filename} ({content_type or 'unknown type'}) is not a supported file type and was skipped."]
