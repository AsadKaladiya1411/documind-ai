from __future__ import annotations

import io
import os
from pathlib import Path

import pdfplumber

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None

try:
    import docx
except ImportError:
    docx = None

try:
    import pytesseract
    from PIL import Image
except ImportError:
    pytesseract = None
    Image = None


def _ocr_page_from_pixmap(pixmap) -> str:
    if pytesseract is None or Image is None:
        return ""

    image = Image.open(io.BytesIO(pixmap.tobytes("png")))
    return pytesseract.image_to_string(image)


def _page_result(page_number: int, text: str) -> dict:
    return {
        "page_number": page_number,
        "text": " ".join(text.split()),
    }


def _extract_pdf(file_path: str) -> dict:
    """
    Extract text from a PDF file using PyMuPDF when available,
    otherwise fall back to pdfplumber.
    Returns a dict with page-wise text and metadata.
    """
    result = {
        "pages": [],
        "total_pages": 0,
        "file_name": os.path.basename(file_path)
    }

    if fitz is not None:
        try:
            doc = fitz.open(file_path)
            result["total_pages"] = len(doc)

            for page_num in range(len(doc)):
                page = doc[page_num]
                text = page.get_text("text") or ""

                if not text.strip():
                    text = _ocr_page_from_pixmap(page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False))

                if text.strip():
                    result["pages"].append(_page_result(page_num + 1, text))

            doc.close()
            return result
        except Exception as exc:
            print(f"PyMuPDF failed, trying pdfplumber: {exc}")

    with pdfplumber.open(file_path) as pdf:
        result["total_pages"] = len(pdf.pages)
        for i, page in enumerate(pdf.pages):
            text = page.extract_text() or ""
            if not text.strip() and pytesseract is not None:
                try:
                    image = page.to_image(resolution=200).original
                    text = pytesseract.image_to_string(image)
                except Exception:
                    text = ""
            if text.strip():
                result["pages"].append(_page_result(i + 1, text))

    return result


def _extract_docx(file_path: str) -> dict:
    if docx is None:
        raise ImportError("python-docx is not installed")

    document = docx.Document(file_path)
    paragraphs = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]
    combined_text = "\n".join(paragraphs)
    return {
        "pages": [_page_result(1, combined_text)] if combined_text else [],
        "total_pages": 1,
        "file_name": os.path.basename(file_path),
    }


def _extract_txt(file_path: str) -> dict:
    with open(file_path, "r", encoding="utf-8", errors="ignore") as handle:
        text = handle.read()
    return {
        "pages": [_page_result(1, text)] if text.strip() else [],
        "total_pages": 1,
        "file_name": os.path.basename(file_path),
    }


def extract_text_from_file(file_path: str) -> dict:
    suffix = Path(file_path).suffix.lower()
    if suffix == ".pdf":
        return _extract_pdf(file_path)
    if suffix == ".docx":
        return _extract_docx(file_path)
    if suffix == ".txt":
        return _extract_txt(file_path)

    raise ValueError("Unsupported file type")
