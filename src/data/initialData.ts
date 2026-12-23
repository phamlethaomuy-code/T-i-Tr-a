import {
  FoodItem,
  PackageCatalogItem,
  Voucher,
  CartItem,
  DishCustomizations,
  LoyaltyTier,
  Order,
} from '../types';
import { DISH_IMAGE_MAP } from './assets';

export const TOPPING_OPTIONS: { id: string; label: string; price: number }[] = [
  { id: 'egg', label: 'Thêm trứng ốp la', price: 8000 },
  { id: 'veggies', label: 'Thêm rau củ hấp', price: 10000 },
  { id: 'soup', label: 'Thêm canh rong biển nhỏ', price: 12000 },
  { id: 'pork_roll', label: 'Thêm chả lụa lá chuối', price: 12000 },
];

export const RICE_PORTION_PRICES: Record<'Bình thường' | 'Ít cơm' | 'Thêm cơm', number> = {
  'Bình thường': 0,
  'Ít cơm': 0,
  'Thêm cơm': 5000,
};

export const DEFAULT_CUSTOMIZATIONS: DishCustomizations = {
  ricePortion: 'Bình thường',
  toppings: [],
  spiceLevel: 'Cay vừa',
  noOnion: false,
  noChili: false,
  kitchenNote: '',
};

export function calculateCustomizationExtra(custom?: DishCustomizations): number {
  if (!custom) return 0;
  let extra = RICE_PORTION_PRICES[custom.ricePortion] || 0;
  for (const tLabel of custom.toppings || []) {
    const found = TOPPING_OPTIONS.find((t) => t.label === tLabel || t.id === tLabel);
    if (found) extra += found.price;
  }
  return extra;
}

export function buildCartItemKey(foodId: number, custom?: DishCustomizations, deliveryDay?: string): string {
  const rice = custom?.ricePortion || 'Bình thường';
  const tops = [...(custom?.toppings || [])].sort().join(',');
  const spice = custom?.spiceLevel || 'Cay vừa';
  const flags = `${custom?.noOnion ? 'noOnion' : ''}_${custom?.noChili ? 'noChili' : ''}`;
  const note = (custom?.kitchenNote || '').trim();
  return `${foodId}::${rice}::${tops}::${spice}::${flags}::${note}::${deliveryDay || ''}`;
}

export function formatCustomizationsSummary(custom?: DishCustomizations): string {
  if (!custom) return '';
  const parts: string[] = [];
  if (custom.ricePortion && custom.ricePortion !== 'Bình thường') parts.push(custom.ricePortion);
  if (custom.toppings?.length) parts.push(...custom.toppings);
  if (custom.spiceLevel && custom.spiceLevel !== 'Cay vừa') parts.push(custom.spiceLevel);
  if (custom.noOnion) parts.push('Không hành');
  if (custom.noChili) parts.push('Không ớt');
  if (custom.kitchenNote?.trim()) parts.push(custom.kitchenNote.trim());
  return parts.join(' · ');
}

