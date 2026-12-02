export const SECTORS = {
  tech: {
    name: 'Công nghệ',
    icon: 'code',
    skill: 'tech',
    description: 'Phần mềm, hệ thống và sản phẩm số.',
    product: 'Nền tảng quản lý quy trình',
  },
  engineering: {
    name: 'Kỹ thuật',
    icon: 'gear',
    skill: 'design',
    description: 'Thiết kế, chế tạo và triển khai kỹ thuật.',
    product: 'Bộ cảm biến công nghiệp',
  },
  business: {
    name: 'Kinh doanh',
    icon: 'store',
    skill: 'sales',
    description: 'Thương mại, vận hành và tư vấn.',
    product: 'Bộ công cụ bán lẻ',
  },
  investment: {
    name: 'Đầu tư',
    icon: 'trend',
    skill: 'finance',
    description: 'Phân tích thị trường và chiến lược vốn.',
    product: 'Bản tin phân tích thị trường',
  },
  banking: {
    name: 'Ngân hàng',
    icon: 'bank',
    skill: 'finance',
    description: 'Thanh toán, tài chính và quản trị rủi ro.',
    product: 'Công cụ đối soát giao dịch',
  },
};

const DOMAINS = {
  tech: [
    ['software', 'Phần mềm doanh nghiệp', 'tech', 'Nền tảng quản lý quy trình', 'Số hóa kho văn phòng phẩm'],
    ['data', 'Dữ liệu & AI', 'tech', 'Trợ lý phân tích bán hàng', 'Dự báo nhu cầu theo mùa'],
    ['design', 'Thiết kế sản phẩm số', 'design', 'Bộ giao diện bán lẻ', 'Thiết kế lại cửa hàng trực tuyến'],
  ],
  engineering: [
    ['robotics', 'Tự động hóa', 'tech', 'Bộ điều khiển dây chuyền', 'Bộ đếm hàng bán tự động'],
    ['industrial', 'Thiết kế công nghiệp', 'design', 'Hệ kệ lắp ghép', 'Mẫu kệ trưng bày mô-đun'],
    ['energy', 'Năng lượng sạch', 'design', 'Bộ giám sát tiêu thụ điện', 'Khảo sát điện năng cửa hàng'],
  ],
  business: [
    ['retail', 'Bán lẻ & Thương mại', 'sales', 'Bộ công cụ bán lẻ', 'Kế hoạch mở cửa hàng mới'],
    [
      'branding',
      'Thương hiệu & Marketing',
      'design',
      'Bộ nhận diện cho cửa hàng nhỏ',
      'Bộ nhận diện Tiệm Giấy Mộc',
    ],
    ['operations', 'Tư vấn vận hành', 'sales', 'Công cụ theo dõi vận hành', 'Tái tổ chức hoạt động kho'],
  ],
  investment: [
    ['venture', 'Đầu tư mạo hiểm', 'finance', 'Cổng thẩm định startup', 'Hồ sơ vốn cho điểm bán mới'],
    [
      'research',
      'Phân tích thị trường',
      'finance',
      'Bản tin phân tích thị trường',
      'Khảo sát sức mua nội thành',
    ],
    [
      'portfolio',
      'Quản lý danh mục',
      'finance',
      'Công cụ theo dõi danh mục',
      'Kế hoạch phân bổ vốn cửa hàng',
    ],
  ],
  banking: [
    ['payment', 'Thanh toán số', 'tech', 'Cổng thanh toán cho tiểu thương', 'Tích hợp thanh toán tại quầy'],
    ['credit', 'Tín dụng doanh nghiệp', 'finance', 'Công cụ đánh giá tín dụng', 'Hồ sơ vay vốn cửa hàng'],
    ['risk', 'Quản trị rủi ro', 'finance', 'Công cụ đối soát giao dịch', 'Kiểm tra sai lệch giao dịch'],
  ],
};

export const SPECIALTIES = Object.fromEntries(
  Object.entries(DOMAINS).map(([sector, domains]) => [
    sector,
    domains.map(([id, name, skill, product, brief]) => ({ id, name, skill, product, brief })),
  ]),
);

