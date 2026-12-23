import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AppNotification,
  CalendarEntry,
  CartItem,
  Customer,
  DishCustomizations,
  FoodItem,
  GroupOrderRoom,
  LoyaltyTier,
  Order,
  OrderStatus,
  OrderTimelineStep,
  PackageCatalogItem,
  PointHistoryEntry,
  ReviewItem,
  SupportTicket,
  UserPackage,
  Voucher,
} from '../src/types.ts';

export const REDEEMABLE_REWARDS = [
  { id: 'rw1', title: 'Voucher giảm 15.000₫', pointsCost: 150, discountAmount: 15000, minOrder: 45000 },
  { id: 'rw2', title: 'Voucher giảm 30.000₫', pointsCost: 280, discountAmount: 30000, minOrder: 80000 },
  { id: 'rw3', title: 'Voucher giảm 50.000₫', pointsCost: 450, discountAmount: 50000, minOrder: 120000 },
];

const WEDNESDAY_SPECIAL_DISH_IDS = [1, 2, 5, 10];
const FREE_SHIPPING_DISTRICTS = [
  'quận 1', 'q1', 'quận 2', 'q2', 'quận 3', 'q3', 'quận 4', 'q4',
  'quận 5', 'q5', 'quận 10', 'q10', 'quận 12', 'q12',
  'bình thạnh', 'gò vấp', 'thủ đức', 'tân bình', 'tân phú',
];

export function calculateShipping(address: string): number {
  if (!address.trim()) return 0;
  const lower = address.toLowerCase();
  const isFree = FREE_SHIPPING_DISTRICTS.some((d) => lower.includes(d));
  return isFree ? 0 : 15000;
}

export function isDayClosedForOrdering(dateStr: string): { closed: boolean; reason?: string } {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  if (dateStr < todayStr) {
    return { closed: true, reason: 'Ngày đã qua, không thể đặt món.' };
  }
  if (dateStr === todayStr) {
    const cutoff = new Date(todayStr + 'T07:00:00');
    if (now >= cutoff) {
      return { closed: true, reason: 'Đã qua hạn đặt cơm trong ngày (07:00 sáng).' };
    }
  }
  return { closed: false };
}

export function checkVoucherEligibility(
  voucher: Voucher,
  cart: CartItem[],
  customerOrderCount: number,
  useDay: string
): { eligible: boolean; discount: number; reason?: string } {
  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  const rawSubtotal = cart.reduce((s, i) => s + (i.unitPrice ?? i.price) * i.qty, 0);

  if (voucher.discountType === 'first_order') {
    if (customerOrderCount > 0) {
      return { eligible: false, discount: 0, reason: 'Chỉ áp dụng cho đơn hàng đầu tiên của bạn.' };
    }
    const calc = Math.round(rawSubtotal * ((voucher.percent || 20) / 100));
    const capped = voucher.maxDiscount ? Math.min(calc, voucher.maxDiscount) : calc;
    return { eligible: true, discount: capped };
  }

  if (voucher.discountType === 'group_order') {
    if (totalQty < (voucher.minQuantity || 4)) {
      return { eligible: false, discount: 0, reason: `Cần đặt từ ${voucher.minQuantity || 4} phần cơm trở lên.` };
    }
    return { eligible: true, discount: Math.round(rawSubtotal * ((voucher.percent || 5) / 100)) };
  }

  if (voucher.discountType === 'wednesday') {
    if (!useDay || new Date(useDay + 'T00:00:00').getDay() !== 3) {
      return { eligible: false, discount: 0, reason: 'Chỉ áp dụng cho đơn nhận cơm vào ngày Thứ Tư.' };
    }
    const wedItems = cart.filter((item) => WEDNESDAY_SPECIAL_DISH_IDS.includes(item.id));
    if (wedItems.length === 0) {
      return { eligible: false, discount: 0, reason: 'Giỏ hàng chưa có món ưu đãi Thứ Tư.' };
    }
    const wedSubtotal = wedItems.reduce((s, i) => s + (i.unitPrice ?? i.price) * i.qty, 0);
    return { eligible: true, discount: Math.round(wedSubtotal * 0.2) };
  }

  if (voucher.discountType === 'loyalty_reward' || voucher.discountType === 'percent') {
    if (voucher.minOrderTotal && rawSubtotal < voucher.minOrderTotal) {
      return { eligible: false, discount: 0, reason: `Đơn tối thiểu ${voucher.minOrderTotal}đ.` };
    }
    if (voucher.fixedAmount) {
      return { eligible: true, discount: Math.min(rawSubtotal, voucher.fixedAmount) };
    }
    const calc = Math.round(rawSubtotal * ((voucher.percent || 10) / 100));
    const capped = voucher.maxDiscount ? Math.min(calc, voucher.maxDiscount) : calc;
    return { eligible: true, discount: capped };
  }

  return { eligible: false, discount: 0 };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'toitrua-db.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const keyBuffer = Buffer.from(key, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derived);
}

