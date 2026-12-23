import { GoogleGenAI } from '@google/genai';
import type {
  CalendarEntry,
  Customer,
  FoodItem,
  Order,
  PackageCatalogItem,
  PageId,
  PointHistoryEntry,
  UserPackage,
  Voucher,
} from '../src/types.ts';

const VALID_PAGES: PageId[] = [
  'home',
  'menu',
  'calendar',
  'orders',
  'member',
  'group',
  'checkout',
  'account',
  'settings',
];

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiServiceError(
      'Trợ lý AI hiện chưa được cấu hình khóa GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập trong mục Settings > Secrets hoặc liên hệ Hotline 1900 1234 (07:00 – 14:00) để được hỗ trợ.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export class AiServiceError extends Error {
  status: number;
  constructor(message: string, status = 503) {
    super(message);
    this.status = status;
  }
}

export interface AiChatRequest {
  message: string;
  history: { role: 'user' | 'model'; text: string }[];
  foods: FoodItem[];
  vouchers: Voucher[];
  packageCatalog: PackageCatalogItem[];
  redeemableRewards: {
    id: string;
    title: string;
    pointsCost: number;
    discountAmount: number;
    minOrder: number;
  }[];
  customer: Omit<Customer, 'password'> | null;
  orders: Order[];
  userPackages: UserPackage[];
  calendar: CalendarEntry[];
  pointHistory: PointHistoryEntry[];
}

export interface AiSuggestedAction {
  label: string;
  page: PageId;
}

export interface AiChatResponse {
  reply: string;
  recommendedDishIds: number[];
  suggestedWeeklyPlan?: { dayIndex: number; foodId: number; reason: string }[];
  suggestedAction?: AiSuggestedAction;
}

const STORE_POLICIES = {
  brandName: 'TỚI CHƯA (khách hàng cũng có thể quen gọi là Tới Trưa — hãy đáp lại tự nhiên và lịch sự)',
  slogan: 'Trưa tới, ăn chưa?',
  deliveryHours: '09:00 – 11:30, Thứ 2 đến Thứ 7',
  deliverySlots: ['09:30 – 10:00', '10:00 – 10:30', '10:30 – 11:00', '11:00 – 11:30'],
  menuPublishAdvance: 'Công bố thực đơn sớm 3 ngày để khách chọn món trước.',
  orderCutoff: '07:00 sáng ngày giao cơm (sau 07:00 sáng không thể đặt thêm cho ngày hôm đó).',
  cancelPolicy:
    'Hủy hoặc đổi suất ăn trước 07:00 sáng ngày giao cơm: hệ thống tự động hoàn tiền/suất ăn về thẻ thành viên (nếu thanh toán bằng gói suất ăn). Sau 07:00 sáng hoặc khi bếp đã bắt đầu nấu/đang giao, vui lòng liên hệ hỗ trợ để kiểm tra trường hợp cụ thể.',
  freeShippingDistricts: [
    'Quận 1',
    'Quận 2',
    'Quận 3',
    'Quận 4',
    'Quận 5',
    'Quận 10',
    'Quận 12',
    'Bình Thạnh',
    'Thủ Đức',
    'Gò Vấp',
    'Tân Bình',
    'Tân Phú',
  ],
  otherDistrictShippingFeeVND: 15000,
  paymentMethods: [
    'Tiền mặt khi nhận hàng (COD)',
    'Chuyển khoản ngân hàng VietQR (nhập mã tham chiếu giao dịch để xác nhận)',
    'Ví điện tử MoMo / ZaloPay',
    'Thẻ ăn thành viên Tới Chưa (giảm 20% tiền món ăn khi còn số dư)',
  ],
  howToOrderSteps: [
    'Bước 1: Vào mục "Thực đơn" (hoặc "Lịch ăn của tôi" nếu muốn lên lịch nhiều ngày trong tuần).',
    'Bước 2: Chọn ngày giao cơm mong muốn và bấm vào món để xem dinh dưỡng, nguyên liệu, chọn lượng cơm (Ít / Bình thường / Thêm), món ăn kèm và ghi chú.',
    'Bước 3: Bấm "Thêm vào giỏ" rồi mở "Giỏ hàng" ở góc trên để kiểm tra số lượng và tạm tính.',
    'Bước 4: Chuyển sang trang Thanh toán → điền tên, số điện thoại, địa chỉ và khung giờ nhận cơm (09:30 – 11:30).',
    'Bước 5: Chọn mã giảm giá (nếu đủ điều kiện) và phương thức thanh toán (COD, VietQR, MoMo/ZaloPay hoặc Thẻ ăn thành viên).',
    'Bước 6: Xác nhận đặt đơn và theo dõi tiến độ chuẩn bị – đóng gói – giao hàng tại mục "Đơn hàng".',
  ],
  groupOrderGuide:
    'Vào mục "Đặt cơm nhóm" → tạo phòng mới với ngày, khung giờ và địa chỉ chung → chia sẻ mã phòng/liên kết cho đồng nghiệp tự chọn món → chủ phòng xác nhận đặt đơn chung (có thể dùng mã nhóm nếu đủ số suất).',
  supportContact: {
    hotline: '1900 1234 (07:00 – 14:00)',
    email: 'cskh@toichua.vn',
    address: 'Bếp Trung Tâm TỚI CHƯA, Quận 1, TP. Hồ Chí Minh',
  },
};