export function companyFocus(sector, specialty) {
  return SPECIALTIES[sector]?.find(({ id }) => id === specialty) ?? SECTORS[sector];
}

export const DOMAIN_SUFFIXES = ['.vn', '.com', '.io', '.studio'];
export const COMPANY_COLORS = {
  lilac: { name: 'Tím pastel', hex: '#9d82c6' },
  mint: { name: 'Xanh ngọc', hex: '#54b69a' },
  amber: { name: 'Hổ phách', hex: '#f1b351' },
  coral: { name: 'San hô', hex: '#e88466' },
  blue: { name: 'Xanh lam', hex: '#73aabd' },
};

export function domainLabel(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 32)
    .replace(/^-+|-+$/g, '');
}

export const MODELS = {
  service: {
    name: 'Dịch vụ / Outsource',
    cash: 120_000,
    text: 'Có nhiều lựa chọn hợp đồng để quay vòng vốn.',
  },
  product: {
    name: 'Sản phẩm / Product',
    cash: 105_000,
    text: 'Chi phí phát triển thấp hơn và mở tính năng sản phẩm sớm.',
  },
};

export const SKILLS = {
  tech: 'Công nghệ',
  design: 'Thiết kế',
  sales: 'Kinh doanh',
  finance: 'Tài chính',
  people: 'Nhân sự',
};
export const ROLES = { specialist: 'Chuyên viên', hr: 'Nhân sự', lead: 'Trưởng nhóm' };
export const TALENTS = {
  focus: { name: '+6% hiệu suất làm việc', work: 1.06, recovery: 0, morale: 0 },
  resilience: { name: '+3 năng lượng phục hồi mỗi ngày', work: 1, recovery: 3, morale: 0 },
  teamwork: { name: '+2 điểm tinh thần ngày không OT', work: 1, recovery: 0, morale: 2 },
};

export const OFFICES = [
  {
    name: 'Văn phòng Khởi điểm',
    area: 'Quận Khởi Nghiệp',
    capacity: 3,
    cost: 0,
    rent: 2500,
    reputation: 0,
    comfort: 0,
    size: 28,
  },
  {
    name: 'Studio Cầu Mới',
    area: 'Quận Sáng Tạo',
    capacity: 6,
    cost: 47_000,
    rent: 6000,
    reputation: 19,
    comfort: 2,
    size: 72,
  },
  {
    name: 'Tầng cao Đại Lộ Tím',
    area: 'Quận Trung Tâm',
    capacity: 10,
    cost: 110_000,
    rent: 13_000,
    reputation: 40,
    comfort: 4,
    size: 140,
  },
  {
    name: 'Trụ sở Vịnh Mây',
    area: 'Quận Vịnh Mây',
    capacity: 14,
    cost: 240_000,
    rent: 24_000,
    reputation: 68,
    comfort: 6,
    size: 280,
  },
];

export const EQUIPMENT = [
  { name: 'Máy tính cơ bản', cost: 0, multiplier: 1 },
  { name: 'Máy trạm nâng cấp', cost: 18_000, multiplier: 1.18 },
  { name: 'Hạ tầng hiệu năng cao', cost: 46_000, multiplier: 1.38 },
  { name: 'Hệ thống vận hành đồng bộ', cost: 95_000, multiplier: 1.6 },
];

