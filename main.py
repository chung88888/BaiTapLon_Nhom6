#!/usr/bin/env python3
"""Build a compact, two-page A4 linear algebra review sheet."""

from __future__ import annotations

from pathlib import Path
import sys

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Flowable, Frame, Paragraph, Spacer


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "output" / "Dai_So_Tuyen_Tinh_2_Trang_A4.pdf"

INK = colors.HexColor("#1D2D35")
TEAL = colors.HexColor("#12677A")
PALE = colors.HexColor("#EAF3F5")
MUTED = colors.HexColor("#63747B")
RULE = colors.HexColor("#B8C9CE")
PAPER = colors.white


def locate_font() -> tuple[Path, Path, Path, Path]:
    """Find a Unicode sans-serif family with regular, bold, italic and bold-italic faces."""
    families = [
        (
            Path("/System/Library/Fonts/Supplemental"),
            "Arial.ttf",
            "Arial Bold.ttf",
            "Arial Italic.ttf",
            "Arial Bold Italic.ttf",
        ),
        (
            Path("/Library/Fonts"),
            "Arial.ttf",
            "Arial Bold.ttf",
            "Arial Italic.ttf",
            "Arial Bold Italic.ttf",
        ),
        (
            Path("C:/Windows/Fonts"),
            "arial.ttf",
            "arialbd.ttf",
            "ariali.ttf",
            "arialbi.ttf",
        ),
        (
            Path("/usr/share/fonts/truetype/dejavu"),
            "DejaVuSans.ttf",
            "DejaVuSans-Bold.ttf",
            "DejaVuSans-Oblique.ttf",
            "DejaVuSans-BoldOblique.ttf",
        ),
    ]
    for directory, regular, bold, italic, bold_italic in families:
        paths = tuple(directory / name for name in (regular, bold, italic, bold_italic))
        if all(path.is_file() for path in paths):
            return paths  # type: ignore[return-value]
    raise FileNotFoundError(
        "Không tìm thấy font Unicode. Cài Arial hoặc DejaVu Sans rồi chạy lại."
    )


def register_fonts() -> None:
    regular, bold, italic, bold_italic = locate_font()
    pdfmetrics.registerFont(TTFont("ReviewSans", str(regular)))
    pdfmetrics.registerFont(TTFont("ReviewSans-Bold", str(bold)))
    pdfmetrics.registerFont(TTFont("ReviewSans-Italic", str(italic)))
    pdfmetrics.registerFont(TTFont("ReviewSans-BoldItalic", str(bold_italic)))
    pdfmetrics.registerFontFamily(
        "ReviewSans",
        normal="ReviewSans",
        bold="ReviewSans-Bold",
        italic="ReviewSans-Italic",
        boldItalic="ReviewSans-BoldItalic",
    )


BODY_STYLE = ParagraphStyle(
    "ReviewBody",
    fontName="ReviewSans",
    fontSize=8.55,
    leading=10.4,
    textColor=INK,
    spaceAfter=0,
    allowWidows=0,
    allowOrphans=0,
)
HEADING_STYLE = ParagraphStyle(
    "ReviewHeading",
    fontName="ReviewSans",
    fontSize=9.0,
    leading=10.8,
    textColor=TEAL,
    spaceAfter=0,
    allowWidows=0,
    allowOrphans=0,
)


class SectionBlock(Flowable):
    """A non-splitting section card that keeps each heading with its explanation."""

    def __init__(self, number: int, title: str, body: str):
        super().__init__()
        self.number = number
        self.title = title
        self.body_text = body
        self.heading: Paragraph | None = None
        self.body: Paragraph | None = None
        self.heading_height = 0.0
        self.body_height = 0.0

    def wrap(self, avail_width: float, avail_height: float) -> tuple[float, float]:
        # Build Paragraphs lazily: register_fonts() runs before layout begins.
        if self.heading is None:
            self.heading = Paragraph(f"<b>{self.number}. {self.title}</b>", HEADING_STYLE)
            self.body = Paragraph(self.body_text, BODY_STYLE)
        self.width = avail_width
        _, self.heading_height = self.heading.wrap(avail_width - 12, avail_height)
        _, self.body_height = self.body.wrap(avail_width - 4, avail_height)
        self.height = 4 + self.heading_height + 4 + self.body_height + 5
        return self.width, self.height

    def draw(self) -> None:
        c = self.canv
        top = self.height
        band_height = self.heading_height + 4
        c.saveState()
        c.setFillColor(PALE)
        c.roundRect(0, top - 3 - band_height, self.width, band_height, 3, stroke=0, fill=1)
        c.setFillColor(TEAL)
        c.roundRect(0, top - 3 - band_height, 3, band_height, 1, stroke=0, fill=1)
        assert self.heading is not None and self.body is not None
        self.heading.drawOn(c, 7, top - 5 - self.heading_height)
        self.body.drawOn(c, 2, top - 8 - self.heading_height - self.body_height)
        c.restoreState()


