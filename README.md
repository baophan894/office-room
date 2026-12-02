# Khởi Phố

Game mô phỏng CEO startup góc nhìn isometric, ưu tiên màn hình PC. Người chơi tự lập công ty, điều hành đội ngũ, ký hợp đồng, mở rộng văn phòng và tham gia các dự án chung của thành phố.

## Chạy local

Cần Node.js 22.13 trở lên và trình duyệt PC hỗ trợ WebGL 2 để hiển thị văn phòng và thành phố bằng Three.js.

```sh
npm ci
npm start
```

Mở [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Trên macOS có Chrome, có thể dùng `npm run game` để mở cửa sổ game riêng sau khi server khởi động. Dùng `npm run dev` trong lúc sửa mã nguồn và `npm test` để chạy bộ kiểm thử mô phỏng, co-op và phiên lưu.

## Vòng chơi

- Khi lập công ty, chọn một trong năm ngành, ngách chuyên môn, mô hình dịch vụ hoặc sản phẩm, tên CEO và tên công ty. Có thể làm một mình hoặc mở phòng dự án chung ngay ngày đầu. Ngách quyết định kỹ năng chủ lực, hợp đồng đầu và sản phẩm của công ty.
- Bấm trực tiếp CEO, nhân viên hoặc bàn trống trong văn phòng để giao việc, cho nghỉ hoặc xem ứng viên. Phím **1** vào văn phòng, **2** mở hợp đồng, **3** mở đội ngũ, **M** mở thành phố và **Esc** đóng bảng thao tác.
- Đăng tin theo vị trí và ngân sách trong **Tuyển dụng**. Hồ sơ đủ điều kiện có thể về từ ngày hôm sau. Bấm **Xem CV** để đọc, phỏng vấn và quyết định tuyển.
- Mở **Hợp đồng** hoặc bấm vào đối tác trên bản đồ để gửi thư hay gặp trực tiếp. Qua ngày để chờ phản hồi rồi mở bản giấy, ký và nhận tạm ứng.
- Trên bản đồ, kéo để di chuyển, chọn quận để đổi góc nhìn và bấm vào đối tác để xem tạm ứng, hạn giao và tiến độ dự kiến. Bốn quận có các mốc riêng để mở trụ sở, khách hàng lớn và dự án co-op.
- Chuyển ngày bằng **Qua ngày** hoặc chọn tốc độ tự chạy. Thu chi, lương, năng lượng, tinh thần và chế độ OT được tính theo ngày. Tiền thuê và lương được quyết toán cuối mỗi tuần bảy ngày trong game.
- Menu bánh răng có tài chính, nâng cấp, nhật ký và co-op. Chính sách trong **Đội ngũ** cho phép quản lý tăng ca, tự phỏng vấn bằng HR và tự phân công bằng trưởng nhóm.

## Tiến độ và co-op

Tiến độ được lưu tự động vào MongoDB khi đặt `KHOIPHO_MONGODB_URI` trên máy chủ hoặc trong tệp `.env` local. Tên database mặc định là `office_simulator`, có thể đặt bằng `KHOIPHO_MONGODB_DB`. Nếu bỏ biến kết nối, tiến độ được lưu trong `data/game.sqlite`. Hai kho lưu hoạt động độc lập. Các tab trong cùng hồ sơ trình duyệt dùng chung công ty. Để mở trên thiết bị khác cùng máy chủ, tạo mã ở **Lưu liên thiết bị**, rồi nhập tại **Mở bản lưu có sẵn**. Mỗi lần tạo mã sẽ thay mã cũ. Các trình duyệt đã mở thành công vẫn được liên kết.

Dự án ở khu khởi nghiệp mở ngay ngày 1. Có thể tạo hoặc tham gia phòng bằng mã mời. Các dự án ở quận khác mở theo danh tiếng. Chủ phòng có thể khóa nhận người mới và quản lý thành viên trước khi hoàn thành dự án. Mỗi công ty góp tối đa một lượt mỗi ngày. Phần thưởng được chia theo công sức. Quận Trung Tâm và Quận Vịnh Mây có dự án chung riêng sau khi mở khóa.

Server mặc định chỉ nghe ở máy local. Nếu tự triển khai, dùng `KHOIPHO_HOST` và `PORT` để đặt địa chỉ nghe, `KHOIPHO_DB` để trỏ vào SQLite trên ổ lưu bền, và `KHOIPHO_SECURE_COOKIE=1` khi chạy sau HTTPS.

[Lộ trình](PLAN.md). Icon Phosphor theo giấy phép MIT và bộ chữ Be Vietnam Pro theo OFL, lưu kèm trong `public/vendor`.