export const PARTNERS = {
  paper: {
    name: 'Tiệm Giấy Mộc',
    initials: 'GM',
    color: '#745cb5',
    tier: 'Doanh nghiệp nhỏ',
    reputation: 0,
    detail: 'Chuỗi văn phòng phẩm đang mở cửa hàng trực tuyến.',
  },
  bloom: {
    name: 'Bloom & Co.',
    initials: 'B',
    color: '#c57f64',
    tier: 'Doanh nghiệp nhỏ',
    reputation: 0,
    detail: 'Thương hiệu hoa tươi và quà tặng theo mùa.',
  },
  bridge: {
    name: 'Cầu Mới Logistics',
    initials: 'CM',
    color: '#517a9c',
    tier: 'Doanh nghiệp vừa',
    reputation: 19,
    detail: 'Đơn vị vận tải và quản lý chuỗi cung ứng nội thành.',
  },
  forge: {
    name: 'Kiteworks',
    initials: 'K',
    color: '#578d80',
    tier: 'Doanh nghiệp vừa',
    reputation: 24,
    detail: 'Công ty kỹ thuật chuyên tự động hóa nhà máy.',
  },
  aurora: {
    name: 'Aurora Capital',
    initials: 'A',
    color: '#a26491',
    tier: 'Tập đoàn',
    reputation: 35,
    detail: 'Quỹ đầu tư tài trợ các dự án phát triển thành phố.',
  },
  skyline: {
    name: 'Skyline Bank',
    initials: 'S',
    color: '#5364a0',
    tier: 'Tập đoàn',
    reputation: 41,
    detail: 'Ngân hàng phát triển mạng lưới thanh toán đô thị.',
  },
};

const BRIEFS = {
  tech: [
    'Landing page cho Tiệm Giấy Mộc',
    'Trang đặt hoa theo lịch',
    'Cổng theo dõi đơn hàng',
    'Ứng dụng kiểm soát dây chuyền',
    'Nền tảng báo cáo danh mục',
    'Cổng thanh toán cho tiểu thương',
  ],
  engineering: [
    'Mẫu kệ trưng bày mô-đun',
    'Cải tiến hệ thống tưới tự động',
    'Thiết kế băng chuyền phân loại',
    'Bộ giám sát nhịp dây chuyền',
    'Thẩm định mô hình năng lượng',
    'Thiết kế trang thiết bị chi nhánh',
  ],
  business: [
    'Kế hoạch mở cửa hàng mới',
    'Chiến dịch ra mắt gói quà',
    'Tái thiết quy trình giao nhận',
    'Kế hoạch đưa thiết bị ra thị trường',
    'Nghiên cứu nhu cầu của khách SME',
    'Chương trình giữ chân tiểu thương',
  ],
  investment: [
    'Phân tích hiệu quả điểm bán',
    'Mô hình lợi nhuận gói thuê bao',
    'Thẩm định phương án mở kho',
    'Hồ sơ gọi vốn cho dự án thiết bị',
    'Chiến lược phân bổ danh mục',
    'Phân tích khả năng cấp vốn SME',
  ],
  banking: [
    'Đối soát giao dịch cửa hàng',
    'Thiết kế quy trình thu định kỳ',
    'Giải pháp dòng tiền giao nhận',
    'Kiểm soát rủi ro tài trợ thiết bị',
    'Mô hình đánh giá tín dụng',
    'Tích hợp thanh toán khu thương mại',
  ],
};
const BASE_CONTRACTS = [
  { partner: 'paper', work: 27, days: 5, reward: 24_000, gain: 5 },
  { partner: 'bloom', work: 36, days: 6, reward: 35_000, gain: 6 },
  { partner: 'bridge', work: 62, days: 7, reward: 61_000, gain: 8 },
  { partner: 'forge', work: 83, days: 8, reward: 83_000, gain: 9 },
  { partner: 'aurora', work: 122, days: 9, reward: 128_000, gain: 11 },
  { partner: 'skyline', work: 156, days: 10, reward: 170_000, gain: 13 },
];

export function contractFor(sector, index, round = 0, direct = false, specialty = null) {
  const base = BASE_CONTRACTS[index];
  const focus = companyFocus(sector, specialty);
  const title = (index === 0 && focus.brief) || BRIEFS[sector][index];
  return {
    ...base,
    id: `${index}-${round}${direct ? '-d' : ''}`,
    index,
    title: round ? `${title} · Giai đoạn ${round + 1}` : title,
    skill: focus.skill,
    work: base.work + round * 8,
    reward: base.reward + round * 6000 + (direct ? 3000 : 0),
    source: direct ? 'Giới thiệu' : 'Chợ hợp đồng',
  };
}