SECTIONS = {
    1: SectionBlock(
        1,
        "HỆ PHƯƠNG TRÌNH TUYẾN TÍNH VÀ MA TRẬN",
        "<b>Dạng hệ:</b> a_i1 x1+...+a_in xn=b_i (i=1,...,m), tương đương Ax=b; ma trận bổ sung (A|b).<br/>"
        "<b>Phép dòng sơ cấp:</b> đổi hai dòng; nhân một dòng với k != 0; cộng bội của dòng khác. Pivot là số khác 0 đầu tiên của dòng; cột trụ chứa pivot. Bậc thang: dòng 0 ở cuối, pivot dịch phải qua mỗi dòng; bậc thang rút gọn (RREF): pivot bằng 1 và là số khác 0 duy nhất trong cột trụ.<br/>"
        "<b>Gauss-Jordan:</b> đưa (A|b) về RREF. Dòng [0 ... 0 | c], c != 0 suy ra vô nghiệm. Có nghiệm khi rank(A)=rank(A|b); duy nhất khi hạng bằng n; vô số nghiệm khi hạng nhỏ hơn n (n-r ẩn tự do, r=rank(A)).<br/>"
        "<b>Thuần nhất Ax=0:</b> luôn có nghiệm tầm thường x=0; r=n khi và chỉ khi chỉ có nghiệm đó; r nhỏ hơn n thì vô số nghiệm (n-r tham số; chắc chắn nếu n&gt;m).<br/>"
        "<b>Ví dụ:</b> x+y=3, 2x-y=0. [1 1|3]; [2 -1|0] -> R2 &lt;- R2-2R1 -> [1 1|3]; [0 -3|-6] -> R2 chia -3, R1-R2 -> [1 0|1]; [0 1|2]. Vậy (x,y)=(1,2).",
    ),
    2: SectionBlock(
        2,
        "MA TRẬN VÀ MA TRẬN NGHỊCH ĐẢO",
        "<b>Phép toán:</b> cộng/trừ cùng cỡ theo từng phần tử; (kA)ij=kaij; (AB)ij=sum_k aik bkj (số cột A = số dòng B; thường AB != BA). Chuyển vị: (A^T)ji=aij; (A+B)^T=A^T+B^T; (AB)^T=B^T A^T.<br/>"
        "<b>Dạng đặc biệt:</b> đường chéo, đơn vị I, tam giác trên/dưới, đối xứng A=A^T. Hạng r là số pivot; rank(A) không vượt min(m,n), rank(A)=rank(A^T).<br/>"
        "<b>Khả nghịch:</b> A vuông cấp n: rank(A)=n khi và chỉ khi det(A) != 0. Nếu A=[[a,b],[c,d]], A^-1=(1/(ad-bc))[[d,-b],[-c,a]]. Tính bằng Gauss-Jordan: (A|I)->(I|A^-1). (AB)^-1=B^-1 A^-1.<br/>"
        "<b>Giải ma trận:</b> AX=B suy ra X=A^-1 B; XA=B suy ra X=B A^-1 (nhân đúng phía).<br/>"
        "<b>Ví dụ:</b> A=[[1,2],[3,5]], det A=5-6=-1. A^-1=[[-5,2],[3,-1]]. Kiểm tra AA^-1=[[1,0],[0,1]]=I.",
    ),
    3: SectionBlock(
        3,
        "ĐỊNH THỨC",
        "<b>Cách tính:</b> det[[a,b],[c,d]]=ad-bc. Với [[a,b,c],[d,e,f],[g,h,i]], Sarrus: aei+bfg+cdh-ceg-bdi-afh. Minor Mij: bỏ dòng i, cột j; phần bù đại số Cij=(-1)^(i+j)Mij. Laplace: khai triển theo dòng i, det A=sum_j aijCij (tương tự theo cột).<br/>"
        "<b>Tính chất:</b> det(A^T)=det A; đổi hai dòng đổi dấu; nhân một dòng với k làm det nhân k; cộng bội dòng khác không đổi det; det(AB)=det A det B; det(kA)=k^n det A. Ma trận vuông det A=0 khi và chỉ khi các dòng/cột phụ thuộc tuyến tính.<br/>"
        "<b>Phụ hợp, Cramer:</b> adj(A)=(Cij)^T; nếu det A != 0 thì A^-1=adj(A)/det A. Với Ax=b vuông và det A != 0: xj=det(Aj)/det(A), Aj thay cột j của A bằng b.<br/>"
        "<b>Ví dụ:</b> 2x+y=5, x+3y=7. D=|2 1;1 3|=5. Dx=|5 1;7 3|=8; Dy=|2 5;1 7|=9. Cramer cho (x,y)=(8/5,9/5).",
    ),
    4: SectionBlock(
        4,
        "KHÔNG GIAN VECTƠ",
        "<b>Không gian con</b> W của V: chứa 0; u,v thuộc W thì u+v thuộc W; u thuộc W, k thuộc R thì ku thuộc W.<br/>"
        "<b>Tổ hợp, hệ sinh:</b> u=c1v1+…+cmvm là tổ hợp tuyến tính; Span(S) gồm mọi tổ hợp tuyến tính của S. Span(S)=V thì S sinh V.<br/>"
        "<b>ĐLTT/PTTT:</b> c1v1+...+cmvm=0 chỉ có nghiệm ci=0 khi và chỉ khi ĐLTT; có nghiệm khác 0 khi và chỉ khi PTTT. Với ma trận A có m vectơ làm cột: ĐLTT khi và chỉ khi rank(A)=m; nếu m=n thì tương đương det(A) != 0. KGVT là tập với phép cộng và nhân vô hướng thỏa các tiên đề tuyến tính.<br/>"
        "<b>Ví dụ:</b> v1=(1,1), v2=(1,-1). det[[1,1],[1,-1]]=-2 != 0, nên hai vectơ ĐLTT và là cơ sở của R^2.",
    ),
    5: SectionBlock(
        5,
        "CƠ SỞ, SỐ CHIỀU VÀ TỌA ĐỘ",
        "<b>Cơ sở:</b> vừa sinh V vừa ĐLTT; dim(V) là số vectơ trong cơ sở. dim(R^n)=n; dim(P_n)=n+1; dim(M_mxn)=mn. Trong V n chiều, hệ n vectơ ĐLTT (hoặc hệ sinh) là cơ sở.<br/>"
        "<b>Tọa độ:</b> nếu u=sum_i ci vi theo cơ sở B=(v1,...,vn), thì [u]B=(c1,...,cn)^T.<br/>"
        "<b>Đổi cơ sở:</b> P_B'->B có các cột [u_j']B; [v]B=P_B'->B[v]B'. Tìm P trong R^n bằng dòng: nếu B,B' là ma trận có các vectơ cơ sở làm cột, (B|B')->(I|P).<br/>"
        "<b>Ví dụ:</b> B=((1,1),(1,-1)), u=(4,2). Giải c1+c2=4, c1-c2=2, được c1=3,c2=1; [u]B=(3,1)^T.",
    ),
    6: SectionBlock(
        6,
        "ÁNH XẠ TUYẾN TÍNH",
        "<b>Tuyến tính:</b> f(u+v)=f(u)+f(v), f(ku)=kf(u) với mọi u,v,k. Ker(f)={u:f(u)=0}; Im(f)={f(u)}. Định lý số chiều: dim U=dim Ker(f)+dim Im(f). Đơn cấu khi và chỉ khi Ker(f)={0}; toàn cấu khi và chỉ khi Im(f)=V; đẳng cấu khi và chỉ khi song ánh.<br/>"
        "<b>Ma trận:</b> [f(u)]B'=[f]B',B[u]B; với f:V->V, [f]B'=P^-1[f]B P, P=P_B'->B.<br/>"
        "<b>Ví dụ:</b> f(x,y)=(x+y,x-y). Cơ sở chuẩn: [f]=[[1,1],[1,-1]]. Ker f: x+y=0, x-y=0, suy ra x=y=0; do đó Ker f={(0,0)}, f đơn cấu (và toàn cấu vì cùng R^2).",
    ),
    7: SectionBlock(
        7,
        "TRỊ RIÊNG, DẠNG TOÀN PHƯƠNG, EUCLID",
        "<b>Trị riêng:</b> Ax=lambda x, x != 0; det(A-lambda I)=0. A chéo hóa được khi và chỉ khi có n vectơ riêng ĐLTT; P=(p1,...,pn), P^-1AP=D=diag(lambda_i), A^k=PD^kP^-1.<br/>"
        "<b>Euclid:</b> trong R^n, tích vô hướng x·y=sum_i x_i y_i; trực giao nếu x·y=0.<br/>"
        "<b>Dạng toàn phương:</b> H(x)=x^T A x, A=A^T. H(x)&gt;0 với mọi x khác 0 là xác định dương; H(x)&lt;0 là xác định âm; nhận cả hai dấu là không xác định. Sylvester: xác định dương khi và chỉ khi các định thức con chính đầu Delta_k đều lớn hơn 0; xác định âm khi và chỉ khi (-1)^k Delta_k đều lớn hơn 0. Có trị riêng dương và âm thì không xác định; nếu có trị riêng 0 mà không có hai dấu trái nhau thì suy biến/bán xác định. A đối xứng chéo hóa trực giao: P^TAP=D; x=Py thì H=sum_i lambda_i y_i^2.<br/>"
        "<b>Ví dụ trị riêng:</b> A=[[2,1],[1,2]]. det(A-lambda I)=(2-lambda)^2-1=0, được lambda=3,1; vectơ riêng lần lượt (1,1),(1,-1).<br/>"
        "<b>Ví dụ dạng:</b> H=x^2-4xy+y^2 có A=[[1,-2],[-2,1]], trị riêng 3,-1, nên không xác định (nhận cả giá trị dương và âm).",
    ),
}