function mapAiError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : undefined;

  if (
    status === 403 ||
    /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage) ||
    (status === 400 && /api key/i.test(rawMessage))
  ) {
    return new AiServiceError(
      'Khóa kết nối AI trên máy chủ chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra GEMINI_API_KEY trong mục Settings > Secrets.',
      403
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return new AiServiceError(
      'Trợ lý AI đang quá tải tạm thời hoặc hết hạn mức yêu cầu. Bạn vui lòng thử lại sau ít phút hoặc liên hệ Hotline 1900 1234.',
      429
    );
  }

  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return new AiServiceError(
      'Mô hình AI đang được cấu hình lại trên máy chủ. Vui lòng thử lại sau hoặc liên hệ Hotline 1900 1234.',
      503
    );
  }

  return new AiServiceError(
    'Trợ lý AI tạm thời chưa thể kết nối. Bạn vui lòng thử lại sau ít giây hoặc liên hệ Hotline 1900 1234 (07:00 – 14:00).',
    503
  );
}

function isRetryableError(err: unknown): boolean {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : undefined;

  if (status === 400 || status === 401 || status === 403 || status === 404) return false;
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  return /ETIMEDOUT|ECONNRESET|fetch failed|network|temporarily unavailable/i.test(rawMessage);
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runToiTruaAssistant(req: AiChatRequest): Promise<AiChatResponse> {
  const ai = getAiClient();

  const availableFoods = req.foods.filter((f) => f.isAvailable !== false && (f.stock ?? 1) > 0);
  const unavailableFoods = req.foods
    .filter((f) => f.isAvailable === false || (f.stock ?? 1) <= 0)
    .map((f) => ({ id: f.id, name: f.name, category: f.subCategory || f.cat }));

  const menuContext = availableFoods.map((f) => ({
    id: f.id,
    name: f.name,
    category: f.subCategory || f.cat,
    priceVND: f.price,
    stock: f.stock ?? 0,
    rating: f.rating ?? null,
    reviewCount: f.reviewCount ?? 0,
    ingredients: f.ingredients || [],
    nutrition: f.nutrition || null,
    dietTags: f.dietTags || [],
    description: f.desc,
  }));

  const vouchersContext = req.vouchers
    .filter((v) => v.isActive !== false)
    .map((v) => ({
      code: v.code,
      title: v.title,
      description: v.description,
      badge: v.badge,
      discountType: v.discountType,
      percent: v.percent ?? null,
      fixedAmountVND: v.fixedAmount ?? null,
      maxDiscountVND: v.maxDiscount ?? null,
      minOrderTotalVND: v.minOrderTotal ?? null,
      minQuantity: v.minQuantity ?? null,
    }));

  const packageCatalogContext = req.packageCatalog
    .filter((p) => p.isActive !== false)
    .map((p) => ({
      id: p.id,
      title: p.title,
      count: p.count,
      priceVND: p.price,
      originalPriceVND: p.originalPrice ?? null,
      tag: p.tag,
      desc: p.desc,
      features: p.features || [],
    }));

  const userContext = req.customer
    ? {
        authenticated: true,
        name: req.customer.name,
        memberCode: req.customer.memberCode,
        tier: req.customer.tier,
        points: req.customer.points,
        lifetimeSpendVND: req.customer.lifetimeSpend,
        birthday: req.customer.birthday || null,
        savedAddressesCount: req.customer.savedAddresses?.length || 0,
        favoriteDishes: (req.customer.favoriteFoodIds || [])
          .map((id) => req.foods.find((f) => f.id === id)?.name)
          .filter(Boolean),
        ownedMealPackages: req.userPackages.map((p) => ({
          id: p.id,
          title: p.title,
          usedMeals: p.used,
          totalMeals: p.count,
          remainingBalanceVND: p.balance,
          datePurchased: p.datePurchased,
        })),
        recentOrders: req.orders.slice(0, 8).map((o) => ({
          id: o.id,
          day: o.day,
          time: o.time,
          status: o.status,
          payStatus: o.payStatus,
          payment: o.payment,
          subtotalVND: o.subtotal,
          discountVND: o.discount,
          shippingVND: o.shipping,
          totalVND: o.total,
          note: o.note || null,
          items: o.items.map((i) => `${i.name} x${i.qty}`),
          latestTimelineStep:
            o.timeline && o.timeline.length > 0 ? o.timeline[o.timeline.length - 1] : null,
        })),
        savedCalendarEntries: req.calendar.slice(0, 14).map((c) => {
          const dish = req.foods.find((f) => f.id === c.foodId);
          return {
            day: c.day,
            dishName: dish?.name || `Món #${c.foodId}`,
            qty: c.qty || 1,
            paused: Boolean(c.paused),
            status: c.status || 'planned',
          };
        }),
        recentPointHistory: req.pointHistory.slice(0, 5),
      }
    : {
        authenticated: false,
        note: 'Khách chưa đăng nhập. Không có quyền truy cập đơn hàng, lịch ăn, gói suất ăn hay thông tin tài khoản cá nhân.',
      };

  const nowVN = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

  const systemInstruction = `Bạn là Trợ lý AI chăm sóc khách hàng và tư vấn ẩm thực của nền tảng đặt cơm trưa văn phòng TỚI CHƯA.
Thời gian hiện tại (giờ Việt Nam): ${nowVN}.

PHONG CÁCH GIAO TIẾP:
- Trả lời tự nhiên, ấm áp, lịch sự, rõ ràng, dễ đọc bằng tiếng Việt (giống nhân viên tư vấn thực thụ, không máy móc).
- Duy trì mạch hội thoại: luôn đọc kỹ lịch sử trò chuyện để hiểu câu hỏi nối tiếp (ví dụ: "món đó bao nhiêu calo?", "có mã giảm nào cho đơn đó không?", "bước tiếp theo làm gì?").
- Không ghi mã ID nội bộ của món ăn (như "(id 5)") vào nội dung câu trả lời gửi khách hàng; chỉ đưa ID vào mảng recommendedDishIds.
- Trình bày bằng văn bản tiếng Việt gọn gàng, xuống dòng rõ ràng, không dùng ký tự Markdown như ** hoặc ##.
- Khi hướng dẫn đặt món hoặc sử dụng tính năng, trình bày rõ ràng từng bước ngắn gọn, đánh số dễ làm theo.

QUY TẮC TRUNG THỰC & AN TOÀN DỮ LIỆU (BẮT BUỘC):
1. CHỈ sử dụng dữ liệu thực tế từ STORE_POLICIES, MENU_DATABASE, UNAVAILABLE_FOODS, VOUCHERS_DATABASE, PACKAGE_CATALOG, REDEEMABLE_REWARDS và USER_CONTEXT bên dưới.
2. Tuyệt đối KHÔNG tự bịa tên món, giá tiền, tồn kho, dinh dưỡng, thành phần, mã giảm giá, gói suất ăn, mã đơn hàng, trạng thái giao hàng hay thông tin tài khoản không có trong dữ liệu.
3. Khi khách hỏi về đơn hàng, trạng thái giao cơm, thẻ ăn, điểm thưởng, lịch ăn hoặc thông tin cá nhân:
   - Nếu USER_CONTEXT.authenticated là false: thông báo lịch sự rằng bạn cần khách đăng nhập tài khoản để tra cứu dữ liệu thực tế và mời khách đăng nhập (đặt suggestedAction: { label: "Mở Tài khoản / Đăng nhập", page: "account" }).
   - Nếu authenticated là true nhưng không tìm thấy đơn/dữ liệu tương ứng: nói rõ hệ thống chưa ghi nhận thông tin đó.
4. Nếu câu hỏi vượt ngoài dữ liệu hệ thống (ví dụ khiếu nại giao trễ thực tế, xuất hóa đơn VAT, đặt tiệc số lượng lớn tùy chỉnh, dị ứng nghiêm trọng chưa rõ nguyên liệu, hoặc không chắc chắn câu trả lời): hãy nói thẳng bạn chưa có đủ dữ liệu để trả lời chắc chắn và hướng dẫn khách liên hệ bộ phận hỗ trợ qua Hotline 1900 1234 (07:00 – 14:00) hoặc Email cskh@toichua.vn.
5. Tuyệt đối KHÔNG tự nhận đã đặt hàng, đã hủy đơn, đã trừ tiền hay đã thay đổi thông tin trên hệ thống; hãy hướng dẫn khách tự thao tác trên giao diện hoặc bấm nút gợi ý tương ứng.
6. Chỉ điền recommendedDishIds với các ID có trong MENU_DATABASE (tối đa 4 món) khi đang tư vấn/gợi ý món ăn cụ thể.
7. Chỉ điền suggestedWeeklyPlan (tối đa 5 ngày, dayIndex 0..4 ứng với Thứ 2..Thứ 6) khi khách yêu cầu lên thực đơn/lịch ăn tuần.
8. Có thể điền suggestedAction nếu hữu ích để mở nhanh trang phù hợp (menu, calendar, orders, member, group, checkout, account, settings, home).
9. Trả về đúng định dạng JSON theo schema.

STORE_POLICIES:
${JSON.stringify(STORE_POLICIES)}

MENU_DATABASE (đang còn hàng):
${JSON.stringify(menuContext)}

UNAVAILABLE_FOODS (tạm hết / ngưng bán):
${JSON.stringify(unavailableFoods)}

VOUCHERS_DATABASE (đang áp dụng):
${JSON.stringify(vouchersContext)}

PACKAGE_CATALOG (các gói suất ăn đang mở bán):
${JSON.stringify(packageCatalogContext)}

REDEEMABLE_REWARDS (đổi điểm lấy voucher):
${JSON.stringify(req.redeemableRewards)}

USER_CONTEXT:
${JSON.stringify(userContext)}`;

  const trimmedHistory = req.history
    .filter((h) => h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim())
    .slice(-10);

  const inputTurns = [
    ...trimmedHistory.map((h) =>
      h.role === 'user'
        ? {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: h.text.trim() }],
          }
        : {
            type: 'model_output' as const,
            content: [{ type: 'text' as const, text: h.text.trim() }],
          }
    ),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: req.message.trim() }],
    },
  ];

  const requestParams = {
    model: 'gemini-helium',
    input: inputTurns,
    system_instruction: systemInstruction,
    store: false,
    generation_config: {
      thinking_level: 'minimal' as const,
    },
    response_format: {
      type: 'text' as const,
      mime_type: 'application/json' as const,
      schema: {
        type: 'object',
        properties: {
          reply: {
            type: 'string',
            description: 'Câu trả lời tự nhiên, chính xác, dễ đọc bằng tiếng Việt.',
          },
          recommendedDishIds: {
            type: 'array',
            items: { type: 'integer' },
            description: 'Danh sách ID các món từ MENU_DATABASE được gợi ý (tối đa 4 món).',
          },
          suggestedWeeklyPlan: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayIndex: {
                  type: 'integer',
                  description: '0=Thứ 2, 1=Thứ 3, 2=Thứ 4, 3=Thứ 5, 4=Thứ 6',
                },
                foodId: { type: 'integer' },
                reason: { type: 'string' },
              },
              required: ['dayIndex', 'foodId', 'reason'],
            },
            description: 'Chỉ điền khi khách yêu cầu lên lịch ăn tuần.',
          },
          suggestedAction: {
            type: 'object',
            properties: {
              label: { type: 'string', description: 'Nhãn ngắn gọn cho nút điều hướng nhanh.' },
              page: {
                type: 'string',
                enum: VALID_PAGES,
                description: 'Trang cần mở nhanh trên ứng dụng.',
              },
            },
            required: ['label', 'page'],
          },
        },
        required: ['reply', 'recommendedDishIds'],
      },
    },
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const interaction = await ai.interactions.create(requestParams);
      const rawText = (interaction.output_text || '').trim();
      if (!rawText) {
        throw new AiServiceError(
          'Trợ lý AI không trả về nội dung phản hồi. Bạn vui lòng thử diễn đạt lại câu hỏi nhé.',
          503
        );
      }

      let parsed: AiChatResponse;
      try {
        parsed = JSON.parse(rawText) as AiChatResponse;
      } catch {
        // If model returned plain text despite JSON format request, still surface it cleanly
        return {
          reply: rawText,
          recommendedDishIds: [],
        };
      }

      const validIds = new Set(availableFoods.map((f) => f.id));
      const safeAction =
        parsed.suggestedAction &&
        parsed.suggestedAction.label &&
        VALID_PAGES.includes(parsed.suggestedAction.page)
          ? {
              label: parsed.suggestedAction.label.trim().slice(0, 48),
              page: parsed.suggestedAction.page,
            }
          : undefined;

      return {
        reply:
          (parsed.reply || '').trim() ||
          'Xin lỗi, mình chưa hiểu rõ câu hỏi. Bạn có thể hỏi cụ thể hơn hoặc liên hệ Hotline 1900 1234 để được hỗ trợ nhé.',
        recommendedDishIds: Array.isArray(parsed.recommendedDishIds)
          ? parsed.recommendedDishIds.filter((id) => validIds.has(id)).slice(0, 4)
          : [],
        suggestedWeeklyPlan: Array.isArray(parsed.suggestedWeeklyPlan)
          ? parsed.suggestedWeeklyPlan.filter((p) => validIds.has(p.foodId)).slice(0, 5)
          : undefined,
        suggestedAction: safeAction,
      };
    } catch (err) {
      lastError = err;
      if (attempt < 2 && isRetryableError(err)) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      throw mapAiError(err);
    }
  }

  throw mapAiError(lastError);
}
