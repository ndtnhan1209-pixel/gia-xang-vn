# Giá xăng VN

Trang web hiển thị giá xăng dầu bán lẻ hiện tại ở Việt Nam. Khi có giá mới, trang tự cập nhật.

## Cách hoạt động (3 phần)

1. **worker/**: đoạn chương trình tự chạy mỗi 15 phút, lấy giá từ nguồn và đối chiếu.
2. **Kho lưu giá**: lưu giá mới nhất để trang web đọc nhanh (Cloudflare KV).
3. **site/**: trang web nền đen, màu vàng hổ phách, đọc giá từ kho và hiển thị.

## Trạng thái dự án

Đang làm theo quy trình 10 giai đoạn. Hiện ở **Giai đoạn 6: lập trình** (đã viết xong, chờ báo cáo).

Đã viết: đọc bảng giá từ nguồn, lượt cập nhật giá (giữ giá cũ khi lỗi), cổng `/api/prices`, trang web.
Đã chạy thử bằng dữ liệu giả lập (`npm test`). **Chưa** thử với mạng thật, Cloudflare thật hay trình duyệt thật.

Chưa triển khai: `wrangler.toml` còn chỗ trống mã kho KV, cần điền khi triển khai.
Cách đưa lên mạng: xem `DEPLOY.md`.

## Hạ tầng dự kiến

Cloudflare (gói miễn phí) cho cả 3 phần. Mã nguồn lưu trên GitHub.

## Lưu ý bảo mật

Không ghi mật khẩu, khóa bí mật hay token vào các tệp trong dự án. Những thứ đó được khai báo riêng trên Cloudflare.