def make_frame(x: float, y: float, width: float, height: float) -> Frame:
    return Frame(
        x,
        y,
        width,
        height,
        leftPadding=0,
        rightPadding=0,
        topPadding=0,
        bottomPadding=0,
        showBoundary=0,
    )


def render_column(c: canvas.Canvas, frame: Frame, section_numbers: list[int]) -> None:
    story: list[Flowable] = []
    for index, number in enumerate(section_numbers):
        if index:
            story.append(Spacer(1, 7))
        story.append(SECTIONS[number])
    frame.addFromList(story, c)
    if story:
        names = ", ".join(str(flowable.number) for flowable in story if isinstance(flowable, SectionBlock))
        raise RuntimeError(f"Nội dung cột tràn khung (phần {names or section_numbers}).")


def draw_page_header(c: canvas.Canvas, page: int, width: float, height: float, margin: float) -> float:
    c.saveState()
    c.setFillColor(TEAL)
    if page == 1:
        c.setFont("ReviewSans-Bold", 15.2)
        c.drawString(margin, height - 27, "ÔN TẬP ĐẠI SỐ TUYẾN TÍNH")
        c.setFont("ReviewSans", 8.2)
        c.setFillColor(MUTED)
        c.drawString(margin, height - 42, "Kỳ 2025-2026  |  Tóm lược 7 chủ đề theo đề cương")
        rule_y = height - 51
        top = height - 62
    else:
        c.setFont("ReviewSans-Bold", 10.2)
        c.drawString(margin, height - 25, "ĐẠI SỐ TUYẾN TÍNH  |  TÓM TẮT ÔN THI")
        c.setFont("ReviewSans", 8)
        c.setFillColor(MUTED)
        c.drawRightString(width - margin, height - 25, "Công thức + ví dụ nhanh")
        rule_y = height - 36
        top = height - 46
    c.setStrokeColor(RULE)
    c.setLineWidth(0.55)
    c.line(margin, rule_y, width - margin, rule_y)
    c.restoreState()
    return top