const PROFILES = [
  ['Minh Anh', 'Tỉ mỉ', 'specialist', 6800, [80, 64, 45, 50, 49], '#e5a282'],
  ['Khánh Linh', 'Sáng tạo', 'specialist', 5700, [58, 83, 57, 48, 58], '#c3a0e4'],
  ['Gia Huy', 'Bền bỉ', 'specialist', 6000, [66, 55, 76, 66, 51], '#81c0b1'],
  ['Tuệ Nhi', 'Đồng cảm', 'hr', 8800, [45, 54, 69, 51, 88], '#efae99'],
  ['Quang Minh', 'Chủ động', 'lead', 10_500, [88, 75, 71, 81, 74], '#a1a8ed'],
  ['Ngọc Bảo', 'Điềm tĩnh', 'specialist', 7800, [67, 58, 70, 90, 55], '#dfa2bf'],
  ['An Nhiên', 'Thích nghi', 'specialist', 7500, [77, 75, 73, 72, 68], '#9dbadf'],
  ['Thanh Phương', 'Kiên trì', 'specialist', 7200, [65, 74, 84, 76, 61], '#e0bb86'],
  ['Hải Đăng', 'Tự chủ', 'specialist', 8300, [84, 69, 62, 78, 64], '#8ec3b6'],
  ['Mai Chi', 'Gắn kết', 'specialist', 8100, [73, 84, 75, 74, 78], '#dba5cf'],
  ['Trúc Lam', 'Cẩn trọng', 'specialist', 7800, [75, 65, 73, 88, 70], '#aab2e1'],
  ['Quốc An', 'Ham học', 'specialist', 7100, [74, 77, 74, 65, 70], '#e7b083'],
  ['Hà My', 'Linh hoạt', 'specialist', 7900, [83, 87, 68, 68, 63], '#9abfdd'],
  ['Nhật Tân', 'Hòa đồng', 'specialist', 7600, [73, 70, 86, 72, 79], '#a9bd95'],
  ['Đức Thịnh', 'Tập trung', 'specialist', 8300, [87, 74, 69, 80, 62], '#b8a3db'],
  ['Thảo Vy', 'Độc lập', 'specialist', 8000, [79, 82, 74, 79, 65], '#e7a99c'],
];
export const CANDIDATES = PROFILES.map(([name, trait, role, salary, scores, color], index) => ({
  id: `p${index}`,
  name,
  trait,
  role,
  salary,
  color,
  skills: Object.fromEntries(Object.keys(SKILLS).map((key, i) => [key, scores[i]])),
  talent: [
    'focus',
    'teamwork',
    'resilience',
    'teamwork',
    'focus',
    'resilience',
    'resilience',
    'resilience',
    'focus',
    'teamwork',
    'focus',
    'focus',
    'focus',
    'teamwork',
    'focus',
    'resilience',
  ][index],
}));
export const CITY = [
  {
    name: 'Quận Khởi Nghiệp',
    unlock: 0,
    icon: 'building',
    description: 'Căn cứ ban đầu và các cửa hàng địa phương.',
    perk: 'Hợp đồng cho doanh nghiệp nhỏ',
  },
  {
    name: 'Quận Sáng Tạo',
    unlock: 19,
    icon: 'sparkles',
    description: 'Studio và cộng đồng sáng lập đang phát triển.',
    perk: 'Văn phòng 6 chỗ và liên minh co-op',
  },
  {
    name: 'Quận Trung Tâm',
    unlock: 40,
    icon: 'bank',
    description: 'Các tổ chức tài chính và doanh nghiệp lớn.',
    perk: 'Văn phòng 10 chỗ và dự án tập đoàn',
  },
  {
    name: 'Quận Vịnh Mây',
    unlock: 68,
    icon: 'globe',
    description: 'Khu công nghệ và trụ sở điều hành vùng.',
    perk: 'Văn phòng 14 chỗ và dự án liên quận',
  },
];

export const COOP_PROJECTS = {
  creative: { title: 'Hạ tầng cho Phố Sáng Tạo', district: 1, work: 54, reward: 54_000 },
  central: { title: 'Cổng dữ liệu Trung Tâm', district: 2, work: 84, reward: 100_800 },
  waterfront: { title: 'Mạng vận hành Vịnh Mây', district: 3, work: 112, reward: 156_800 },
};
