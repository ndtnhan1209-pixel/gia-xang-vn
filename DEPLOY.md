# Hướng dẫn đưa app lên mạng (Cloudflare, gói miễn phí)

Làm lần lượt từng bước. Giao diện Cloudflare và GitHub có thể đổi tên nút đôi chút, nếu thấy khác thì chụp màn hình gửi lại để được chỉ tiếp.

## Bước 1. Tạo tài khoản Cloudflare
1. Vào cloudflare.com, đăng ký tài khoản miễn phí, xác nhận email.
2. Bật xác thực 2 bước cho Cloudflare. Làm tương tự cho GitHub.

## Bước 2. Đưa mã lên GitHub
1. Trên GitHub bấm **New repository**. Đặt tên `gia-xang-vn`, chọn **Private**.
2. **Không** tích chọn thêm README, .gitignore hay license (kho phải trống).
3. Giải nén tệp zip nhận được. Ở trang kho trống, bấm liên kết **uploading an existing file**, kéo thả **toàn bộ nội dung bên trong** thư mục đã giải nén vào (gồm `site`, `worker`, `tests`, `wrangler.toml`...).
4. Kéo xong bấm **Commit changes**.

## Bước 3. Tạo kho lưu giá (KV) và điền mã vào wrangler.toml
1. Trong Cloudflare mở trang **Workers KV** (menu Storage & databases hoặc Workers & Pages tùy giao diện).
2. Bấm **Create instance**, đặt tên `gia-xang-prices`, bấm **Create**.
3. Tìm **ID** của kho vừa tạo (chuỗi dài gồm chữ và số) rồi sao chép.
4. Trên GitHub mở tệp `wrangler.toml`, bấm biểu tượng cây bút (Edit).
5. Thay dòng `id = "ĐIỀN_ID_SAU_KHI_TẠO_KV"` bằng `id = "<ID vừa sao chép>"`. Giữ nguyên dấu ngoặc kép. Bấm **Commit changes**.

## Bước 4. Kết nối GitHub với Cloudflare
1. Trong Cloudflare vào **Workers & Pages**, bấm **Create application**, chọn **GitHub**.
2. Cho phép Cloudflare truy cập GitHub. Nên chọn **Only select repositories** và chỉ chọn kho `gia-xang-vn`.
3. Chọn kho `gia-xang-vn`.
4. **Tên Worker phải là `gia-xang-vn`**, trùng với dòng `name` trong `wrangler.toml`, nếu không bản dựng sẽ lỗi.
5. Giữ nguyên các ô còn lại (nhánh `main`, lệnh deploy mặc định `npx wrangler deploy`), bấm **Save and Deploy**.

## Bước 5. Kiểm tra
1. Khi xong, Cloudflare hiện địa chỉ dạng `gia-xang-vn.<tên-bạn>.workers.dev`. Mở địa chỉ đó.
2. Ban đầu trang hiện **"Chưa có dữ liệu giá"**. Đó là bình thường, giá đầu tiên xuất hiện sau lượt chạy đầu, **tối đa khoảng 15 phút**.
3. Sau đó tải lại trang, nếu thấy bảng giá và giờ kiểm tra là thành công.
4. Nếu quá 30 phút vẫn chưa có giá, mở mục **Logs** của Worker trong Cloudflare, tìm dòng bắt đầu bằng "Cập nhật giá lỗi:" và gửi dòng đó lại.

## Nếu gặp sự cố
- **Bản dựng báo lỗi về KV hoặc id:** Bước 3 chưa điền đúng ID.
- **Bản dựng báo lỗi về tên Worker:** tên Worker khác `gia-xang-vn`.
- **Trang báo lỗi "Không tải được dữ liệu mới":** xem Logs như ở Bước 5.
- **Muốn gỡ app xuống:** vào Worker trong Cloudflare, Settings, xóa Worker.

## Giới hạn của gói miễn phí cần biết
- Kho KV cho phép 100.000 lượt đọc và 1.000 lượt ghi mỗi ngày. App ghi khoảng 96 lần mỗi ngày, rất xa giới hạn.
- Mỗi người mở trang gọi API 1 lần mỗi 5 phút. Khoảng vài trăm người mở trang suốt ngày là chạm giới hạn đọc. Khi chạm, trang vẫn hiện giá cũ kèm cảnh báo.
- Bộ nhớ đệm của API chỉ hoạt động khi dùng tên miền riêng, không hoạt động trên địa chỉ `workers.dev`.