export const INITIAL_FOODS: FoodItem[] = [
  {
    id: 10,
    name: 'Cơm gà Teriyaki & Rau củ hấp',
    cat: 'Cơm',
    subCategory: 'Cơm gà',
    price: 62000,
    emoji: '🍗',
    desc: 'Ức và đùi gà lọc xương áp chảo sốt Teriyaki mật ong mè rang, bông cải xanh, đậu Nhật Edamame và cơm gạo dẻo.',
    tag: 'CHEF PICK',
    imageUrl: DISH_IMAGE_MAP[10],
    isAvailable: true,
    stock: 42,
    ingredients: ['Đùi gà rút xương', 'Sốt Teriyaki ủ tự nhiên', 'Bông cải xanh', 'Đậu Edamame', 'Cà rốt ngâm', 'Gạo ST25'],
    nutrition: { calories: 540, protein: 38, carbs: 58, fat: 14, fiber: 7 },
    dietTags: ['Healthy', 'Nhiều protein'],
    rating: 4.9,
    reviewCount: 38,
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
    imageUrl: DISH_IMAGE_MAP[2],
    isAvailable: true,
    stock: 50,
    ingredients: ['Sườn cốt lết heo tươi', 'Mật ong hoa nhãn', 'Hành lá phi', 'Đồ chua củ cải', 'Gạo tấm ST25'],
    nutrition: { calories: 670, protein: 34, carbs: 72, fat: 24, fiber: 4 },
    dietTags: ['Nhiều protein'],
    rating: 4.9,
    reviewCount: 64,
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
    imageUrl: DISH_IMAGE_MAP[11],
    isAvailable: true,
    stock: 28,
    ingredients: ['Cá hồi phi lê tươi', 'Gạo lứt huyết rồng', 'Măng tây xanh', 'Cải bó xôi', 'Bơ sáp', 'Sốt chanh dây'],
    nutrition: { calories: 470, protein: 36, carbs: 42, fat: 16, fiber: 9 },
    dietTags: ['Healthy', 'Ít calo', 'Nhiều protein'],
    rating: 4.9,
    reviewCount: 29,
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
    imageUrl: DISH_IMAGE_MAP[1],
    isAvailable: true,
    stock: 48,
    ingredients: ['Đùi gà góc tư', 'Tiêu đen Phú Quốc', 'Tỏi Lý Sơn', 'Dưa leo', 'Gạo thơm Jasmine'],
    nutrition: { calories: 590, protein: 35, carbs: 66, fat: 18, fiber: 4 },
    dietTags: ['Nhiều protein'],
    rating: 4.8,
    reviewCount: 52,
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
    imageUrl: DISH_IMAGE_MAP[6],
    isAvailable: true,
    stock: 35,
    ingredients: ['Thăn bò Úc', 'Ớt chuông 3 màu', 'Khoai tây chiên', 'Bơ lạt', 'Tỏi phi'],
    nutrition: { calories: 685, protein: 40, carbs: 64, fat: 25, fiber: 5 },
    dietTags: ['Nhiều protein'],
    rating: 4.8,
    reviewCount: 41,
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
    imageUrl: DISH_IMAGE_MAP[3],
    isAvailable: true,
    stock: 36,
    ingredients: ['Cá lóc đồng tươi', 'Nước mắm nhĩ', 'Tiêu sọ', 'Rau củ luộc', 'Cơm trắng'],
    nutrition: { calories: 510, protein: 31, carbs: 62, fat: 12, fiber: 6 },
    dietTags: ['Ít calo'],
    rating: 4.8,
    reviewCount: 33,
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
    imageUrl: DISH_IMAGE_MAP[4],
    isAvailable: true,
    stock: 40,
    ingredients: ['Thịt gà ta luộc', 'Lá chanh non', 'Rau răm', 'Hành tây tím', 'Cơm nấu nghệ'],
    nutrition: { calories: 485, protein: 32, carbs: 58, fat: 11, fiber: 5 },
    dietTags: ['Ít calo', 'Healthy'],
    rating: 4.7,
    reviewCount: 27,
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
    imageUrl: DISH_IMAGE_MAP[5],
    isAvailable: true,
    stock: 38,
    ingredients: ['Đậu hũ non', 'Nấm đông cô', 'Nước tương lên men', 'Cải thìa luộc', 'Cơm trắng'],
    nutrition: { calories: 420, protein: 19, carbs: 60, fat: 10, fiber: 8 },
    dietTags: ['Healthy', 'Ít calo', 'Món chay'],
    rating: 4.8,
    reviewCount: 31,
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
    imageUrl: DISH_IMAGE_MAP[7],
    isAvailable: true,
    stock: 30,
    ingredients: ['Xương ống bò ninh 8h', 'Thịt nạm bò', 'Chả lụa Huế', 'Sả tươi & mắm ruốc', 'Rau ghém'],
    nutrition: { calories: 560, protein: 30, carbs: 64, fat: 17, fiber: 5 },
    dietTags: [],
    rating: 4.8,
    reviewCount: 44,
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
    imageUrl: DISH_IMAGE_MAP[8],
    isAvailable: true,
    stock: 32,
    ingredients: ['Mì trứng sợi mảnh', 'Tôm sú tươi', 'Mực ống', 'Cải thìa', 'Nấm đông cô'],
    nutrition: { calories: 610, protein: 28, carbs: 69, fat: 22, fiber: 5 },
    dietTags: [],
    rating: 4.7,
    reviewCount: 25,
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
    imageUrl: DISH_IMAGE_MAP[9],
    isAvailable: true,
    stock: 80,
    ingredients: ['Rong biển Hàn Quốc', 'Thịt heo bằm', 'Đậu hũ non', 'Mè rang'],
    nutrition: { calories: 145, protein: 11, carbs: 8, fat: 6, fiber: 3 },
    dietTags: ['Healthy', 'Ít calo'],
    rating: 4.9,
    reviewCount: 49,
    popularity: 90,
  },
];