export function createSessionToken(customerId: string, role: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: customerId,
      role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      jti: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string
): { sub: string; role: string; exp: number } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function computeLoyaltyTier(points: number): LoyaltyTier {
  if (points >= 3500) return 'Platinum';
  if (points >= 1500) return 'Gold';
  if (points >= 500) return 'Silver';
  return 'Member';
}

export function getTierMultiplier(tier: LoyaltyTier): number {
  switch (tier) {
    case 'Platinum':
      return 2.0;
    case 'Gold':
      return 1.5;
    case 'Silver':
      return 1.2;
    default:
      return 1.0;
  }
}

export function calculateCustomizationExtra(custom?: DishCustomizations): number {
  if (!custom) return 0;
  let extra = custom.ricePortion === 'Thêm cơm' ? 5000 : 0;
  const toppingPrices: Record<string, number> = {
    'Thêm trứng ốp la': 8000,
    'Thêm rau củ hấp': 10000,
    'Thêm canh rong biển nhỏ': 12000,
    'Thêm chả lụa lá chuối': 12000,
    egg: 8000,
    veggies: 10000,
    soup: 12000,
    pork_roll: 12000,
  };
  for (const t of custom.toppings || []) {
    extra += toppingPrices[t] || 0;
  }
  return extra;
}

export function buildTimelineForStatus(
  status: OrderStatus,
  existing?: OrderTimelineStep[]
): OrderTimelineStep[] {
  const orderedStages: { status: OrderStatus; label: string; description: string }[] = [
    {
      status: 'Chờ xác nhận',
      label: 'Đơn hàng đã tiếp nhận',
      description: 'Hệ thống đã ghi nhận yêu cầu đặt bữa trưa của bạn.',
    },
    {
      status: 'Đã xác nhận',
      label: 'Bếp đã xác nhận suất',
      description: 'Nguyên liệu tươi đã được phân bổ cho phần cơm của bạn.',
    },
    {
      status: 'Đang chuẩn bị',
      label: 'Đang chuẩn bị món',
      description: 'Đầu bếp đang chế biến nóng hổi theo đúng ghi chú của bạn.',
    },
    {
      status: 'Đang đóng gói',
      label: 'Đang đóng gói',
      description: 'Hộp cơm giữ nhiệt đang được niêm phong sạch sẽ trước khi xuất bếp.',
    },
    {
      status: 'Đang giao',
      label: 'Đang giao hàng',
      description: 'Tài xế Tới Chưa đang trên đường mang cơm đến bàn làm việc của bạn.',
    },
    {
      status: 'Đã giao',
      label: 'Đã giao thành công',
      description: 'Chúc bạn ngon miệng! Đừng quên đánh giá món ăn sau bữa trưa nhé.',
    },
  ];

  const statusOrder: OrderStatus[] = [
    'Chờ xác nhận',
    'Đã xác nhận',
    'Đang chuẩn bị',
    'Đang đóng gói',
    'Đang giao',
    'Đã giao',
  ];

  const currentIdx = statusOrder.indexOf(status);
  const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  return orderedStages.map((stage, idx) => {
    const prev = existing?.find((s) => s.status === stage.status);
    const completed = currentIdx >= 0 && idx <= currentIdx;
    return {
      status: stage.status,
      label: stage.label,
      description: stage.description,
      completed,
      timestamp: completed ? prev?.timestamp || nowStr : 'Dự kiến',
    };
  });
}

export interface StoredCustomer extends Omit<Customer, 'password'> {
  passwordHash: string;
}

export interface DatabaseState {
  foods: FoodItem[];
  packageCatalog: PackageCatalogItem[];
  customers: StoredCustomer[];
  packages: UserPackage[];
  orders: Order[];
  vouchers: Voucher[];
  reviews: ReviewItem[];
  calendars: Record<string, CalendarEntry[]>;
  pointHistory: Record<string, PointHistoryEntry[]>;
  notifications: AppNotification[];
  groupOrders: Record<string, GroupOrderRoom>;
  supportTickets: SupportTicket[];
  adminPasscodeHash: string | null;
}

function getWorkDays(count = 7): string[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(d.getDate() + i + 3);
    return d.toISOString().slice(0, 10);
  });
}

