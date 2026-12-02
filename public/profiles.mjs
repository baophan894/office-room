import { CANDIDATES, SKILLS } from './catalog.mjs';

const experience = [
  ['Lập trình viên web', 'Studio Nếp', '2022 – nay', 'Cổng đặt hàng Bếp Phố', 'Dựng luồng đặt hàng và trang quản lý đơn cho các cửa tiệm trong khu. Phụ trách triển khai, kiểm thử và sửa lỗi sau khi bàn giao.', 'Công nghệ phần mềm', 'JavaScript · API · Kiểm thử'],
  ['Thiết kế sản phẩm', 'Mộc Studio', '2023 – nay', 'Ứng dụng Vườn Nhỏ', 'Phỏng vấn người dùng, vẽ luồng mua hàng và bàn giao thư viện thành phần dùng chung cho nhóm phát triển.', 'Thiết kế truyền thông', 'Nghiên cứu UX · Prototype · Thiết kế hệ thống'],
  ['Chuyên viên kinh doanh', 'Tạp hóa Gió', '2022 – nay', 'Kênh đại lý Phố Tây', 'Tìm cửa hàng đối tác, soạn báo giá và theo dõi đơn hàng từ lúc dùng thử đến lúc gia hạn.', 'Quản trị kinh doanh', 'CRM · Báo giá · Đàm phán'],
  ['Chuyên viên tuyển dụng', 'Nhà Mầm', '2020 – nay', 'Chương trình thực tập Mùa Hè', 'Viết mô tả công việc, sàng lọc hồ sơ và phối hợp với trưởng nhóm để chấm phỏng vấn theo cùng tiêu chí.', 'Quản trị nhân lực', 'Sàng lọc CV · Phỏng vấn · Onboarding'],
  ['Trưởng nhóm kỹ thuật', 'Xưởng Bánh Răng', '2019 – nay', 'Nền tảng điều phối Vòng Quay', 'Dẫn nhóm năm người, chia phạm vi từng đợt phát hành và rà soát rủi ro kỹ thuật trước khi vận hành.', 'Kỹ thuật máy tính', 'Kiến trúc · Điều phối · Review code'],
  ['Chuyên viên tài chính', 'Quỹ Cánh Diều', '2021 – nay', 'Bộ theo dõi dòng tiền', 'Đối soát thu chi, lập dự báo theo tuần và phân tích tác động của các khoản đầu tư trước cuộc họp hội đồng.', 'Tài chính doanh nghiệp', 'Dự báo · Đối soát · Phân tích'],
  ['Kỹ sư triển khai', 'Mạng Ngõ Nhỏ', '2022 – nay', 'Bảng điều khiển kho Bến Nam', 'Tích hợp thiết bị với hệ thống kho, theo dõi lỗi theo ca và hướng dẫn khách hàng tự xử lý sự cố thường gặp.', 'Hệ thống thông tin', 'Tích hợp · Vận hành · Hỗ trợ'],
  ['Chuyên viên phát triển khách hàng', 'Hạt Thóc', '2021 – nay', 'Chương trình cửa hàng đồng hành', 'Khảo sát nhu cầu, đề xuất gói thử nghiệm và tổng hợp phản hồi định kỳ cho nhóm sản phẩm.', 'Kinh doanh thương mại', 'Phát triển thị trường · Báo cáo · Chăm sóc khách hàng'],
  ['Kỹ sư backend', 'Đèn Biển Labs', '2020 – nay', 'Dịch vụ lịch giao hàng', 'Thiết kế hàng đợi xử lý yêu cầu, bổ sung đo độ trễ và viết tài liệu xử lý sự cố cho ca trực.', 'Khoa học máy tính', 'Node.js · Cơ sở dữ liệu · Quan sát hệ thống'],
  ['Thiết kế dịch vụ', 'Nhịp Cầu Studio', '2021 – nay', 'Quầy hỗ trợ Một Chạm', 'Vẽ hành trình khách hàng, thử nghiệm tại quầy và hướng dẫn đội vận hành áp dụng quy trình mới.', 'Thiết kế tương tác', 'Hành trình khách hàng · Workshop · Prototype'],
  ['Chuyên viên kiểm soát', 'Tổ hợp Hoa Giấy', '2022 – nay', 'Kiểm soát chi phí sản xuất', 'Xây quy trình đối chiếu chứng từ và phát hiện chênh lệch theo từng hạng mục vật tư.', 'Kế toán quản trị', 'Kiểm soát nội bộ · Dữ liệu · Báo cáo'],
  ['Phân tích nghiệp vụ', 'Bản Đồ Số', '2023 – nay', 'Sổ tay vận hành cho cửa hàng', 'Ghi nhận yêu cầu từ ba nhóm, chuẩn hóa quy trình và tổ chức buổi nghiệm thu với người dùng.', 'Hệ thống thông tin quản lý', 'Phân tích yêu cầu · Nghiệm thu · Quy trình'],
  ['Kỹ sư frontend', 'Mực Tím Studio', '2021 – nay', 'Cổng học tập Hạt Mưa', 'Xây thư viện giao diện và đo hiệu năng trên máy cấu hình thấp. Phối hợp thiết kế kiểm tra bàn phím và độ tương phản.', 'Công nghệ thông tin', 'Frontend · Hiệu năng · Trợ năng'],
  ['Quản lý khách hàng', 'Thương hội Gió Đông', '2021 – nay', 'Mạng lưới đối tác Vườn Chợ', 'Quản lý lịch trao đổi, xử lý yêu cầu sau bán và thương lượng gia hạn với nhóm khách hàng lâu năm.', 'Quản trị dịch vụ', 'Quản lý tài khoản · Đàm phán · Báo cáo'],
  ['Kỹ sư tự động hóa', 'Cơ khí Cỏ Lau', '2020 – nay', 'Dây chuyền phân loại Ánh Sớm', 'Theo dõi thông số dây chuyền, tinh chỉnh ngưỡng cảnh báo và viết hướng dẫn bàn giao cho ca vận hành.', 'Kỹ thuật tự động hóa', 'Cảm biến · Kiểm thử · Điều khiển'],
  ['Thiết kế sản phẩm số', 'Phòng Màu', '2022 – nay', 'Ứng dụng Sổ Thu Chi', 'Thiết kế luồng giao dịch, đọc dữ liệu thử nghiệm và chỉnh giao diện theo các bước người dùng thường bỏ dở.', 'Thiết kế đồ họa', 'Thiết kế giao diện · Thử nghiệm · Phân tích'],
];

export function portrait(person, large = false) {
  const index = Number(person.id.slice(1));
  const column = index % 4;
  const row = Math.floor(index / 4);
  return `<span class="candidate-portrait${large ? ' portrait-large' : ''}" role="img" aria-label="Chân dung ${person.name}" style="--portrait-x:${column * 100 / 3}%;--portrait-y:${row * 100 / 3}%"></span>`;
}

export function resumeFor(id) {
  const person = CANDIDATES.find((candidate) => candidate.id === id);
  if (!person) return null;
  const index = Number(person.id.slice(1));
  const [title, employer, period, project, description, study, tools] = experience[index];
  const skills = Object.entries(person.skills).sort((a, b) => b[1] - a[1]).map(([key, score]) => [SKILLS[key], score]);
  return { person, title, employer, period, project, description, study, tools, skills };
}
