import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Plus,
  Minus,
  Star,
  Calendar,
  Clock,
  Heart,
  Check,
  ShoppingBag,
  Sparkles,
  MessageSquare,
  Flame,
  Utensils,
} from 'lucide-react';
import type { DishCustomizations, FoodItem, ReviewItem, RicePortion, SpiceLevel } from '../types';
import {
  calculateCustomizationExtra,
  DEFAULT_CUSTOMIZATIONS,
  DELIVERY_SLOTS,
  formatVND,
  getDayOptions,
  RICE_PORTION_PRICES,
  TOPPING_OPTIONS,
} from '../data/initialData';
import { resolveDishImage } from '../data/assets';

interface ProductDetailModalProps {
  food: FoodItem | null;
  reviews: ReviewItem[];
  isFavorite?: boolean;
  defaultDay: string;
  onClose: () => void;
  onToggleFavorite?: (foodId: number) => void;
  onAddToCalendarDay?: (day: string, foodId: number) => void;
  onAddCustomizedToCart: (
    food: FoodItem,
    qty: number,
    customizations: DishCustomizations,
    deliveryDay: string,
    deliveryTime: string,
    buyNow?: boolean
  ) => void;
}

interface HotspotNote {
  id: string;
  x: number;
  y: number;
  title: string;
  detail: string;
}