export const DEFAULT_PACKAGES: PackageCatalogItem[] = [
  {
    id: 'p5',
    count: 5,
    price: 275000,
    originalPrice: 300000,
    title: 'Gói 5 suất ăn',
    tag: 'LINH HOẠT',
    desc: 'Phù hợp lịch ăn trưa linh hoạt trong tuần. Tiết kiệm công đặt hàng mỗi ngày.',
    image: DISH_IMAGE_MAP[4],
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
    image: DISH_IMAGE_MAP[2],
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
    image: DISH_IMAGE_MAP[6],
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

export const DEFAULT_VOUCHERS: Voucher[] = [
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

export const WEDNESDAY_SPECIAL_DISH_IDS = [1, 2, 5, 10];

export function isWednesday(dateStr: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr + 'T00:00:00');
  return d.getDay() === 3;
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
      return {
        eligible: false,
        discount: 0,
        reason: 'Chỉ áp dụng cho đơn hàng đầu tiên của bạn.',
      };
    }
    const calc = Math.round(rawSubtotal * ((voucher.percent || 20) / 100));
    const capped = voucher.maxDiscount ? Math.min(calc, voucher.maxDiscount) : calc;
    return { eligible: true, discount: capped };
  }

  if (voucher.discountType === 'group_order') {
    if (totalQty < (voucher.minQuantity || 4)) {
      return {
        eligible: false,
        discount: 0,
        reason: `Cần đặt từ ${voucher.minQuantity || 4} phần cơm trở lên (hiện có ${totalQty} phần).`,
      };
    }
    const discount = Math.round(rawSubtotal * ((voucher.percent || 5) / 100));
    return { eligible: true, discount };
  }

  if (voucher.discountType === 'wednesday') {
    if (!isWednesday(useDay)) {
      return {
        eligible: false,
        discount: 0,
        reason: 'Chỉ áp dụng cho đơn nhận cơm vào ngày Thứ Tư.',
      };
    }
    const wedItems = cart.filter((item) => WEDNESDAY_SPECIAL_DISH_IDS.includes(item.id));
    if (wedItems.length === 0) {
      return {
        eligible: false,
        discount: 0,
        reason: 'Giỏ hàng chưa có món ưu đãi Thứ Tư.',
      };
    }
    const wedSubtotal = wedItems.reduce((s, i) => s + (i.unitPrice ?? i.price) * i.qty, 0);
    return { eligible: true, discount: Math.round(wedSubtotal * 0.2) };
  }

  if (voucher.discountType === 'loyalty_reward' || voucher.discountType === 'percent') {
    if (voucher.minOrderTotal && rawSubtotal < voucher.minOrderTotal) {
      return {
        eligible: false,
        discount: 0,
        reason: `Đơn tối thiểu ${formatVND(voucher.minOrderTotal)}.`,
      };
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

export const FREE_SHIPPING_DISTRICTS = [
  'quận 1', 'q1',
  'quận 2', 'q2',
  'quận 3', 'q3',
  'quận 4', 'q4',
  'quận 5', 'q5',
  'quận 10', 'q10',
  'quận 12', 'q12',
  'bình thạnh',
  'gò vấp',
  'thủ đức',
  'tân bình',
  'tân phú',
];

export function getDayOptions(count = 7): { value: string; label: string; shortWeekday: string; isWed: boolean; dateObj: Date }[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(d.getDate() + i + 3);
    const value = d.toISOString().slice(0, 10);
    const isWed = d.getDay() === 3;
    const label = d.toLocaleDateString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    });
    const weekdayNames = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    return { value, label, shortWeekday: weekdayNames[d.getDay()], isWed, dateObj: d };
  });
}