def draw_page_footer(c: canvas.Canvas, page: int, width: float, margin: float) -> None:
    c.saveState()
    c.setStrokeColor(RULE)
    c.setLineWidth(0.45)
    c.line(margin, 18, width - margin, 18)
    c.setFont("ReviewSans", 7.1)
    c.setFillColor(MUTED)
    c.drawString(margin, 8, "Tóm lược theo đề cương ôn tập Đại số tuyến tính 2025-2026")
    c.drawRightString(width - margin, 8, f"{page} / 2")
    c.restoreState()


def build_pdf() -> Path:
    register_fonts()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    width, height = A4
    margin = 23
    column_gap = 18
    column_width = (width - 2 * margin - column_gap) / 2
    bottom = 27
    temporary = OUTPUT.with_suffix(".tmp.pdf")
    c = canvas.Canvas(str(temporary), pagesize=A4, pageCompression=1)
    c.setTitle("Ôn tập Đại số tuyến tính - 2 trang A4")
    c.setAuthor("Tài liệu ôn tập")
    c.setSubject("Tóm lược 7 phần theo đề cương Đại số tuyến tính 2025-2026")

    top = draw_page_header(c, 1, width, height, margin)
    frame_height = top - bottom
    frame1 = make_frame(margin, bottom, column_width, frame_height)
    frame2 = make_frame(margin + column_width + column_gap, bottom, column_width, frame_height)
    render_column(c, frame1, [1, 2])
    render_column(c, frame2, [3, 4])
    c.setStrokeColor(RULE)
    c.setLineWidth(0.35)
    c.line(margin + column_width + column_gap / 2, bottom, margin + column_width + column_gap / 2, top)
    draw_page_footer(c, 1, width, margin)
    c.showPage()

    top = draw_page_header(c, 2, width, height, margin)
    frame_height = top - bottom
    frame1 = make_frame(margin, bottom, column_width, frame_height)
    frame2 = make_frame(margin + column_width + column_gap, bottom, column_width, frame_height)
    render_column(c, frame1, [5, 6])
    render_column(c, frame2, [7])
    c.setStrokeColor(RULE)
    c.setLineWidth(0.35)
    c.line(margin + column_width + column_gap / 2, bottom, margin + column_width + column_gap / 2, top)
    draw_page_footer(c, 2, width, margin)
    c.save()
    validate_pdf(temporary)
    temporary.replace(OUTPUT)
    return OUTPUT