const RICE_LABELS: Record<RicePortion, { short: string; sub: string }> = {
  'Ít cơm': { short: 'Ít cơm', sub: 'Thanh nhẹ' },
  'Bình thường': { short: 'Vừa đủ', sub: 'Tiêu chuẩn' },
  'Thêm cơm': { short: 'Thêm cơm', sub: '+5.000 ₫' },
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  food,
  reviews,
  isFavorite = false,
  defaultDay,
  onClose,
  onToggleFavorite,
  onAddToCalendarDay,
  onAddCustomizedToCart,
}) => {
  const dayOptions = getDayOptions(7);
  const [qty, setQty] = useState(1);
  const [ricePortion, setRicePortion] = useState<RicePortion>('Bình thường');
  const [toppings, setToppings] = useState<string[]>([]);
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('Cay vừa');
  const [noOnion, setNoOnion] = useState(false);
  const [noChili, setNoChili] = useState(false);
  const [kitchenNote, setKitchenNote] = useState('');
  const [deliveryDay, setDeliveryDay] = useState(defaultDay || dayOptions[0].value);
  const [deliveryTime, setDeliveryTime] = useState('10:30 – 11:00');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [activeHotspotId, setActiveHotspotId] = useState<string>('rice');

  useEffect(() => {
    if (food) {
      setQty(1);
      setRicePortion(DEFAULT_CUSTOMIZATIONS.ricePortion);
      setToppings([]);
      setSpiceLevel(DEFAULT_CUSTOMIZATIONS.spiceLevel);
      setNoOnion(false);
      setNoChili(false);
      setKitchenNote('');
      setDeliveryDay(defaultDay || dayOptions[0].value);
      setActivePhotoIndex(0);
      setActiveHotspotId('sauce');
    }
  }, [food?.id, defaultDay]);

  const hotspots: HotspotNote[] = useMemo(() => {
    if (!food) return [];
    const mainProtein = food.ingredients?.[0] || 'Nguyên liệu tuyển chọn';
    const isRice = food.cat === 'Cơm' || !food.cat.includes('Món nước');
    return [
      {
        id: 'sauce',
        x: 48,
        y: 42,
        title: `${mainProtein} · Sốt ủ thủ công 12 giờ`,
        detail:
          'Ướp thấm từng thớ cùng gia vị tự nhiên, nấu chín tới khi có đơn để giữ trọn độ mềm ngọt.',
      },
      {
        id: 'rice',
        x: 28,
        y: 66,
        title: isRice ? 'Gạo ST25 dẻo thơm nấu sáng' : 'Sợi & nước dùng hầm xương 6 giờ',
        detail: isRice
          ? 'Hạt cơm Sóc Trăng dẻo vừa, thơm dịu mùi lá dứa tự nhiên, ủ ấm trong hộp Kraft.'
          : 'Nước dùng thanh ngọt từ rau củ và xương hầm chậm, tách riêng giữ độ giòn nóng.',
      },
      {
        id: 'greens',
        x: 74,
        y: 58,
        title: 'Rau củ hấp giữ trọn vị ngọt',
        detail:
          'Thu hoạch sáng sớm từ nông trại sạch, hấp cách thủy nhanh để giữ màu xanh và vitamin.',
      },
    ];
  }, [food]);

  if (!food) return null;

  const mainImage = resolveDishImage(food.id, food.imageUrl);
  const galleryImages = food.gallery?.length ? food.gallery : [mainImage];
  const activeHotspot = hotspots.find((h) => h.id === activeHotspotId) || hotspots[0];

  const customizations: DishCustomizations = {
    ricePortion,
    toppings,
    spiceLevel,
    noOnion,
    noChili,
    kitchenNote,
  };

  const extraPerUnit = calculateCustomizationExtra(customizations);
  const unitPrice = food.price + extraPerUnit;
  const lineTotal = unitPrice * qty;
  const dishReviews = reviews.filter((r) => r.foodId === food.id);
  const outOfStock = food.isAvailable === false || (typeof food.stock === 'number' && food.stock <= 0);

  const toggleTopping = (label: string) => {
    setToppings((prev) =>
      prev.includes(label) ? prev.filter((t) => t !== label) : [...prev, label]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#241914]/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFDF9] rounded-[24px] border border-[#E3D5C8] max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_32px_80px_rgba(62,12,9,0.34)]"
      >
        {/* Warm Hot-Red Modal Header */}
        <div className="shrink-0 bg-gradient-to-r from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots border-b border-[#F5B041]/30 px-5 sm:px-8 py-4 flex items-center justify-between gap-4 text-[#FFF8EE]">
          <div className="flex items-center gap-2.5 min-w-0 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-[#F5B041] text-[#241914] font-bold uppercase tracking-[0.1em] text-[10px] shrink-0">
              {food.subCategory || food.cat}
            </span>
            <span aria-hidden="true" className="text-[#F5DDD0]">·</span>
            <span className="truncate font-semibold text-[#FFF8EE]">
              Chi tiết món bếp TỚI CHƯA #{food.id}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(food.id)}
                aria-label="Yêu thích món ăn"
                className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                  isFavorite
                    ? 'bg-[#C84B24] border-[#F5B041] text-[#FFF8EE]'
                    : 'bg-[#340907]/90 border-[#F5B041]/40 text-[#FFF8EE] hover:bg-[#C84B24]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết món"
              className="w-9 h-9 rounded-full bg-[#340907]/90 border border-[#F5B041]/40 text-[#FFF8EE] hover:bg-[#C84B24] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Structured Two-Column Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 lg:p-8 bg-[#FDF9F5]">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-6 lg:gap-8 items-start">
            {/* LEFT COLUMN: Dish Image, Hotspot Callout, Nutrition, Ingredients & Reviews */}
            <div className="space-y-5">
              {/* Block 1: Large Clear Photo + Interactive Ingredient Hotspot Pins */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-4 border border-[#E3D5C8] space-y-3 shadow-xs">
                <div className="relative aspect-[4/3] rounded-[16px] overflow-hidden border border-[#E3D5C8] bg-[#FFF6EB]">
                  <img
                    src={galleryImages[activePhotoIndex] || mainImage}
                    alt={food.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#241914]/50 via-transparent to-transparent pointer-events-none" />

                  {hotspots.map((spot, idx) => {
                    const isActive = activeHotspot?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => setActiveHotspotId(spot.id)}
                        onMouseEnter={() => setActiveHotspotId(spot.id)}
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        aria-label={`Xem nguyên liệu: ${spot.title}`}
                        className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10 focus:outline-none"
                      >
                        <span
                          className={`flex items-center justify-center w-8 h-8 rounded-full border-2 border-[#FFF8EE] shadow-lg transition-transform duration-200 ${
                            isActive
                              ? 'bg-[#C84B24] text-[#FFF8EE] scale-110 ring-4 ring-[#F5B041]/55'
                              : 'bg-[#6E1A14] text-[#FFF8EE] hover:bg-[#C84B24] hover:scale-105'
                          }`}
                        >
                          <span className="text-[11px] font-bold tabular-nums">{idx + 1}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Solid High-Contrast Hotspot Note (never washed-out over image) */}
                {activeHotspot && (
                  <div className="rounded-[14px] bg-[#FFF6EB] border border-[#F5B041] p-3.5 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#C84B24] text-[#FFF8EE] flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#6E1A14]">
                        {activeHotspot.title}
                      </div>
                      <p className="text-xs text-[#241914] leading-relaxed mt-0.5">
                        {activeHotspot.detail}
                      </p>
                    </div>
                  </div>
                )}

                {galleryImages.length > 1 && (
                  <div className="flex gap-2">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        className={`w-16 h-12 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                          activePhotoIndex === idx
                            ? 'border-[#C84B24] ring-2 ring-[#F5B041]/45'
                            : 'border-[#E3D5C8] hover:border-[#6E1A14]'
                        }`}
                      >
                        <img src={src} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-[11px] text-[#695951]">
                  Chạm vào các điểm đánh số trên ảnh món để xem chi tiết nguyên liệu chế biến.
                </p>
              </div>

              {/* Block 2: Nutrition & Ingredients */}
              {(food.nutrition || (food.ingredients && food.ingredients.length > 0)) && (
                <div className="bg-[#FFFDF9] rounded-[20px] p-5 border border-[#E3D5C8] space-y-4 shadow-xs">
                  {food.nutrition && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="uppercase tracking-[0.12em] font-bold text-[#6E1A14] flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-[#C84B24]" />
                          <span>Dinh dưỡng / khẩu phần</span>
                        </span>
                        <span className="text-[#695951] font-medium">Ước tính chuẩn bếp</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="bg-[#FFF6EB] rounded-xl py-2.5 px-2 border border-[#E3D5C8]">
                          <div className="font-editorial text-xl font-bold text-[#C84B24] tabular-nums">
                            {food.nutrition.calories}
                          </div>
                          <div className="text-[11px] font-semibold text-[#695951]">Kcal</div>
                        </div>
                        <div className="bg-[#FFF6EB] rounded-xl py-2.5 px-2 border border-[#E3D5C8]">
                          <div className="font-editorial text-xl font-bold text-[#241914] tabular-nums">
                            {food.nutrition.protein}g
                          </div>
                          <div className="text-[11px] font-semibold text-[#695951]">Chất đạm</div>
                        </div>
                        <div className="bg-[#FFF6EB] rounded-xl py-2.5 px-2 border border-[#E3D5C8]">
                          <div className="font-editorial text-xl font-bold text-[#241914] tabular-nums">
                            {food.nutrition.carbs}g
                          </div>
                          <div className="text-[11px] font-semibold text-[#695951]">Tinh bột</div>
                        </div>
                        <div className="bg-[#FFF6EB] rounded-xl py-2.5 px-2 border border-[#E3D5C8]">
                          <div className="font-editorial text-xl font-bold text-[#241914] tabular-nums">
                            {food.nutrition.fat}g
                          </div>
                          <div className="text-[11px] font-semibold text-[#695951]">Chất béo</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {food.ingredients && food.ingredients.length > 0 && (
                    <div className="pt-3 border-t border-[#E8DDD4] space-y-2">
                      <div className="text-xs uppercase tracking-[0.12em] font-bold text-[#6E1A14] flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5 text-[#C84B24]" />
                        <span>Thành phần chính</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {food.ingredients.map((ing) => (
                          <span
                            key={ing}
                            className="px-2.5 py-1 rounded-full bg-[#FDF9F5] border border-[#E3D5C8] text-xs font-medium text-[#241914]"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Block 3: Verified Reviews */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 border border-[#E3D5C8] space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.12em] font-bold text-[#6E1A14]">
                    Đánh giá khách hàng ({dishReviews.length})
                  </span>
                  {food.rating && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF6EB] border border-[#F5B041] text-xs font-bold text-[#241914] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F5B041] text-[#F5B041]" />
                      {food.rating.toFixed(1)} / 5.0
                    </span>
                  )}
                </div>

                {dishReviews.length === 0 ? (
                  <p className="text-xs text-[#695951]">
                    Chưa có đánh giá nào cho món này. Bạn có thể gửi nhận xét sau khi nhận cơm.
                  </p>
                ) : (
                  <div className="space-y-2.5 divide-y divide-[#E8DDD4]">
                    {dishReviews.slice(0, 3).map((r) => (
                      <div key={r.id} className="pt-2.5 first:pt-0 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#6E1A14]">{r.customerName}</span>
                          <span className="text-[#695951] text-[11px]">{r.createdAt}</span>
                        </div>
                        <p className="text-xs text-[#241914] leading-relaxed">“{r.comment}”</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Dish Overview & Grouped Personalization Blocks */}
            <div className="space-y-5">
              {/* Overview Card */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 sm:p-6 border border-[#E3D5C8] space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-[#F5B041] text-[#241914] font-bold uppercase tracking-[0.08em] text-[10px]">
                    {food.tag || 'Món tuyển chọn'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#FFF6EB] border border-[#E3D5C8] text-[#6E1A14] font-semibold tabular-nums">
                    Còn {typeof food.stock === 'number' ? food.stock : 30} suất hôm nay
                  </span>
                </div>

                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914] leading-[1.12]">
                  {food.name}
                </h2>

                <p className="text-sm text-[#695951] leading-relaxed">{food.desc}</p>

                <div className="flex items-baseline gap-3 pt-2 border-t border-[#E8DDD4]">
                  <span className="text-2xl sm:text-3xl font-bold text-[#C84B24] tabular-nums">
                    {formatVND(unitPrice)}
                  </span>
                  {extraPerUnit > 0 && (
                    <span className="text-xs font-medium text-[#695951] tabular-nums">
                      (Giá gốc {formatVND(food.price)} + Tùy chọn {formatVND(extraPerUnit)})
                    </span>
                  )}
                </div>
              </div>

              {/* Group 1: Lượng cơm */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 border border-[#E3D5C8] space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-[0.12em] font-bold text-[#6E1A14]">
                    1. Lượng cơm
                  </h3>
                  <span className="text-[11px] font-medium text-[#695951]">Chọn 1 mức</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['Ít cơm', 'Bình thường', 'Thêm cơm'] as RicePortion[]).map((opt) => {
                    const priceAdd = RICE_PORTION_PRICES[opt];
                    const active = ricePortion === opt;
                    const meta = RICE_LABELS[opt];
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRicePortion(opt)}
                        className={`px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 min-h-[56px] ${
                          active
                            ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14] ring-2 ring-[#F5B041]/60 shadow-xs'
                            : 'bg-[#FDF9F5] text-[#241914] border-[#E3D5C8] hover:border-[#6E1A14]'
                        }`}
                      >
                        <span className="font-bold">{meta.short}</span>
                        <span
                          className={`text-[11px] tabular-nums font-semibold ${
                            active ? 'text-[#F5B041]' : 'text-[#695951]'
                          }`}
                        >
                          {priceAdd > 0 ? `+${formatVND(priceAdd)}` : meta.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: Món ăn kèm */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 border border-[#E3D5C8] space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-[0.12em] font-bold text-[#6E1A14]">
                    2. Món ăn kèm & Topping
                  </h3>
                  <span className="text-[11px] font-semibold text-[#C84B24]">
                    Đã chọn {toppings.length} món
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TOPPING_OPTIONS.map((t) => {
                    const checked = toppings.includes(t.label);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleTopping(t.label)}
                        className={`px-3.5 py-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-all cursor-pointer min-h-[46px] ${
                          checked
                            ? 'bg-[#FFF6EB] border-2 border-[#C84B24] text-[#241914] font-bold shadow-xs'
                            : 'bg-[#FDF9F5] border-[#E3D5C8] text-[#241914] hover:border-[#6E1A14]'
                        }`}
                      >
                        <span className="truncate flex items-center gap-2">
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[#C84B24] border-[#C84B24] text-[#FFF8EE]'
                                : 'bg-[#FFFDF9] border-[#695951]'
                            }`}
                          >
                            {checked && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span className="truncate">{t.label}</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#C84B24] tabular-nums shrink-0">
                          +{formatVND(t.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 3: Khẩu vị, Ghi chú & Lịch giao */}
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 border border-[#E3D5C8] space-y-4 shadow-xs">
                <h3 className="text-xs uppercase tracking-[0.12em] font-bold text-[#6E1A14]">
                  3. Khẩu vị, Ghi chú & Lịch giao cơm
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  {(['Không cay', 'Cay vừa', 'Cay nhiều'] as SpiceLevel[]).map((lvl) => {
                    const active = spiceLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSpiceLevel(lvl)}
                        className={`py-2 px-2.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14]'
                            : 'bg-[#FDF9F5] text-[#241914] border-[#E3D5C8] hover:border-[#6E1A14]'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-5 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#241914] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noOnion}
                      onChange={(e) => setNoOnion(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#C84B24]"
                    />
                    <span>Không hành</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#241914] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noChili}
                      onChange={(e) => setNoChili(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#C84B24]"
                    />
                    <span>Không ớt</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#241914] flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-[#C84B24]" />
                      <span>Ngày giao cơm</span>
                    </label>
                    <select
                      value={deliveryDay}
                      onChange={(e) => setDeliveryDay(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-xs font-semibold text-[#241914] outline-none focus:border-[#6E1A14]"
                    >
                      {dayOptions.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label} ({d.value})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#241914] flex items-center gap-1.5 mb-1">
                      <Clock className="w-3.5 h-3.5 text-[#C84B24]" />
                      <span>Khung giờ giao</span>
                    </label>
                    <select
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-xs font-semibold text-[#241914] outline-none focus:border-[#6E1A14]"
                    >
                      {DELIVERY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#241914] flex items-center gap-1.5 mb-1">
                    <MessageSquare className="w-3.5 h-3.5 text-[#6E1A14]" />
                    <span>Ghi chú riêng cho bếp</span>
                  </label>
                  <input
                    type="text"
                    value={kitchenNote}
                    onChange={(e) => setKitchenNote(e.target.value)}
                    placeholder="Ví dụ: Để sốt riêng, cơm chín mềm..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-[#FFFDF9] focus:border-[#6E1A14] text-xs text-[#241914] placeholder:text-[#695951] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky High-Contrast Bottom Bar */}
        <div className="shrink-0 bg-[#FFFDF9] border-t border-[#E3D5C8] px-5 sm:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <div className="inline-flex items-center gap-2 bg-[#FFF6EB] border border-[#E3D5C8] rounded-full px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="w-7 h-7 rounded-full bg-[#FFFDF9] hover:bg-white border border-[#E3D5C8] flex items-center justify-center text-[#6E1A14] cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-sm font-bold w-6 text-center tabular-nums text-[#241914]">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Tăng số lượng"
                  className="w-7 h-7 rounded-full bg-[#FFFDF9] hover:bg-white border border-[#E3D5C8] flex items-center justify-center text-[#6E1A14] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div>
                <div className="text-[11px] font-medium text-[#695951]">Tổng tạm tính</div>
                <div className="text-xl font-bold text-[#C84B24] tabular-nums leading-tight">
                  {formatVND(lineTotal)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onAddToCalendarDay && (
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCalendarDay(deliveryDay, food.id);
                    onClose();
                  }}
                  className="py-3 px-4 rounded-full border border-[#6E1A14] bg-[#FFFDF9] text-[#6E1A14] hover:bg-[#FFF6EB] disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#C84B24]" />
                  <span>Thêm vào lịch ăn</span>
                </button>
              )}
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddCustomizedToCart(food, qty, customizations, deliveryDay, deliveryTime, false);
                  onClose();
                }}
                className="py-3 px-5 rounded-full bg-[#6E1A14] hover:bg-[#5A1410] disabled:opacity-40 text-[#FFF8EE] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                <ShoppingBag className="w-4 h-4 shrink-0 text-[#F5B041]" />
                <span>Thêm vào giỏ · {formatVND(lineTotal)}</span>
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddCustomizedToCart(food, qty, customizations, deliveryDay, deliveryTime, true);
                  onClose();
                }}
                className="py-3 px-5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] disabled:opacity-40 text-[#FFF8EE] text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap shadow-xs"
              >
                Đặt ngay
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