export function getWorkweekOptions(): { value: string; label: string; shortWeekday: string; isWed: boolean; dateObj: Date; closed?: boolean }[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const result: { value: string; label: string; shortWeekday: string; isWed: boolean; dateObj: Date; closed?: boolean }[] = [];
  const weekdayNames = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

  // Show next 14 calendar days, highlighting Mon-Fri workdays
  let offset = 1;
  while (result.length < 5 && offset < 21) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5) {
      const value = d.toISOString().slice(0, 10);
      const isClosed = offset < 3; // Cutoff rule: orders require >= 3 days advance or before 07:00
      result.push({
        value,
        label: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
        shortWeekday: weekdayNames[dow],
        isWed: dow === 3,
        dateObj: d,
        closed: isClosed && offset < 1,
      });
    }
    offset++;
  }
  return result;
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

export function formatVND(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(n)) + ' ₫';
}

export function calculateShipping(address: string): number {
  if (!address.trim()) return 0;
  const lower = address.toLowerCase();
  const isFree = FREE_SHIPPING_DISTRICTS.some((district) => lower.includes(district));
  return isFree ? 0 : 15000;
}

export const LOYALTY_TIERS: {
  tier: LoyaltyTier;
  minPoints: number;
  label: string;
  perks: string[];
  accentColor: string;
}[] = [
  {
    tier: 'Member',
    minPoints: 0,
    label: 'Thành viên Khởi đầu',
    perks: ['Tích 1 điểm cho mỗi 10.000₫ chi tiêu', 'Đặt trước thực đơn công bố sớm 3 ngày', 'Truy cập lịch ăn tuần thông minh'],
    accentColor: '#8A857D',
  },
  {
    tier: 'Silver',
    minPoints: 500,
    label: 'Thành viên Bạc',
    perks: ['Tích điểm nhân 1.2x mỗi đơn hàng', 'Ưu tiên khung giờ giao 10:30 – 11:00', 'Đổi điểm lấy voucher giảm đến 30.000₫'],
    accentColor: '#7E8C94',
  },
  {
    tier: 'Gold',
    minPoints: 1500,
    label: 'Thành viên Vàng',
    perks: ['Tích điểm nhân 1.5x mỗi đơn hàng', 'Miễn phí 01 lần nâng cấp thêm cơm/tháng', 'Quà tặng sinh nhật trị giá 60.000₫'],
    accentColor: '#D6B98C',
  },
  {
    tier: 'Platinum',
    minPoints: 3500,
    label: 'Thành viên Bạch Kim',
    perks: ['Tích điểm nhân 2x mọi giao dịch', 'Miễn phí giao hàng toàn TP.HCM', 'Ưu tiên chế biến đầu ca & hỗ trợ riêng'],
    accentColor: '#183E32',
  },
];

export const REDEEMABLE_REWARDS = [
  { id: 'rw1', title: 'Voucher giảm 15.000₫', pointsCost: 150, discountAmount: 15000, minOrder: 45000 },
  { id: 'rw2', title: 'Voucher giảm 30.000₫', pointsCost: 280, discountAmount: 30000, minOrder: 80000 },
  { id: 'rw3', title: 'Voucher giảm 50.000₫', pointsCost: 450, discountAmount: 50000, minOrder: 120000 },
];

export const DELIVERY_SLOTS = [
  '09:00 – 09:30',
  '09:30 – 10:00',
  '10:00 – 10:30',
  '10:30 – 11:00',
  '11:00 – 11:30',
];

