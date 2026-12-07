# Xếp Thời Khóa Biểu HCMUT

Ứng dụng web xếp thời khóa biểu trực quan cho sinh viên Đại học Bách Khoa TP.HCM (HCMUT), hỗ trợ dán dữ liệu trực tiếp từ trang ĐKMH (MyBK).

## Tính năng chính

- **Nhập dữ liệu ĐKMH (MyBK):** Hỗ trợ dán nhiều môn cùng lúc hoặc thêm/cập nhật từng môn; tự động chuẩn hóa Unicode, giải mã chuỗi tuần học, phân tách CS1 (Quận 10) / CS2 (Thủ Đức), và tự động lọc bỏ các nhóm lớp `CC` / `A` (giữ lại `L`, `TT`, `TN`, `CN`, ...).
- **Kéo thả & ghép cặp buổi:** Các lớp `Cặp 2 buổi` tự động đi cùng nhau; hỗ trợ kéo từ danh sách vào lưới hoặc kéo đổi trực tiếp một buổi trên lưới sang khung giờ lớp khác cùng môn.
- **Phát hiện trùng lịch & chuyển cơ sở:** Phân biệt **trùng cứng cùng tuần** (đỏ) và **trùng tiết khác tuần chẵn/lẻ** (cam), chia cột song song khi trùng tiết, cảnh báo ngày đổi cơ sở `CS1–CS2`, và lọc theo tuần học.
- **Gợi ý nhanh:** Tự động tìm TKB không trùng cứng theo 3 tiêu chí (`Ưu tiên sáng`, `0 trùng tiết`, `Ít ngày nhất`).
- **Lưu tự động & Copy mã lớp:** Lưu trạng thái trên `localStorage` và copy nhanh danh sách mã môn/lớp.

## Phát triển cục bộ

```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy lên GitHub Pages

Bản build tĩnh (`dist/`) được publish trực tiếp lên nhánh `gh-pages` của repository và phục vụ qua GitHub Pages.
