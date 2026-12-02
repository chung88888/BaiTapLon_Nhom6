#!/usr/bin/env python3
"""Check page size/count and required section/example text in the generated PDF."""

from pathlib import Path

from pypdf import PdfReader
from reportlab.lib.pagesizes import A4


PDF = Path(__file__).resolve().parent / "output" / "Dai_So_Tuyen_Tinh_2_Trang_A4.pdf"
REQUIRED = [
    "1. HỆ PHƯƠNG TRÌNH",
    "2. MA TRẬN VÀ MA TRẬN NGHỊCH ĐẢO",
    "3. ĐỊNH THỨC",
    "4. KHÔNG GIAN VECTƠ",
    "5. CƠ SỞ, SỐ CHIỀU VÀ TỌA ĐỘ",
    "6. ÁNH XẠ TUYẾN TÍNH",
    "7. TRỊ RIÊNG",
]


def main() -> int:
    if not PDF.is_file():
        raise SystemExit(f"Không tìm thấy PDF: {PDF}")
    reader = PdfReader(str(PDF))
    if len(reader.pages) != 2:
        raise SystemExit(f"PDF có {len(reader.pages)} trang, cần đúng 2.")
    for index, page in enumerate(reader.pages, start=1):
        box = page.mediabox
        if abs(float(box.width) - A4[0]) > 1.5 or abs(float(box.height) - A4[1]) > 1.5:
            raise SystemExit(f"Trang {index} không đúng khổ A4 dọc.")
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    missing = [label for label in REQUIRED if label not in text]
    if missing:
        raise SystemExit("Thiếu nội dung: " + ", ".join(missing))
    for index, title in enumerate(REQUIRED):
        start = text.index(title)
        end = text.index(REQUIRED[index + 1], start + len(title)) if index + 1 < len(REQUIRED) else len(text)
        if "Ví dụ" not in text[start:end]:
            raise SystemExit(f"Thiếu ví dụ ở {title}.")
    if not all((page.extract_text() or "").strip() for page in reader.pages):
        raise SystemExit("Có trang PDF rỗng.")
    print(f"OK: {PDF} - 2 trang A4 dọc, đủ 7 phần và có ví dụ.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