export const I18N = {
  vi: {
    home: 'Trang chủ',
    menu: 'Thực đơn',
    calendar: 'Lịch ăn của tôi',
    orders: 'Đơn hàng',
    member: 'Gói suất ăn',
    group: 'Đặt cơm nhóm',
    account: 'Tài khoản',
    settings: 'Cài đặt',
    checkout: 'Giỏ hàng',
    admin: 'Quản trị',
    brandTag: 'Trưa tới, ăn chưa?',
    heroEyebrow: 'GOOD FOOD, GOOD MOOD',
    heroTitle: 'Trưa nay ăn gì?',
    heroSubTitle: 'Để Tới Chưa lo.',
    heroDesc:
      'Bữa trưa ngon lành, tươi mỗi ngày. Chọn món yêu thích, lên lịch trước và nhận cơm đúng giờ bạn cần.',
    exploreMenu: 'Khám phá thực đơn',
    planLunch: 'Lên lịch ăn',
    popularTitle: 'Lựa chọn hôm nay',
    popularDesc: 'Những phần cơm được bếp tuyển chọn, chế biến tươi mỗi sáng.',
    viewAll: 'Xem toàn bộ thực đơn',
  },
  en: {
    home: 'Home',
    menu: 'Menu',
    calendar: 'My Calendar',
    orders: 'Orders',
    member: 'Meal Packages',
    group: 'Group Order',
    account: 'Account',
    settings: 'Settings',
    checkout: 'Cart',
    admin: 'Admin',
    brandTag: 'Trưa tới, ăn chưa?',
    heroEyebrow: 'GOOD FOOD, GOOD MOOD',
    heroTitle: 'What’s for lunch?',
    heroSubTitle: 'Let Tới Chưa handle it.',
    heroDesc:
      'Wholesome, freshly prepared office lunches every day. Customize your dish, plan your week ahead, and receive it warm right on time.',
    exploreMenu: 'Explore Menu',
    planLunch: 'Plan Weekly Meals',
    popularTitle: "Today's Selection",
    popularDesc: 'Curated signature bowls prepared fresh each morning.',
    viewAll: 'View Full Menu',
  },
};

export const INITIAL_CUSTOMERS = [
  {
    id: 'CUST-001',
    memberCode: 'TT-VIP-886',
    name: 'Nguyễn Văn An',
    email: 'lyhoangphuc3006@gmail.com',
    phone: '0903123456',
    password: 'password123',
    address: 'Tầng 12, Tòa nhà Bitexco, Số 2 Hải Triều, P. Bến Nghé, Quận 1',
    role: 'customer' as const,
    createdAt: '2026-10-15',
    birthday: '1995-11-28',
    favoriteFoodIds: [10, 2, 11],
    points: 1620,
    lifetimeSpend: 4850000,
    tier: 'Gold' as LoyaltyTier,
  },
  {
    id: 'CUST-002',
    memberCode: 'TT-MEM-204',
    name: 'Trần Thị Mai',
    email: 'tranmai@example.com',
    phone: '0988776655',
    password: 'password123',
    address: 'Tầng 8, E-Town 2, 364 Cộng Hòa, Phường 13, Quận Tân Bình',
    role: 'customer' as const,
    createdAt: '2026-10-18',
    favoriteFoodIds: [11, 5],
    points: 640,
    lifetimeSpend: 1920000,
    tier: 'Silver' as LoyaltyTier,
  },
  {
    id: 'CUST-003',
    memberCode: 'TT-MEM-412',
    name: 'Lê Hoàng Nam',
    email: 'namle@example.com',
    phone: '0912345678',
    password: 'password123',
    address: 'Tòa Opal Tower, Saigon Pearl, 92 Nguyễn Hữu Cảnh, Quận Bình Thạnh',
    role: 'customer' as const,
    createdAt: '2026-10-20',
    favoriteFoodIds: [1, 6],
    points: 290,
    lifetimeSpend: 890000,
    tier: 'Member' as LoyaltyTier,
  },
  {
    id: 'CUST-ADMIN',
    memberCode: 'TT-ADMIN-01',
    name: 'Quản Trị Viên Tới Chưa',
    email: 'admin@toitrua.vn',
    phone: '0900123456',
    password: 'admin',
    address: 'Bếp Trung Tâm Tới Chưa, Quận 1, TP. Hồ Chí Minh',
    role: 'admin' as const,
    createdAt: '2026-10-01',
    points: 0,
    lifetimeSpend: 0,
    tier: 'Platinum' as LoyaltyTier,
  },
];

