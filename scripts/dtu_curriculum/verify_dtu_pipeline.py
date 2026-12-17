"""
Offline parsing verification of Duy Tan University (DTU) lecture materials against
EduBranch AI's Hybrid OCR, Single-Lecture Scope Guard, and Model-Aware Chunker.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "ai-service"))
sys.path.insert(0, str(ROOT / "scripts" / "dtu_curriculum"))

from build_dtu_lectures import build_all_dtu_lecture_files  # noqa: E402
from app.core.exceptions import DocumentParsingException  # noqa: E402
from app.ingestion.service import _parse_and_chunk_sync  # noqa: E402


def main() -> None:
    out_dir = ROOT / "scripts" / "dtu_curriculum" / "generated_lectures"
    items = build_all_dtu_lecture_files(out_dir)
    print(f"Generated {len(items)} DTU lecture files in {out_dir}:\n")

    for item in items:
        raw = Path(item["path"]).read_bytes()
        pages_seen: list[tuple[int, int, bool]] = []
        try:
            chunks, _txt, summary = _parse_and_chunk_sync(
                raw,
                item["mime_type"],
                "00000000-0000-4000-8000-000000000001",
                "gemini",
                item["filename"],
                lambda cur, tot, ocr: pages_seen.append((cur, tot, ocr)),
            )
            assert not item["expect_rejected_scope"], f"Expected rejection for {item['filename']}"
            assert summary["sla_met"] is True, f"SLA exceeded on {item['filename']}: {summary['elapsed_ms']}ms"
            assert len(chunks) >= 1
            if item["format"] == "scanned_pdf":
                assert summary["extraction_mode"] == "OCR_FULL" and "NIST" in _txt
            if item["format"] == "pdf":
                assert summary["extraction_mode"] == "NATIVE_TEXT"
            print(
                f"  [PASS] {item['course_code']:<10} | {item['format']:<11} | "
                f"mode={summary['extraction_mode']:<11} | pages={summary['total_pages']} (ocr={summary['ocr_pages']}) | "
                f"words={summary['word_count']:<4} | chunks={len(chunks)} | outline={len(summary['outline'])} | "
                f"time={summary['elapsed_ms']}ms <= {summary['sla_target_seconds']}s SLA | "
            )
        except DocumentParsingException as exc:
            msg = str(exc)
            assert item["expect_rejected_scope"] and "SCOPE_TOO_BROAD" in msg, f"Unexpected failure on {item['filename']}: {msg}"
            print(f"  [PASS - AUTO-CANCELLED] {item['course_code']:<10} | {msg}")


if __name__ == "__main__":
    main()
