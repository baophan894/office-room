# Khởi Phố

Game mô phỏng CEO startup góc nhìn isometric, ưu tiên màn hình PC. Người chơi tự lập công ty, điều hành đội ngũ, ký hợp đồng, mở rộng văn phòng và tham gia các dự án chung của thành phố.

## Chạy local

Cần Node.js 22.13 trở lên. Dự án dùng các mô-đun có sẵn trong Node.js.

```sh
npm start
```

Mở [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Trên macOS có Chrome, có thể dùng `npm run game` để mở cửa sổ game riêng sau khi server khởi động. Dùng `npm run dev` trong lúc sửa mã nguồn và `npm test` để chạy bộ kiểm thử mô phỏng, co-op và phiên lưu.

## Vòng chơi

- Khi lập công ty, chọn một trong năm ngành, ngách chuyên môn, mô hình dịch vụ hoặc sản phẩm, tên CEO, tên công ty và tên miền trong game. Ngách quyết định kỹ năng chủ lực, hợp đồng đầu và sản phẩm của công ty.
- Bấm trực tiếp CEO, nhân viên hoặc bàn trống trong văn phòng để giao việc, cho nghỉ hoặc xem ứng viên. Phím **1** vào văn phòng, **2** mở hợp đồng, **3** mở đội ngũ, **M** mở thành phố và **Esc** đóng bảng thao tác.
- Trên bản đồ, kéo để di chuyển, chọn quận để đổi góc nhìn và bấm vào đối tác để xem tạm ứng, hạn giao và tiến độ dự kiến. Bốn quận có các mốc riêng để mở trụ sở, khách hàng lớn và dự án co-op.
- Chuyển ngày bằng **Qua ngày** hoặc chọn tốc độ tự chạy. Thu chi, lương, năng lượng, tinh thần và chế độ OT được tính theo ngày. Tiền thuê và lương được quyết toán cuối mỗi tuần bảy ngày trong game.
- Menu bánh răng có tài chính, nâng cấp, nhật ký và co-op. Chính sách trong **Đội ngũ** cho phép quản lý tăng ca, tự phỏng vấn bằng HR và tự phân công bằng trưởng nhóm.

## Tiến độ và co-op

Tiến độ được lưu tự động vào `data/game.sqlite`. Các tab trong cùng hồ sơ trình duyệt dùng chung công ty. Để mở trên thiết bị khác cùng máy chủ, tạo mã ở **Lưu liên thiết bị**, rồi nhập tại **Mở bản lưu có sẵn**. Mỗi lần tạo mã sẽ thay mã cũ. Các trình duyệt đã mở thành công vẫn được liên kết.

Đạt 19 điểm danh tiếng để tạo hoặc tham gia co-op bằng mã mời. Chủ phòng có thể khóa nhận người mới và quản lý thành viên trước khi hoàn thành dự án. Mỗi công ty góp tối đa một lượt mỗi ngày. Phần thưởng được chia theo công sức. Quận Trung Tâm và Quận Vịnh Mây có dự án chung riêng sau khi mở khóa.

Server mặc định chỉ nghe ở máy local. Nếu tự triển khai, dùng `KHOIPHO_HOST` và `PORT` để đặt địa chỉ nghe, `KHOIPHO_DB` để trỏ vào SQLite trên ổ lưu bền, và `KHOIPHO_SECURE_COOKIE=1` khi chạy sau HTTPS.

[Lộ trình](PLAN.md). Icon Phosphor theo giấy phép MIT và bộ chữ Be Vietnam Pro theo OFL, lưu kèm trong `public/vendor`.