export const INITIAL_DEMO_PACKAGES = [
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

export function generateInitialDemoOrders(): Order[] {
  const days = getDayOptions();
  const targetDay = days[0]?.value || new Date().toISOString().slice(0, 10);
  const nextDay = days[1]?.value || targetDay;

  return [
    {
      id: 'TT-9821',
      name: 'Nguyễn Văn An',
      phone: '0903123456',
      address: 'Tầng 12, Tòa nhà Bitexco, 2 Hải Triều, P. Bến Nghé, Quận 1',
      day: targetDay,
      time: '10:30 – 11:00',
      note: 'Giao lễ tân tòa nhà, gọi trước 5 phút',
      payment: 'Thẻ thành viên Tới Chưa',
      customerId: 'CUST-001',
      memberCode: 'TT-VIP-886',
      packageId: 'GOI-VIP-886',
      packageCharge: 107200,
      packageQty: 2,
      refundProcessed: false,
      items: [
        { ...INITIAL_FOODS[1], qty: 2 },
        { ...INITIAL_FOODS[10], qty: 2 },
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
      pointsEarned: 18,
    },
    {
      id: 'TT-9822',
      name: 'Trần Thị Mai',
      phone: '0988776655',
      address: 'Tầng 8, E-Town 2, 364 Cộng Hòa, Phường 13, Quận Tân Bình',
      day: targetDay,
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
        { ...INITIAL_FOODS[4], qty: 1 },
        { ...INITIAL_FOODS[9], qty: 1 },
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
      pointsEarned: 15,
    },
    {
      id: 'TT-9819',
      name: 'Nguyễn Văn An',
      phone: '0903123456',
      address: 'Tầng 12, Tòa nhà Bitexco, 2 Hải Triều, P. Bến Nghé, Quận 1',
      day: nextDay,
      time: '10:30 – 11:00',
      note: 'Không hành cho phần gà Teriyaki',
      payment: 'Thẻ thành viên Tới Chưa',
      customerId: 'CUST-001',
      memberCode: 'TT-VIP-886',
      packageId: 'GOI-VIP-886',
      packageCharge: 99200,
      packageQty: 2,
      refundProcessed: false,
      items: [
        { ...INITIAL_FOODS[0], qty: 1 },
        { ...INITIAL_FOODS[2], qty: 1 },
      ],
      subtotal: 140000,
      discount: 28000,
      foodTotal: 112000,
      shipping: 0,
      total: 112000,
      status: 'Đã giao',
      payStatus: 'Đã thanh toán (Thẻ thành viên)',
      created: '2026-11-21T07:50:00.000Z',
      pointsEarned: 17,
    },
    {
      id: 'TT-9823',
      name: 'Lê Hoàng Nam',
      phone: '0912345678',
      address: 'Tòa Opal Tower, Saigon Pearl, 92 Nguyễn Hữu Cảnh, Bình Thạnh',
      day: targetDay,
      time: '10:00 – 10:30',
      note: 'Để bàn bảo vệ sảnh A',
      payment: 'Thẻ thành viên Tới Chưa',
      customerId: 'CUST-003',
      memberCode: 'TT-MEM-412',
      packageId: 'GOI-MEM-412',
      packageCharge: 168000,
      packageQty: 4,
      refundProcessed: false,
      items: [
        { ...INITIAL_FOODS[3], qty: 3 },
        { ...INITIAL_FOODS[7], qty: 1 },
      ],
      subtotal: 210000,
      discount: 42000,
      foodTotal: 168000,
      shipping: 0,
      total: 168000,
      status: 'Đã xác nhận',
      payStatus: 'Đã thanh toán (Thẻ thành viên)',
      created: '2026-11-24T07:45:00.000Z',
      kitchenNote: 'Phần chay đóng hộp riêng',
      pointsEarned: 17,
    },
  ];
}