function createInitialState(): DatabaseState {
  const days = getWorkDays(7);
  const foods: FoodItem[] = [
    {
      id: 10,
      name: 'Cơm gà Teriyaki & Rau củ hấp',
      cat: 'Cơm',
      subCategory: 'Cơm gà',
      price: 62000,
      emoji: '🍗',
      desc: 'Ức và đùi gà lọc xương áp chảo sốt Teriyaki mật ong mè rang, bông cải xanh, đậu Nhật Edamame và cơm gạo dẻo.',
      tag: 'CHEF PICK',
      imageUrl: '/assets/images/com_ga_sot_tieu_1793112548727.jpg',
      isAvailable: true,
      stock: 42,
      ingredients: ['Đùi gà rút xương', 'Sốt Teriyaki ủ tự nhiên', 'Bông cải xanh', 'Đậu Edamame', 'Cà rốt ngâm', 'Gạo ST25'],
      nutrition: { calories: 540, protein: 38, carbs: 58, fat: 14, fiber: 7 },
      dietTags: ['Healthy', 'Nhiều protein'],
      rating: 4.9,
      reviewCount: 2,
      popularity: 99,
    },
    {
      id: 2,
      name: 'Cơm sườn nướng mật ong',
      cat: 'Cơm',
      subCategory: 'Cơm thịt',
      price: 59000,
      emoji: '🍖',
      desc: 'Sườn cốt lết ướp mật ong rừng nướng than hoa xém cạnh thơm phức, mỡ hành lá, cơm tấm dẻo và đồ chua.',
      tag: 'BÁN CHẠY',
      imageUrl: '/assets/images/com_suon_nuong_1793112602742.jpg',
      isAvailable: true,
      stock: 50,
      ingredients: ['Sườn cốt lết heo tươi', 'Mật ong hoa nhãn', 'Hành lá phi', 'Đồ chua củ cải', 'Gạo tấm ST25'],
      nutrition: { calories: 670, protein: 34, carbs: 72, fat: 24, fiber: 4 },
      dietTags: ['Nhiều protein'],
      rating: 4.9,
      reviewCount: 1,
      popularity: 98,
    },
    {
      id: 11,
      name: 'Cơm gạo lứt cá hồi áp chảo',
      cat: 'Cơm',
      subCategory: 'Cơm cá',
      price: 78000,
      emoji: '🐟',
      desc: 'Phi lê cá hồi Na Uy áp chảo da giòn, măng tây nướng, cải bó xôi, bơ sáp và sốt tương chanh dây thanh nhẹ.',
      tag: 'HEALTHY',
      imageUrl: '/assets/images/ca_kho_to_1793112646720.jpg',
      isAvailable: true,
      stock: 28,
      ingredients: ['Cá hồi phi lê tươi', 'Gạo lứt huyết rồng', 'Măng tây xanh', 'Cải bó xôi', 'Bơ sáp', 'Sốt chanh dây'],
      nutrition: { calories: 470, protein: 36, carbs: 42, fat: 16, fiber: 9 },
      dietTags: ['Healthy', 'Ít calo', 'Nhiều protein'],
      rating: 5.0,
      reviewCount: 1,
      popularity: 94,
    },
    {
      id: 1,
      name: 'Cơm gà sốt tiêu đen',
      cat: 'Cơm',
      subCategory: 'Cơm gà',
      price: 55000,
      emoji: '🍗',
      desc: 'Gà đùi áp chảo sốt tiêu đen Phú Quốc thơm nồng đậm đà, ăn kèm cơm trắng nóng hổi và dưa leo giòn mát.',
      tag: 'ĐƯỢC YÊU THÍCH',
      imageUrl: '/assets/images/com_ga_sot_tieu_1793112548727.jpg',
      isAvailable: true,
      stock: 48,
      ingredients: ['Đùi gà góc tư', 'Tiêu đen Phú Quốc', 'Tỏi Lý Sơn', 'Dưa leo', 'Gạo thơm Jasmine'],
      nutrition: { calories: 590, protein: 35, carbs: 66, fat: 18, fiber: 4 },
      dietTags: ['Nhiều protein'],
      rating: 4.8,
      reviewCount: 1,
      popularity: 96,
    },
    {
      id: 6,
      name: 'Cơm bò xào lúc lắc khoai tây',
      cat: 'Cơm',
      subCategory: 'Cơm bò',
      price: 65000,
      emoji: '🥩',
      desc: 'Thịt thăn bò cắt vuông xào lửa lớn bơ tỏi, ớt chuông Đà Lạt, hành tây giòn ngọt và cơm chiên tỏi.',
      tag: 'ĐỦ NĂNG LƯỢNG',
      imageUrl: '/assets/images/bo_luc_lac_1793112709293.jpg',
      isAvailable: true,
      stock: 35,
      ingredients: ['Thăn bò Úc', 'Ớt chuông 3 màu', 'Khoai tây chiên', 'Bơ lạt', 'Tỏi phi'],
      nutrition: { calories: 685, protein: 40, carbs: 64, fat: 25, fiber: 5 },
      dietTags: ['Nhiều protein'],
      rating: 4.8,
      reviewCount: 0,
      popularity: 93,
    },
    {
      id: 3,
      name: 'Cơm cá kho tộ đậm đà',
      cat: 'Cơm',
      subCategory: 'Cơm cá',
      price: 52000,
      emoji: '🐟',
      desc: 'Cá lóc đồng kho trong tộ đất chuẩn vị Nam Bộ, nước sốt kẹo sánh tiêu ớt cay the, cơm trắng và rau luộc.',
      tag: 'CHUẨN VỊ NHÀ',
      imageUrl: '/assets/images/ca_kho_to_1793112646720.jpg',
      isAvailable: true,
      stock: 36,
      ingredients: ['Cá lóc đồng tươi', 'Nước mắm nhĩ', 'Tiêu sọ', 'Rau củ luộc', 'Cơm trắng'],
      nutrition: { calories: 510, protein: 31, carbs: 62, fat: 12, fiber: 6 },
      dietTags: ['Ít calo'],
      rating: 4.8,
      reviewCount: 0,
      popularity: 88,
    },
    {
      id: 4,
      name: 'Cơm gà xé lá chanh',
      cat: 'Cơm',
      subCategory: 'Cơm gà',
      price: 50000,
      emoji: '🍱',
      desc: 'Gà ta xé phay trộn lá chanh thơm lừng, hành tây ngâm chua ngọt, rau răm và cơm nghệ vàng ươm.',
      tag: 'NHẸ NHÀNG',
      imageUrl: '/assets/images/com_ga_xe_1793112670730.jpg',
      isAvailable: true,
      stock: 40,
      ingredients: ['Thịt gà ta luộc', 'Lá chanh non', 'Rau răm', 'Hành tây tím', 'Cơm nấu nghệ'],
      nutrition: { calories: 485, protein: 32, carbs: 58, fat: 11, fiber: 5 },
      dietTags: ['Ít calo', 'Healthy'],
      rating: 4.7,
      reviewCount: 0,
      popularity: 85,
    },
    {
      id: 5,
      name: 'Cơm đậu hũ kho nấm đông cô',
      cat: 'Món chay',
      subCategory: 'Món chay',
      price: 45000,
      emoji: '🥦',
      desc: 'Đậu hũ non chiên vàng kho nấm đông cô Nhật đậm vị tương truyền thống, ăn cùng cơm trắng và rau xanh.',
      tag: 'MÓN CHAY',
      imageUrl: '/assets/images/dau_hu_kho_nam_1793112686996.jpg',
      isAvailable: true,
      stock: 38,
      ingredients: ['Đậu hũ non', 'Nấm đông cô', 'Nước tương lên men', 'Cải thìa luộc', 'Cơm trắng'],
      nutrition: { calories: 420, protein: 19, carbs: 60, fat: 10, fiber: 8 },
      dietTags: ['Healthy', 'Ít calo', 'Món chay'],
      rating: 4.8,
      reviewCount: 0,
      popularity: 86,
    },
    {
      id: 7,
      name: 'Bún bò Huế giò chả',
      cat: 'Món nước',
      subCategory: 'Món nước',
      price: 60000,
      emoji: '🍜',
      desc: 'Nước dùng ninh xương đậm đà hương sả ruốc Huế, thịt nạm bò mềm, chả lụa và rau ghém tươi sạch.',
      tag: 'MÓN NƯỚC',
      imageUrl: '/assets/images/bun_bo_hue_1793112741274.jpg',
      isAvailable: true,
      stock: 30,
      ingredients: ['Xương ống bò ninh 8h', 'Thịt nạm bò', 'Chả lụa Huế', 'Sả tươi & mắm ruốc', 'Rau ghém'],
      nutrition: { calories: 560, protein: 30, carbs: 64, fat: 17, fiber: 5 },
      dietTags: [],
      rating: 4.8,
      reviewCount: 0,
      popularity: 91,
    },
    {
      id: 8,
      name: 'Mì xào giòn hải sản',
      cat: 'Món khô',
      subCategory: 'Món khô',
      price: 58000,
      emoji: '🍝',
      desc: 'Vắt mì chiên phồng giòn tan sốt tôm sú, mực tươi khía hoa, cải thìa, cà rốt và nấm đông cô.',
      tag: 'ĐƯỢC YÊU THÍCH',
      imageUrl: '/assets/images/mi_xao_gion_1793112771893.jpg',
      isAvailable: true,
      stock: 32,
      ingredients: ['Mì trứng sợi mảnh', 'Tôm sú tươi', 'Mực ống', 'Cải thìa', 'Nấm đông cô'],
      nutrition: { calories: 610, protein: 28, carbs: 69, fat: 22, fiber: 5 },
      dietTags: [],
      rating: 4.7,
      reviewCount: 0,
      popularity: 84,
    },
    {
      id: 9,
      name: 'Canh rong biển thịt bằm',
      cat: 'Món thêm',
      subCategory: 'Món thêm',
      price: 15000,
      emoji: '🥣',
      desc: 'Bát canh nóng hổi với rong biển thanh mát, thịt bằm ngọt nước, đậu hũ non và mè rang thơm lừng.',
      tag: 'MÓN THÊM',
      imageUrl: '/assets/images/canh_rong_bien_1793112796182.jpg',
      isAvailable: true,
      stock: 80,
      ingredients: ['Rong biển Hàn Quốc', 'Thịt heo bằm', 'Đậu hũ non', 'Mè rang'],
      nutrition: { calories: 145, protein: 11, carbs: 8, fat: 6, fiber: 3 },
      dietTags: ['Healthy', 'Ít calo'],
      rating: 4.9,
      reviewCount: 0,
      popularity: 90,
    },
  ];

  const customers: StoredCustomer[] = [
    {
      id: 'CUST-001',
      memberCode: 'TT-VIP-886',
      name: 'Nguyễn Văn An',
      email: 'lyhoangphuc3006@gmail.com',
      phone: '0903123456',
      passwordHash: hashPassword('password123'),
      address: 'Tầng 12, Tòa nhà Bitexco, Số 2 Hải Triều, P. Bến Nghé, Quận 1',
      role: 'customer',
      createdAt: '2026-10-15',
      birthday: '1995-11-28',
      favoriteFoodIds: [10, 2, 11],
      savedAddresses: [
        {
          id: 'addr-1',
          label: 'Văn phòng Bitexco',
          recipientName: 'Nguyễn Văn An',
          phone: '0903123456',
          address: 'Tầng 12, Tòa nhà Bitexco, Số 2 Hải Triều, P. Bến Nghé, Quận 1',
          isDefault: true,
        },
        {
          id: 'addr-2',
          label: 'Nhà riêng Bình Thạnh',
          recipientName: 'Nguyễn Văn An',
          phone: '0903123456',
          address: 'The Manor 2, 91 Nguyễn Hữu Cảnh, P.22, Quận Bình Thạnh',
        },
      ],
      notificationSettings: { orderUpdates: true, lunchReminders: true, promotions: true },
      points: 1620,
      lifetimeSpend: 4850000,
      tier: 'Gold',
    },
    {
      id: 'CUST-002',
      memberCode: 'TT-MEM-204',
      name: 'Trần Thị Mai',
      email: 'tranmai@example.com',
      phone: '0988776655',
      passwordHash: hashPassword('password123'),
      address: 'Tầng 8, E-Town 2, 364 Cộng Hòa, Phường 13, Quận Tân Bình',
      role: 'customer',
      createdAt: '2026-10-18',
      favoriteFoodIds: [11, 5],
      savedAddresses: [
        {
          id: 'addr-3',
          label: 'Công ty E-Town 2',
          recipientName: 'Trần Thị Mai',
          phone: '0988776655',
          address: 'Tầng 8, E-Town 2, 364 Cộng Hòa, Phường 13, Quận Tân Bình',
          isDefault: true,
        },
      ],
      notificationSettings: { orderUpdates: true, lunchReminders: true, promotions: false },
      points: 640,
      lifetimeSpend: 1920000,
      tier: 'Silver',
    },
    {
      id: 'CUST-003',
      memberCode: 'TT-MEM-412',
      name: 'Lê Hoàng Nam',
      email: 'namle@example.com',
      phone: '0912345678',
      passwordHash: hashPassword('password123'),
      address: 'Tòa Opal Tower, Saigon Pearl, 92 Nguyễn Hữu Cảnh, Quận Bình Thạnh',
      role: 'customer',
      createdAt: '2026-10-20',
      favoriteFoodIds: [1, 6],
      savedAddresses: [],
      notificationSettings: { orderUpdates: true, lunchReminders: true, promotions: true },
      points: 290,
      lifetimeSpend: 890000,
      tier: 'Member',
    },
    {
      id: 'CUST-ADMIN',
      memberCode: 'TT-ADMIN-01',
      name: 'Quản Trị Viên Tới Chưa',
      email: 'admin@toitrua.vn',
      phone: '0900123456',
      passwordHash: hashPassword('admin123'),
      address: 'Bếp Trung Tâm Tới Chưa, Quận 1, TP. Hồ Chí Minh',
      role: 'admin',
      createdAt: '2026-10-01',
      favoriteFoodIds: [],
      savedAddresses: [],
      notificationSettings: { orderUpdates: true, lunchReminders: true, promotions: true },
      points: 0,
      lifetimeSpend: 0,
      tier: 'Platinum',
    },
  ];

  const packageCatalog: PackageCatalogItem[] = [
    {
      id: 'p5',
      count: 5,
      price: 275000,
      originalPrice: 300000,
      title: 'Gói 5 suất ăn',
      tag: 'LINH HOẠT',
      desc: 'Phù hợp lịch ăn trưa linh hoạt trong tuần. Tiết kiệm công đặt hàng mỗi ngày.',
      image: '/assets/images/com_ga_xe_1793112670730.jpg',
      isActive: true,
      popular: false,
      features: [
        'Giảm ngay 20% mỗi phần cơm',
        'Thời hạn sử dụng lên đến 30 ngày',
        'Hoàn tiền tự động khi hủy trước 07:00 sáng',
        'Phù hợp trải nghiệm lịch ăn tuần',
      ],
    },
    {
      id: 'p10',
      count: 10,
      price: 530000,
      originalPrice: 600000,
      title: 'Gói 10 suất ăn',
      tag: 'PHỔ BIẾN NHẤT',
      desc: 'Lựa chọn hàng đầu của giới văn phòng. Tối ưu chi phí với đặc quyền giao nóng ưu tiên.',
      image: '/assets/images/com_suon_nuong_1793112602742.jpg',
      isActive: true,
      popular: true,
      features: [
        'Giảm sâu 20% toàn bộ thực đơn',
        'Thời hạn sử dụng lên đến 45 ngày',
        'Ưu tiên xếp món vào ca giao sớm',
        'Tặng kèm 01 phần canh thanh nhiệt',
        'Hỗ trợ đổi món linh hoạt theo ngày',
      ],
    },
    {
      id: 'p20',
      count: 20,
      price: 1040000,
      originalPrice: 1200000,
      title: 'Gói 20 suất ăn',
      tag: 'TIẾT KIỆM TỐI ĐA',
      desc: 'Chủ động trọn vẹn bữa trưa cả tháng, tối ưu chi phí và tích điểm hạng Gold nhanh hơn.',
      image: '/assets/images/bo_luc_lac_1793112709293.jpg',
      isActive: true,
      popular: false,
      features: [
        'Đơn giá bình quân tốt nhất (~52.000 ₫/suất)',
        'Thời hạn sử dụng lên đến 60 ngày',
        'Đặc quyền ưu tiên chế biến và giao hàng số 1',
        'Miễn phí đổi món hoặc dời ngày linh hoạt',
        'Hỗ trợ xuất hóa đơn VAT theo yêu cầu',
      ],
    },
  ];

  const packages: UserPackage[] = [
    {
      id: 'GOI-VIP-886',
      customerId: 'CUST-001',
      memberCode: 'TT-VIP-886',
      title: 'Gói 20 suất ăn',
      count: 20,
      used: 7,
      price: 1040000,
      balance: 676000,
      tag: 'DÀI HẠN',
      datePurchased: '18/10/2026',
    },
    {
      id: 'GOI-MEM-204',
      customerId: 'CUST-002',
      memberCode: 'TT-MEM-204',
      title: 'Gói 10 suất ăn',
      count: 10,
      used: 4,
      price: 530000,
      balance: 318000,
      tag: 'TIẾT KIỆM',
      datePurchased: '21/10/2026',
    },
    {
      id: 'GOI-MEM-412',
      customerId: 'CUST-003',
      memberCode: 'TT-MEM-412',
      title: 'Gói 5 suất ăn',
      count: 5,
      used: 2,
      price: 275000,
      balance: 165000,
      tag: 'LINH HOẠT',
      datePurchased: '24/10/2026',
    },
  ];

  const orders: Order[] = [
    {
      id: 'TT-9821',
      name: 'Nguyễn Văn An',
      phone: '0903123456',
      address: 'Tầng 12, Tòa nhà Bitexco, 2 Hải Triều, P. Bến Nghé, Quận 1',
      day: days[0],
      time: '10:30 – 11:00',
      note: 'Giao lễ tân tòa nhà, gọi trước 5 phút',
      payment: 'Sử dụng gói suất ăn',
      customerId: 'CUST-001',
      memberCode: 'TT-VIP-886',
      packageId: 'GOI-VIP-886',
      packageCharge: 107200,
      packageQty: 2,
      refundProcessed: false,
      items: [
        { ...foods[1], qty: 2 },
        { ...foods[10], qty: 2 },
      ],
      subtotal: 148000,
      discount: 29600,
      foodTotal: 118400,
      shipping: 0,
      total: 118400,
      status: 'Đang giao',
      payStatus: 'Đã thanh toán (Thẻ thành viên)',
      created: '2026-11-24T08:15:00.000Z',
      kitchenNote: 'Cơm sườn xém cạnh thơm vàng, canh nóng',
      timeline: buildTimelineForStatus('Đang giao'),
      pointsEarned: 18,
    },
    {
      id: 'TT-9822',
      name: 'Trần Thị Mai',
      phone: '0988776655',
      address: 'Tầng 8, E-Town 2, 364 Cộng Hòa, Phường 13, Quận Tân Bình',
      day: days[0],
      time: '11:00 – 11:30',
      note: 'Ít tiêu cho món bò lúc lắc',
      payment: 'Chuyển khoản VietQR',
      customerId: 'CUST-002',
      memberCode: 'TT-MEM-204',
      packageId: null,
      packageCharge: 0,
      packageQty: 0,
      refundProcessed: false,
      items: [
        { ...foods[4], qty: 1 },
        { ...foods[9], qty: 1 },
      ],
      subtotal: 123000,
      discount: 0,
      foodTotal: 123000,
      shipping: 0,
      total: 123000,
      status: 'Đang chuẩn bị',
      payStatus: 'Đã thanh toán VietQR',
      created: '2026-11-24T08:32:00.000Z',
      kitchenNote: 'Thịt bò xào mềm, sốt tiêu riêng',
      timeline: buildTimelineForStatus('Đang chuẩn bị'),
      pointsEarned: 15,
    },
    {
      id: 'TT-9819',
      name: 'Nguyễn Văn An',
      phone: '0903123456',
      address: 'Tầng 12, Tòa nhà Bitexco, 2 Hải Triều, P. Bến Nghé, Quận 1',
      day: days[1],
      time: '10:30 – 11:00',
      note: 'Không hành cho phần gà Teriyaki',
      payment: 'Sử dụng gói suất ăn',
      customerId: 'CUST-001',
      memberCode: 'TT-VIP-886',
      packageId: 'GOI-VIP-886',
      packageCharge: 112000,
      packageQty: 2,
      refundProcessed: false,
      items: [
        { ...foods[0], qty: 1 },
        { ...foods[2], qty: 1 },
      ],
      subtotal: 140000,
      discount: 28000,
      foodTotal: 112000,
      shipping: 0,
      total: 112000,
      status: 'Đã giao',
      payStatus: 'Đã thanh toán (Thẻ thành viên)',
      created: '2026-11-21T07:50:00.000Z',
      timeline: buildTimelineForStatus('Đã giao'),
      pointsEarned: 17,
    },
  ];

  const reviews: ReviewItem[] = [
    {
      id: 'rev-1',
      foodId: 10,
      foodName: 'Cơm gà Teriyaki & Rau củ hấp',
      customerId: 'CUST-001',
      customerName: 'Nguyễn Văn An',
      rating: 5,
      comment: 'Gà mềm mọng, sốt Teriyaki vừa vị không bị ngọt gắt. Giao lúc 10h40 vẫn còn nóng hổi.',
      orderId: 'TT-9819',
      createdAt: '21/11/2026',
      verifiedPurchase: true,
    },
    {
      id: 'rev-2',
      foodId: 11,
      foodName: 'Cơm gạo lứt cá hồi áp chảo',
      customerId: 'CUST-002',
      customerName: 'Trần Thị Mai',
      rating: 5,
      comment: 'Cá hồi áp chảo da giòn, măng tây tươi và gạo lứt dẻo rất dễ ăn. Rất hợp dân văn phòng giữ dáng.',
      orderId: 'TT-9822',
      createdAt: '22/11/2026',
      verifiedPurchase: true,
    },
    {
      id: 'rev-3',
      foodId: 2,
      foodName: 'Cơm sườn nướng mật ong',
      customerId: 'CUST-003',
      customerName: 'Lê Hoàng Nam',
      rating: 5,
      comment: 'Miếng sườn dày nhưng nướng rất mềm, đóng hộp Kraft sạch sẽ, giao đúng giờ trước giờ nghỉ trưa.',
      orderId: 'TT-9823',
      createdAt: '23/11/2026',
      verifiedPurchase: true,
    },
  ];

  const vouchers: Voucher[] = [
    {
      id: 'v1',
      code: 'TRUANGON',
      title: 'Trưa ngon – Giá hời',
      description: 'Giảm 20% cho đơn hàng đầu tiên, tối đa 30.000₫.',
      badge: 'ĐƠN ĐẦU TIÊN -20%',
      discountType: 'first_order',
      percent: 20,
      maxDiscount: 30000,
    },
    {
      id: 'v2',
      code: 'HOIANTRUA',
      title: 'Rủ hội ăn trưa – Deal thêm vui',
      description: 'Đặt từ 4 phần cơm trở lên giảm 5% tổng đơn hàng.',
      badge: 'ĐẶT TỪ 4 PHẦN -5%',
      discountType: 'group_order',
      percent: 5,
      minQuantity: 4,
    },
    {
      id: 'v3',
      code: 'THUTUVUIVE',
      title: 'Thứ Tư vui vẻ',
      description: 'Mỗi thứ Tư, chọn các món đặc biệt được giảm ngay 20%.',
      badge: 'THỨ TƯ DEAL -20%',
      discountType: 'wednesday',
      percent: 20,
    },
  ];

  const calendars: Record<string, CalendarEntry[]> = {
    'CUST-001': [
      { id: 'cal-1', day: days[0], foodId: 10, qty: 1, timeSlot: '10:30 – 11:00', status: 'ordered', orderId: 'TT-9821' },
      { id: 'cal-2', day: days[1], foodId: 2, qty: 1, timeSlot: '10:30 – 11:00', status: 'planned' },
      { id: 'cal-3', day: days[2], foodId: 11, qty: 1, timeSlot: '10:30 – 11:00', status: 'planned' },
      { id: 'cal-4', day: days[3], foodId: 6, qty: 1, timeSlot: '11:00 – 11:30', status: 'planned' },
      { id: 'cal-5', day: days[4], foodId: 5, qty: 1, timeSlot: '10:30 – 11:00', status: 'planned' },
    ],
  };

  const pointHistory: Record<string, PointHistoryEntry[]> = {
    'CUST-001': [
      { id: 'ph-1', date: '21/11/2026', points: 17, type: 'earn', description: 'Tích điểm đơn #TT-9819 (Hạng Gold 1.5x)', orderId: 'TT-9819' },
      { id: 'ph-2', date: '18/10/2026', points: 150, type: 'bonus', description: 'Thưởng kích hoạt Gói 20 suất ăn' },
    ],
  };

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      customerId: 'CUST-001',
      category: 'order_status',
      title: 'Đơn hàng #TT-9821 đang giao',
      message: 'Tài xế đang trên đường giao đến Bitexco trong khung giờ 10:30 – 11:00.',
      createdAt: '08:45 hôm nay',
      read: false,
      targetPage: 'orders',
    },
    {
      id: 'notif-2',
      customerId: 'CUST-001',
      category: 'lunch_reminder',
      title: 'Nhắc lịch ăn tuần của bạn',
      message: 'Bạn đã lên kế hoạch 4 bữa trưa sắp tới. Hãy kiểm tra và xác nhận trước 07:00 sáng nhé.',
      createdAt: '08:00 hôm nay',
      read: false,
      targetPage: 'calendar',
    },
    {
      id: 'notif-3',
      customerId: null,
      category: 'promotion',
      title: 'Ưu đãi Thứ Tư vui vẻ giảm 20%',
      message: 'Áp dụng mã THUTUVUIVE cho Cơm gà sốt tiêu, Cơm sườn nướng mật ong và Cơm gà Teriyaki.',
      createdAt: 'Hôm qua',
      read: true,
      targetPage: 'menu',
    },
  ];

  const groupOrders: Record<string, GroupOrderRoom> = {
    'TRUA-TEAM': {
      code: 'TRUA-TEAM',
      title: 'Bữa trưa Team Product — Tầng 12 Bitexco',
      hostCustomerId: 'CUST-001',
      hostParticipantId: 'CUST-001',
      hostName: 'Nguyễn Văn An',
      deliveryDay: days[1],
      deliveryTime: '10:30 – 11:00',
      deliveryAddress: 'Tầng 12, Tòa nhà Bitexco, Số 2 Hải Triều, Quận 1',
      status: 'open',
      createdAt: new Date().toISOString(),
      participants: [
        { id: 'CUST-001', name: 'Nguyễn Văn An', isHost: true, joinedAt: '08:30' },
        { id: 'CUST-002', name: 'Trần Thị Mai', isHost: false, joinedAt: '08:42' },
      ],
      items: [
        {
          id: 'gi-1',
          participantId: 'CUST-001',
          participantName: 'Nguyễn Văn An',
          foodId: 10,
          foodName: 'Cơm gà Teriyaki & Rau củ hấp',
          unitPrice: 62000,
          qty: 1,
          note: 'Ít cơm',
        },
        {
          id: 'gi-2',
          participantId: 'CUST-002',
          participantName: 'Trần Thị Mai',
          foodId: 11,
          foodName: 'Cơm gạo lứt cá hồi áp chảo',
          unitPrice: 78000,
          qty: 1,
        },
      ],
    },
  };

  return {
    foods,
    packageCatalog,
    customers,
    packages,
    orders,
    vouchers,
    reviews,
    calendars,
    pointHistory,
    notifications,
    groupOrders,
    supportTickets: [],
    adminPasscodeHash: null,
  };
}

class StoreManager {
  public state: DatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.foods) && Array.isArray(parsed.customers)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to clean seed on malformed local file
    }
    const seeded = createInitialState();
    this.saveState(seeded);
    return seeded;
  }

  public save() {
    this.saveState(this.state);
  }

  private saveState(state: DatabaseState) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  public resetSeedDemoData() {
    const fresh = createInitialState();
    this.state.orders = fresh.orders;
    this.state.packages = fresh.packages;
    this.state.foods = fresh.foods;
    this.state.reviews = fresh.reviews;
    this.state.calendars = fresh.calendars;
    this.state.groupOrders = fresh.groupOrders;
    this.save();
  }
}

export const db = new StoreManager();

export function sanitizeCustomer(c: StoredCustomer): Omit<Customer, 'password'> {
  const { passwordHash: _ignored, ...rest } = c;
  return rest;
}