def validate_pdf(path: Path) -> None:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    if len(reader.pages) != 2:
        raise ValueError(f"Cần đúng 2 trang, tìm thấy {len(reader.pages)}.")
    expected = (A4[0], A4[1])
    for page_number, page in enumerate(reader.pages, start=1):
        box = page.mediabox
        actual = (float(box.width), float(box.height))
        if any(abs(a - e) > 1.5 for a, e in zip(actual, expected)):
            raise ValueError(f"Trang {page_number} không phải A4 dọc: {actual} pt.")
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    section_titles = (
        "1. HỆ PHƯƠNG TRÌNH",
        "2. MA TRẬN VÀ MA TRẬN NGHỊCH ĐẢO",
        "3. ĐỊNH THỨC",
        "4. KHÔNG GIAN VECTƠ",
        "5. CƠ SỞ, SỐ CHIỀU VÀ TỌA ĐỘ",
        "6. ÁNH XẠ TUYẾN TÍNH",
        "7. TRỊ RIÊNG",
    )
    for title in section_titles:
        if title not in text:
            raise ValueError(f"Không tìm thấy mục {title} trong văn bản PDF.")
    for index, title in enumerate(section_titles):
        start = text.index(title)
        end = text.index(section_titles[index + 1], start + len(title)) if index + 1 < len(section_titles) else len(text)
        if "Ví dụ" not in text[start:end]:
            raise ValueError(f"Phần {index + 1} chưa có ví dụ.")


def main() -> int:
    try:
        output = build_pdf()
    except Exception as exc:  # show a useful error when run from the README instructions
        print(f"Lỗi tạo PDF: {exc}", file=sys.stderr)
        return 1
    print(f"Đã tạo: {output}")
    print("Kiểm tra: đúng 2 trang A4 dọc, đủ 7 phần.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
