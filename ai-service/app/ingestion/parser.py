"""
EduBranch AI — Document Parser.

Parses PDF and DOCX teaching material files into plain text.
Uses PyPDF for PDF parsing and python-docx for DOCX parsing.

Flow 1 implementation: Material Ingestion & RAG.
"""

import io
import re
import unicodedata
import zipfile
from pathlib import Path
from typing import Callable, Optional

from app.core.exceptions import DocumentParsingException
from app.core.logging import logger
from app.ingestion.ocr_engine import (
    ExtractionResult,
    MAX_LECTURE_PAGES_HARD_CAP,
    ProgressCallback,
    extract_pdf_with_ocr_fallback,
)


class DocumentParser:
    """Parses PDF (native + automatic CPU OCR fallback) and DOCX files into text."""

    SUPPORTED_MIME_TYPES = {
        "application/pdf": "_parse_pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "_parse_docx",
    }

    def __init__(
        self,
        *,
        max_pdf_pages: int = 10_000,
        enable_ocr: bool = True,
        progress_cb: Optional[ProgressCallback] = None,
    ) -> None:
        self.max_pdf_pages = max_pdf_pages
        self.enable_ocr = enable_ocr
        self.progress_cb = progress_cb
        self.last_extraction_result: Optional[ExtractionResult] = None

    def parse(self, file_path: Path, mime_type: str) -> str:
        """
        Parse a document file into plain text.

        Args:
            file_path: Path to the downloaded file from MinIO
            mime_type: MIME type of the document

        Returns:
            Extracted plain text

        Raises:
            DocumentParsingException: if parsing fails or MIME type is unsupported
        """
        handler_name = self.SUPPORTED_MIME_TYPES.get(mime_type)
        if not handler_name:
            raise DocumentParsingException(f"Unsupported MIME type: {mime_type}")

        handler = getattr(self, handler_name)
        logger.info("parsing_document", mime_type=mime_type, path=str(file_path))
        return handler(file_path)

    def parse_bytes(self, content: bytes, mime_type: str) -> str:
        """
        Parse document bytes directly (without writing to disk first).

        Args:
            content: Raw bytes from MinIO
            mime_type: MIME type of the document

        Returns:
            Extracted plain text
        """
        if mime_type == "application/pdf":
            return self._parse_pdf_bytes(content)
        elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            return self._parse_docx_bytes(content)
        else:
            raise DocumentParsingException(f"Unsupported MIME type: {mime_type}")

    def _parse_pdf(self, file_path: Path) -> str:
        try:
            with open(file_path, "rb") as f:
                return self._parse_pdf_bytes(f.read())
        except DocumentParsingException:
            raise
        except Exception as e:
            raise DocumentParsingException(f"PDF parsing failed: {e}") from e

    def _parse_pdf_bytes(self, content: bytes) -> str:
        """
        Parse multi-page PDF bytes into plain text with whitespace and UTF-8 normalization,
        automatically invoking CPU OCR on scanned / image-only pages.

        Raises:
            DocumentParsingException: if file is empty, corrupted, password-protected/encrypted,
                                      exceeds max_pdf_pages, or has no extractable text.
        """
        result = extract_pdf_with_ocr_fallback(
            content=content,
            clean_fn=self._clean_text,
            progress_cb=self.progress_cb,
            max_pages=self.max_pdf_pages,
            enable_ocr=self.enable_ocr,
        )
        self.last_extraction_result = result
        logger.info(
            "pdf_parsed",
            page_count=result.total_pages,
            ocr_pages=result.ocr_pages,
            extraction_mode=result.extraction_mode,
            char_count=len(result.combined_text),
        )
        return result.combined_text

    def _parse_docx(self, file_path: Path) -> str:
        try:
            with open(file_path, "rb") as f:
                return self._parse_docx_bytes(f.read())
        except DocumentParsingException:
            raise
        except Exception as e:
            raise DocumentParsingException(f"DOCX parsing failed: {e}") from e

    def _parse_docx_bytes(self, content: bytes) -> str:
        """
        Parse DOCX bytes into plain text, preserving paragraph structure, headings, and tables.

        Raises:
            DocumentParsingException: if file is empty, corrupted, invalid DOCX/ZIP format,
                                      or has no extractable text.
        """
        try:
            from docx import Document
            from docx.oxml.ns import qn
            from docx.opc.exceptions import PackageNotFoundError, OpcError
            from docx.text.paragraph import Paragraph
            from docx.table import Table
        except ImportError as e:
            raise DocumentParsingException("python-docx is not installed") from e

        if not content or len(content.strip()) == 0:
            raise DocumentParsingException("DOCX file is empty")

        try:
            doc = Document(io.BytesIO(content))
            sections: list[str] = []

            if hasattr(doc, "element") and hasattr(doc.element, "body") and doc.element.body is not None:
                for child in doc.element.body:
                    if child.tag.endswith("p"):
                        p = Paragraph(child, doc)
                        text = p.text.strip()
                        if text:
                            style_name = getattr(p.style, "name", "") or ""
                            if style_name.startswith("Heading 1") or style_name.lower() == "title":
                                sections.append(f"# {text}")
                            elif style_name.startswith("Heading 2"):
                                sections.append(f"## {text}")
                            elif style_name.startswith("Heading 3"):
                                sections.append(f"### {text}")
                            elif style_name.startswith("Heading"):
                                sections.append(f"#### {text}")
                            else:
                                sections.append(text)
                    elif child.tag.endswith("tbl"):
                        t = Table(child, doc)
                        from app.ingestion.layout import table_text
                        rows = []
                        seen = set()
                        marked = False
                        for row in t.rows:
                            values = [None] * row.grid_cols_before
                            for cell in row.cells:
                                values.append(None if cell._tc in seen else cell.text)
                                seen.add(cell._tc)
                            values.extend([None] * row.grid_cols_after)
                            if not rows:
                                flag = row._tr.find(f"{qn('w:trPr')}/{qn('w:tblHeader')}")
                                marked = (
                                    flag is not None
                                    and flag.get(qn("w:val"), "true").lower() in {"1", "true", "on"}
                                    and all(values)
                                )
                            rows.append(values)
                        sections.append(table_text(rows, header=marked))
            else:
                for para in doc.paragraphs:
                    text = para.text.strip()
                    if text:
                        sections.append(text)

            combined_text = "\n\n".join(sections)
            cleaned = self._clean_text(combined_text)

            if not cleaned.strip():
                raise DocumentParsingException("No extractable text found in DOCX")

            logger.info("docx_parsed", section_count=len(sections), char_count=len(cleaned))
            return cleaned

        except DocumentParsingException:
            raise
        except (PackageNotFoundError, OpcError) as e:
            raise DocumentParsingException(f"Corrupted or invalid DOCX file: {e}") from e
        except zipfile.BadZipFile as e:
            raise DocumentParsingException(f"Corrupted or invalid DOCX file (not a valid zip package): {e}") from e
        except KeyError as e:
            raise DocumentParsingException(f"Invalid DOCX structure (missing required document components): {e}") from e
        except Exception as e:
            raise DocumentParsingException(f"DOCX parsing failed: {e}") from e

    @staticmethod
    def _clean_text(text: str) -> str:
        """
        Normalize text:
        - Normalize unicode to canonical NFC format (handling Vietnamese diacritics / tones)
        - Remove null bytes, non-printable control chars, zero-width spaces, BOM
        - Normalize line breaks (CRLF/CR -> LF)
        - Collapse consecutive spaces and blank lines
        - Strip leading and trailing whitespace
        """
        if not text:
            return ""

        text = unicodedata.normalize("NFC", text)

        text = text.replace("\ufeff", "").replace("\ufffe", "").replace("\u200b", "")
        text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)

        text = text.replace("\r\n", "\n").replace("\r", "\n")

        text = re.sub(r"[ \t]{2,}", " ", text)

        text = re.sub(r"\n{3,}", "\n\n", text)

        return text.strip()
