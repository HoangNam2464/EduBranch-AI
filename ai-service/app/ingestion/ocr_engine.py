"""
EduBranch AI — Pre-configured Hybrid OCR & Page Extraction Engine.

Combines native PDF text layer extraction (`pypdf`) with automatic page-level
CPU OCR fallback for scanned / image-based lecture pages using standard
pre-packaged open-source OCR engines from GitHub:
  1. Tesseract LSTM (`tesseract-ocr` `vie+eng`, full Vietnamese Unicode diacritics)
  2. RapidOCR ONNX Runtime (`RapidAI/RapidOCR` CPU ONNX model, zero-GPU fallback)

Pages are rendered via `pypdfium2` only when native text extraction yields
insufficient text (< MIN_NATIVE_PAGE_CHARS), keeping digital PDFs fast (5-15s SLA)
while seamlessly handling scanned university lecture handouts (30-90s SLA).
"""

from __future__ import annotations

import io
import shutil
import math
import threading
from dataclasses import dataclass
from typing import Callable, Optional

from app.core.exceptions import DocumentParsingException
from app.core.logging import logger
from app.ingestion.text_quality import DAMAGE, clean_lecture_text

MIN_NATIVE_PAGE_CHARS = 12
MAX_LECTURE_PAGES_HARD_CAP = 30
OCR_RENDER_SCALE = 2.0  # ~144 DPI: optimal balance of Vietnamese diacritic clarity and CPU speed

ProgressCallback = Callable[[int, int, bool], None]


@dataclass
class ExtractedPage:
    page_number: int
    text: str
    used_ocr: bool
    ocr_engine: Optional[str] = None


@dataclass
class ExtractionResult:
    pages: list[ExtractedPage]
    combined_text: str
    total_pages: int
    ocr_pages: int
    native_pages: int
    extraction_mode: str  # "NATIVE_TEXT" | "OCR_HYBRID" | "OCR_FULL"
    ocr_engine_used: Optional[str]


_pdfium_lock = threading.Lock()
_rapidocr_lock = threading.Lock()
_rapidocr_instance = None


def _get_rapidocr_engine():
    """Lazy-initialize singleton RapidOCR ONNX Runtime CPU engine."""
    global _rapidocr_instance
    if _rapidocr_instance is not None:
        return _rapidocr_instance
    with _rapidocr_lock:
        if _rapidocr_instance is not None:
            return _rapidocr_instance
        from rapidocr import EngineType, RapidOCR

        _rapidocr_instance = RapidOCR(
            params={
                "Det.engine_type": EngineType.ONNXRUNTIME,
                "Cls.engine_type": EngineType.ONNXRUNTIME,
                "Rec.engine_type": EngineType.ONNXRUNTIME,
                "Rec.lang_type": "vi",
            }
        )
        return _rapidocr_instance


def _has_tesseract_binary() -> bool:
    return shutil.which("tesseract") is not None


def ocr_pil_image(pil_image) -> tuple[str, str]:
    """
    Run CPU OCR on a rendered PIL page image.
    Prefers Tesseract LSTM (`vie+eng`) when available on PATH for 100% Vietnamese
    diacritic fidelity, falling back to RapidOCR ONNX Runtime (`vi`).
    """
    if _has_tesseract_binary():
        try:
            import pytesseract

            available_langs = set()
            try:
                available_langs = set(pytesseract.get_languages(config=""))
            except Exception:
                available_langs = {"vie", "eng"}

            lang = "vie+eng" if "vie" in available_langs else ("eng" if "eng" in available_langs else None)
            text = pytesseract.image_to_string(
                pil_image,
                lang=lang,
                config="--oem 1 --psm 6",
                timeout=20,
            )
            if isinstance(text, str) and text.strip():
                return text.strip(), f"tesseract-{lang or 'default'}"
        except Exception as tess_err:
            logger.warning("tesseract_ocr_fallback_to_rapidocr", error=str(tess_err))

    try:
        engine = _get_rapidocr_engine()
        output = engine(pil_image)
        txts = getattr(output, "txts", None)
        if txts:
            joined = "\n".join(str(line).strip() for line in txts if str(line).strip())
            return joined, "rapidocr-onnx"
        if isinstance(output, tuple) and output[0]:
            lines = [str(item[1]).strip() for item in output[0] if len(item) > 1 and str(item[1]).strip()]
            return "\n".join(lines), "rapidocr-onnx"
        return "", "rapidocr-onnx"
    except Exception as rapid_err:
        logger.warning("rapidocr_page_failed", error=str(rapid_err))
        return "", "none"


