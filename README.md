# Trò chơi từ vựng Tagalog

Trang web tĩnh (HTML/CSS/JS thuần) giúp học tiếng Tagalog bằng cách ghép cặp.

## Cách chơi

1. Chọn **nhóm chủ đề** (tất cả hoặc 1 trong 12 nhóm).
2. Chọn **chế độ chơi**:
   - `Việt ↔ Tagalog`: ghép chủ đề tiếng Việt với từ khóa Tagalog.
   - `Tagalog ↔ Giải thích`: ghép từ khóa Tagalog với câu giải thích bằng tiếng Tagalog.
   - `Tagalog ↔ Đồng/Trái nghĩa`: ghép từ khóa Tagalog với từ đồng nghĩa hoặc trái nghĩa.
3. Bấm 2 thẻ tương ứng để ghép. Ghép xong 6 cặp là thắng ván.
   - Mỗi cặp ghép đúng được tô một màu nền riêng.
   - Có âm thanh khi ghép đúng / sai (bật/tắt bằng nút Âm thanh).

## Dữ liệu

- `data.json` được sinh tự động từ `tao_pdf_tagalog.py` (100 chủ đề) và
  `dinh_nghia_tieng_tagalog.py` (100 định nghĩa tiếng Tagalog).
- `cau.json` gồm câu song ngữ từ kho GitHub và câu mới lấy từ tài liệu
  Telegram (`du_lieu_tagalog/cau_tu_telegram.json`).
- `data.json` có thêm mục `tu_vung_tu_telegram` (từ/cụm từ mới từ sách ảnh
  Telegram trích bằng OCR).
- Không chứa mật khẩu, token hay Service Account.

## Nguồn tài liệu Telegram

- 4 nhóm Tagalog riêng tư: *Tiếng Tagalog AI 02/03/04*, *Bài tập - Tiếng Tagalog*.
- Tài khoản `@xiuche_gaigoi2025`: 50 file `.docx` (50 chủ đề × 50 câu), 3 sách PDF,
  149 ảnh sách/ bài học được OCR, và file Excel 500 câu Anh – Tagalog – Việt.
- Script xử lý: `tai_tai_lieu_tagalog_telegram.py`, `ocr_anh_tagalog.py`,
  `trich_xuat_tai_lieu_tagalog.py`, `xay_du_lieu_tagalog_telegram.py`.

## Chạy thử local

```bash
python -m http.server 8080 --directory deploy_tro_choi_tagalog
# Mở http://127.0.0.1:8080/
```

## Triển khai

Chạy `python trien_khai_tro_choi_tagalog.py` để tạo/cập nhật repo GitHub và
Static Site trên Render (tài khoản dự phòng `henry.9931087354@gmail.com`).
