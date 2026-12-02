# Ôn tập Đại số tuyến tính - 2 trang A4

Project tạo một tài liệu PDF tiếng Việt gồm đúng hai trang A4 dọc. Nội dung tóm tắt bảy phần theo đề cương nguồn trong `source/`, kèm công thức và ví dụ đã tính.

## Cài đặt và chạy trên macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 main.py
```

Khi chạy thành công, chương trình in đường dẫn PDF đầu ra. File mặc định là:

```text
output/Dai_So_Tuyen_Tinh_2_Trang_A4.pdf
```

## Kiểm tra PDF

```bash
python3 check_pdf.py
```

Script kiểm tra số trang, khổ A4 dọc, nội dung bảy phần và văn bản trên cả hai trang. Để kiểm tra hình ảnh, có thể kết xuất bằng Poppler:

```bash
pdftoppm -png output/Dai_So_Tuyen_Tinh_2_Trang_A4.pdf /tmp/dai-so-tuyen-tinh
```

PDF nhúng font Unicode từ máy chạy chương trình. Trên macOS, chương trình tự tìm Arial; nếu dùng hệ điều hành khác, cần cài Arial hoặc DejaVu Sans.

## Cấu trúc

```text
main.py                         # dựng PDF bằng ReportLab
check_pdf.py                    # kiểm tra trang, khổ giấy và nội dung
requirements.txt                # thư viện Python
source/                         # đề cương PDF gốc để tra cứu
output/Dai_So_Tuyen_Tinh_2_Trang_A4.pdf
```