def extract_pdf_with_ocr_fallback(
    content: bytes,
    clean_fn: Callable[[str], str],
    progress_cb: Optional[ProgressCallback] = None,
    max_pages: int = MAX_LECTURE_PAGES_HARD_CAP,
    enable_ocr: bool = True,
) -> ExtractionResult:
    """
    Extract text page-by-page from PDF bytes, automatically invoking OCR on pages
    without an embedded text layer.

    Enforces `max_pages` upfront so textbook / multi-chapter uploads are stopped
    before spending CPU cycles on 100+ OCR pages.
    """
    try:
        from pypdf import PdfReader
        from pypdf.errors import EmptyFileError, FileNotDecryptedError, PdfReadError, PyPdfError
    except ImportError as e:
        raise DocumentParsingException("pypdf is not installed") from e

    if not content or len(content.strip()) == 0:
        raise DocumentParsingException("PDF file is empty")

    from app.ingestion.layout import PDFLayout
    layout = PDFLayout(content)
    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            raise DocumentParsingException("Password-protected or encrypted PDF is not supported")

        total_pages = len(reader.pages)
        if total_pages == 0:
            raise DocumentParsingException("PDF file contains zero pages")

        if total_pages > max_pages:
            raise DocumentParsingException(
                f"SCOPE_TOO_BROAD: Tệp PDF có {total_pages} trang (vượt giới hạn tối đa {max_pages} trang cho 1 bài giảng đơn lẻ). "
                "Vui lòng chỉ tải lên tài liệu của 1 bài giảng, không gửi cả chương rộng hoặc cả cuốn sách/giáo trình."
            )

        extracted_pages: list[ExtractedPage] = []
        ocr_pages = 0
        native_pages = 0
        ocr_engine_used: Optional[str] = None

        for idx, page in enumerate(reader.pages, start=1):
            try:
                raw_native = page.extract_text() or ""
                raw_native = layout.extract(idx - 1, raw_native)
            except FileNotDecryptedError as e:
                raise DocumentParsingException("Password-protected or encrypted PDF is not supported") from e
            except Exception as extract_err:
                logger.warning("pdf_native_extract_warning", page=idx, total=total_pages, error=str(extract_err))
                raw_native = ""

            cleaned_native = clean_lecture_text(clean_fn(raw_native))
            non_ws_len = len("".join(cleaned_native.split()))

            damaged = bool(DAMAGE.search(cleaned_native))
            if (non_ws_len >= MIN_NATIVE_PAGE_CHARS and not damaged) or not enable_ocr:
                if cleaned_native:
                    native_pages += 1
                extracted_pages.append(
                    ExtractedPage(page_number=idx, text=cleaned_native, used_ocr=False)
                )
                if progress_cb:
                    progress_cb(idx, total_pages, False)
                continue

            if progress_cb:
                progress_cb(idx, total_pages, True)
            # Page lacks native text -> rasterize with pypdfium2 and run CPU OCR
            ocr_text = ""
            engine_name: Optional[str] = None
            try:
                import pypdfium2 as pdfium

                # PDFium is not thread-safe. Copy the pixels before releasing the bitmap.
                with _pdfium_lock, pdfium.PdfDocument(content) as doc:
                    page_obj = doc[idx - 1]
                    width, height = page_obj.get_size()
                    scale = min(OCR_RENDER_SCALE, 4096 / max(width, height), math.sqrt(8_000_000 / (width * height)))
                    bitmap = page_obj.render(scale=scale)
                    pil_img = bitmap.to_pil().copy()
                    bitmap.close()
                    page_obj.close()
                raw_ocr, engine_name = ocr_pil_image(pil_img)
                ocr_text = clean_lecture_text(clean_fn(raw_ocr))
            except Exception as render_err:
                logger.warning("pdf_ocr_render_warning", page=idx, error=str(render_err))

            if (damaged and len("".join(ocr_text.split())) >= max(12, non_ws_len // 2)) or len("".join(ocr_text.split())) > non_ws_len:
                ocr_pages += 1
                if engine_name and engine_name != "none":
                    ocr_engine_used = engine_name
                extracted_pages.append(
                    ExtractedPage(
                        page_number=idx,
                        text=ocr_text,
                        used_ocr=True,
                        ocr_engine=engine_name,
                    )
                )
            else:
                if cleaned_native:
                    native_pages += 1
                extracted_pages.append(
                    ExtractedPage(page_number=idx, text=cleaned_native, used_ocr=False)
                )
                if progress_cb:
                    progress_cb(idx, total_pages, False)

        combined = clean_fn("\n\n".join(p.text for p in extracted_pages if p.text))
        if not combined.strip():
            raise DocumentParsingException(
                "No extractable text found in PDF even after OCR scan (blank or corrupted scan)"
            )

        if ocr_pages == 0:
            mode = "NATIVE_TEXT"
        elif native_pages == 0:
            mode = "OCR_FULL"
        else:
            mode = "OCR_HYBRID"

        logger.info(
            "pdf_extracted_with_hybrid_ocr",
            total_pages=total_pages,
            native_pages=native_pages,
            ocr_pages=ocr_pages,
            extraction_mode=mode,
            ocr_engine=ocr_engine_used,
            char_count=len(combined),
        )

        return ExtractionResult(
            pages=extracted_pages,
            combined_text=combined,
            total_pages=total_pages,
            ocr_pages=ocr_pages,
            native_pages=native_pages,
            extraction_mode=mode,
            ocr_engine_used=ocr_engine_used,
        )

    except DocumentParsingException:
        raise
    except FileNotDecryptedError as e:
        raise DocumentParsingException(f"Password-protected or encrypted PDF is not supported: {e}") from e
    except EmptyFileError as e:
        raise DocumentParsingException(f"PDF file is empty or corrupted: {e}") from e
    except (PdfReadError, PyPdfError) as e:
        raise DocumentParsingException(f"Corrupted or invalid PDF file: {e}") from e
    except Exception as e:
        raise DocumentParsingException(f"PDF parsing failed: {e}") from e
    finally:
        layout.close()
