import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import type {
  CalendarEntry,
  Customer,
  FoodItem,
  Language,
  Order,
  PageId,
  ReviewItem,
  Voucher,
} from '../types';
import { FoodCard } from './FoodCard';
import {
  DELIVERY_SLOTS,
  formatVND,
  getDayOptions,
  getWorkweekOptions,
  I18N,
  LOYALTY_TIERS,
} from '../data/initialData';
import { EDITORIAL_ASSETS, resolveDishImage } from '../data/assets';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  PackageCheck,
  RefreshCw,
  Star,
  Utensils,
} from 'lucide-react';

export interface QuickReservationPayload {
  name: string;
  phone: string;
  address: string;
  day: string;
  timeSlot: string;
  foodId: number;
  qty: number;
  note: string;
}

interface HomeViewProps {
  foods: FoodItem[];
  vouchers: Voucher[];
  reviews: ReviewItem[];
  orders: Order[];
  calendarEntries: CalendarEntry[];
  activeCustomer: Customer | null;
  cartCountMap: Record<number, number>;
  language: Language;
  onAddToCart: (food: FoodItem) => void;
  onOpenDetail: (food: FoodItem) => void;
  onToggleFavorite: (foodId: number) => void;
  onUpdateCalendarDay: (day: string, foodId: number) => void;
  onQuickReserveLunch: (payload: QuickReservationPayload) => void;
  onNavigate: (page: PageId) => void;
}

type GalleryFilterTab = 'Tất cả' | 'Cơm gà' | 'Cơm sườn' | 'Cơm bò' | 'Thực dưỡng';

const GALLERY_FILTER_TABS: GalleryFilterTab[] = [
  'Tất cả',
  'Cơm gà',
  'Cơm sườn',
  'Cơm bò',
  'Thực dưỡng',
];

export const HomeView: React.FC<HomeViewProps> = ({
  foods,
  vouchers,
  reviews,
  orders,
  calendarEntries,
  activeCustomer,
  cartCountMap,
  language,
  onAddToCart,
  onOpenDetail,
  onToggleFavorite,
  onUpdateCalendarDay,
  onQuickReserveLunch,
  onNavigate,
}) => {
  const t = I18N[language];
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [heroSlide, setHeroSlide] = useState(0);
  const [editingWeekDay, setEditingWeekDay] = useState<string | null>(null);
  const [activeGalleryTab, setActiveGalleryTab] = useState<GalleryFilterTab>('Tất cả');

  // Reservation Form State inside HIKARI Split-Contrast Section
  const dayOptions = useMemo(() => getDayOptions(7), []);
  const mainDishes = useMemo(
    () => foods.filter((f) => f.cat !== 'Món thêm' && f.isAvailable !== false),
    [foods]
  );
  const [resName, setResName] = useState(activeCustomer?.name || '');
  const [resPhone, setResPhone] = useState(activeCustomer?.phone || '');
  const [resAddress, setResAddress] = useState(activeCustomer?.address || '');
  const [resDay, setResDay] = useState(dayOptions[0]?.value || '');
  const [resTime, setResTime] = useState('10:30 – 11:00');
  const [resFoodId, setResFoodId] = useState<number>(mainDishes[0]?.id || 10);
  const [resQty, setResQty] = useState<number>(1);
  const [resNote, setResNote] = useState('');
  const [resSubmitted, setResSubmitted] = useState(false);

  const heroDishes = [10, 2, 6, 11]
    .map((id) => foods.find((f) => f.id === id))
    .filter((f): f is FoodItem => Boolean(f));
  const activeHeroDish = heroDishes[heroSlide % Math.max(1, heroDishes.length)] || foods[0];

  const todaysSelection = useMemo(() => {
    const base = foods.filter((f) => f.cat !== 'Món thêm');
    if (activeGalleryTab === 'Tất cả') return base.slice(0, 6);
    if (activeGalleryTab === 'Cơm gà') {
      return base.filter(
        (f) => f.subCategory === 'Cơm gà' || f.name.toLowerCase().includes('gà')
      );
    }
    if (activeGalleryTab === 'Cơm sườn') {
      return base.filter(
        (f) =>
          f.name.toLowerCase().includes('sườn') ||
          f.subCategory === 'Cơm thịt' ||
          f.name.toLowerCase().includes('kho')
      );
    }
    if (activeGalleryTab === 'Cơm bò') {
      return base.filter(
        (f) => f.subCategory === 'Cơm bò' || f.name.toLowerCase().includes('bò')
      );
    }
    // Thực dưỡng
    return base.filter(
      (f) =>
        f.subCategory === 'Món chay' ||
        Boolean(f.dietTags?.includes('Healthy')) ||
        Boolean(f.dietTags?.includes('Ít calo'))
    );
  }, [foods, activeGalleryTab]);

  const workweek = getWorkweekOptions();
  const weeklyMeals = workweek.map((w, idx) => {
    const saved = calendarEntries.find((e) => e.day === w.value && !e.paused);
    const defaultDish = foods[idx % Math.max(1, foods.length)];
    const dish = saved ? foods.find((f) => f.id === saved.foodId) : defaultDish;
    return {
      ...w,
      dish,
      isSaved: Boolean(saved),
      status: saved?.status || 'planned',
    };
  });
  const plannedCount = weeklyMeals.filter((m) => m.dish).length;
  const plannedTotalCost = weeklyMeals.reduce((sum, m) => sum + (m.dish?.price || 0), 0);

  const favoriteIds = activeCustomer?.favoriteFoodIds || [];
  const recentDishIds = orders
    .flatMap((o) => o.items.map((i) => i.id))
    .filter((v, idx, arr) => arr.indexOf(v) === idx);
  const personalizedDishes = activeCustomer
    ? foods
        .filter((f) => favoriteIds.includes(f.id) || recentDishIds.includes(f.id) || f.price <= 58000)
        .slice(0, 3)
    : foods.filter((f) => f.dietTags?.includes('Healthy') || f.price <= 55000).slice(0, 3);

  const currentTier = activeCustomer?.tier || 'Member';
  const currentPoints = activeCustomer?.points ?? 0;
  const tierInfo = LOYALTY_TIERS.find((l) => l.tier === currentTier) || LOYALTY_TIERS[0];

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleReservationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickReserveLunch({
      name: resName.trim() || activeCustomer?.name || 'Khách đặt lịch',
      phone: resPhone.trim() || activeCustomer?.phone || '',
      address: resAddress.trim() || activeCustomer?.address || '',
      day: resDay,
      timeSlot: resTime,
      foodId: resFoodId || mainDishes[0]?.id || 10,
      qty: Math.max(1, resQty),
      note: resNote.trim(),
    });
    setResSubmitted(true);
    setTimeout(() => setResSubmitted(false), 5000);
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-8 overflow-x-clip">
      {/* 1. WARM HOT-RED HERO SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] text-[#FFF8EE] border-b border-[#F5B041]/30"
      >
        <div className="bg-culinary-dots max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-12 items-center">
            {/* Left Column: High-Contrast Light Text on Hot-Red */}
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#340907]/90 border border-[#F5B041]/40">
                <span className="w-2 h-2 rounded-full bg-[#F5B041]" />
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5B041]">
                  GOOD FOOD, GOOD MOOD · TỚI CHƯA
                </span>
              </div>

              <div className="space-y-4">
                <h1 className="font-editorial text-5xl sm:text-6xl lg:text-[64px] font-bold text-[#FFF8EE] leading-[1.04] tracking-[-0.01em] text-balance">
                  Trưa nay ăn gì?
                  <br />
                  Để{' '}
                  <span className="italic font-semibold text-[#F5B041]">
                    Tới Chưa
                  </span>{' '}
                  lo.
                </h1>

                <p className="text-sm sm:text-[15.5px] text-[#F5DDD0] leading-relaxed max-w-lg">
                  {t.heroDesc}
                </p>
              </div>

              {/* Dual High-Contrast CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="px-7 py-3.5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-sm font-bold inline-flex items-center gap-2.5 transition-all cursor-pointer whitespace-nowrap shadow-[0_12px_28px_rgba(200,75,36,0.35)] hover:-translate-y-0.5"
                >
                  <span>{t.exploreMenu}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="px-7 py-3.5 rounded-full bg-[#340907]/90 border border-[#F5B041]/50 text-[#FFF8EE] hover:bg-[#FFFDF9] hover:text-[#6E1A14] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-[#F5B041]" />
                  <span>{t.planLunch}</span>
                </button>
              </div>

              {/* Crisp Highlight Strip */}
              <div className="pt-5 border-t border-[#F5B041]/25 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#F5DDD0]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#F5B041]" />
                  Giao nóng 09:00 – 11:30
                </span>
                <span aria-hidden="true" className="text-[#F5B041]">·</span>
                <span>Công bố thực đơn trước 3 ngày</span>
                <span aria-hidden="true" className="text-[#F5B041]">·</span>
                <span>Miễn phí giao hàng 12 quận TP.HCM</span>
              </div>
            </div>

            {/* Right Column: Dish Showcase + Solid Bright Chef Pick Card */}
            <div className="space-y-4">
              <div className="relative mx-auto max-w-[490px] lg:max-w-none">
                <div className="relative rounded-[28px] overflow-hidden border-2 border-[#F5B041]/45 bg-[#340907] aspect-[4/3.6] max-h-[460px] w-full shadow-[0_24px_56px_rgba(20,5,3,0.45)]">
                  <img
                    src={
                      heroSlide === 0
                        ? EDITORIAL_ASSETS.heroArchSpread
                        : resolveDishImage(activeHeroDish.id, activeHeroDish.imageUrl)
                    }
                    alt={activeHeroDish?.name || 'Bữa trưa nóng hổi TỚI CHƯA'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#241914]/55 via-transparent to-transparent pointer-events-none" />
                </div>

                {/* Solid Bright #FFFDF9 Chef Pick Card (High Contrast) */}
                {activeHeroDish && (
                  <div className="relative sm:absolute sm:-bottom-5 sm:left-4 sm:right-4 -mt-10 sm:mt-0 mx-2 sm:mx-0 rounded-[20px] bg-[#FFFDF9] border-2 border-[#F5B041] p-4 sm:p-5 shadow-[0_18px_42px_rgba(36,25,20,0.32)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="inline-block px-2 py-0.5 rounded-full bg-[#F5B041] text-[#241914] text-[10px] font-bold uppercase tracking-[0.12em]">
                        CHEF PICK
                      </div>
                      <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#241914] truncate mt-1">
                        {heroSlide === 0 ? 'Cơm gà Teriyaki & Rau củ hấp' : activeHeroDish.name}
                      </h2>
                      <div className="text-xs text-[#695951] flex items-center gap-2 mt-0.5 tabular-nums">
                        <span className="font-bold text-[#C84B24] text-sm">
                          {formatVND(activeHeroDish.price)}
                        </span>
                        {activeHeroDish.nutrition?.calories && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{activeHeroDish.nutrition.calories} kcal</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeHeroDish)}
                      className="px-4 py-2.5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                    >
                      Xem chi tiết
                    </button>
                  </div>
                )}
              </div>

              {/* Switcher Pills */}
              <div className="flex items-center justify-between gap-2 pt-4 sm:pt-6 max-w-[490px] lg:max-w-none mx-auto">
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {heroDishes.map((d, idx) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      className={`text-xs px-3.5 py-1.5 rounded-full transition-colors cursor-pointer truncate max-w-[135px] border font-semibold ${
                        heroSlide === idx
                          ? 'bg-[#F5B041] text-[#241914] border-[#F5B041]'
                          : 'bg-[#340907]/90 border-[#F5B041]/35 text-[#FFF8EE] hover:border-[#F5B041]'
                      }`}
                    >
                      {d.name.split(' ').slice(0, 3).join(' ')}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Món trước"
                    onClick={() =>
                      setHeroSlide((s) => (s - 1 + heroDishes.length) % Math.max(1, heroDishes.length))
                    }
                    className="w-8 h-8 rounded-full bg-[#340907]/90 border border-[#F5B041]/40 flex items-center justify-center text-[#FFF8EE] hover:bg-[#C84B24] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Món tiếp theo"
                    onClick={() => setHeroSlide((s) => (s + 1) % Math.max(1, heroDishes.length))}
                    className="w-8 h-8 rounded-full bg-[#340907]/90 border border-[#F5B041]/40 flex items-center justify-center text-[#FFF8EE] hover:bg-[#C84B24] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2. CURATED MENU ("Lựa chọn hôm nay") — PROMINENT ABOVE FOLD / IMMEDIATELY AFTER HERO */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#E3D5C8] pb-5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C84B24] mb-1.5">
              Thực đơn tuyển chọn
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914]">
              Lựa chọn hôm nay
            </h2>
            <p className="text-sm text-[#695951] mt-1">{t.popularDesc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {GALLERY_FILTER_TABS.map((tab) => {
              const active = activeGalleryTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveGalleryTab(tab)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14]'
                      : 'bg-[#FFFDF9] text-[#241914] border-[#E3D5C8] hover:border-[#6E1A14]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="px-4 py-1.5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.viewAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {todaysSelection.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              onAddToCart={onAddToCart}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              isFavorite={favoriteIds.includes(food.id)}
              inCartCount={cartCountMap[food.id] || 0}
            />
          ))}
        </div>
      </section>

      {/* 3. KITCHEN STORY & QUICK LUNCH RESERVATION SECTION */}
      <section id="story" className="scroll-mt-24 max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Hot-Red Story Header Band */}
        <div className="rounded-[24px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] text-[#FFF8EE] border border-[#F5B041]/35 overflow-hidden shadow-editorial-lg">
          <div className="bg-culinary-dots px-6 sm:px-10 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-6 lg:gap-12 items-center">
            <div className="space-y-2">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#F5B041] font-bold">
                CÂU CHUYỆN BẾP SÁNG SỚM
              </div>
              <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#FFF8EE] leading-none">
                BẾP NHÀ TỚI CHƯA
              </h2>
            </div>
            <p className="text-sm sm:text-[15px] text-[#F5DDD0] leading-relaxed">
              Mỗi sáng từ 05:30, căn bếp Tới Chưa chỉ thu mua đúng lượng nông sản và thịt cá tươi vừa đủ cho số suất ăn đã đặt trước. Nấu chậm từng mẻ nhỏ, giữ trọn hương vị cơm nhà thanh lành và triệt tiêu lãng phí thực phẩm.
            </p>
          </div>
        </div>

        {/* Two-Column Crisp Story + High-Contrast Quick Reservation Card */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left Half: Bright #FFFDF9 Surface */}
          <div className="bg-[#FFFDF9] rounded-[24px] p-6 sm:p-8 border border-[#E3D5C8] flex flex-col justify-between space-y-6 shadow-editorial">
            <div className="rounded-[18px] overflow-hidden border border-[#E3D5C8] aspect-[4/2.7] bg-[#241914] relative">
              <img
                src={EDITORIAL_ASSETS.chiaroscuroBowl}
                alt="Bát cơm nóng hổi nấu mới mỗi sáng tại TỚI CHƯA"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#340907]/90 border border-[#F5B041]/40 text-[11px] font-semibold text-[#FFF8EE]">
                  Gạo ST25 · Nấu mẻ nhỏ
                </span>
                <span className="px-3 py-1 rounded-full bg-[#F5B041] text-[11px] font-bold text-[#241914]">
                  Ủ ấm thủ công
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-editorial text-3xl font-bold text-[#241914] leading-tight">
                  Từ căn bếp sáng sớm đến <span className="italic text-[#6E1A14]">bàn làm việc</span>.
                </h3>
                <p className="text-sm text-[#695951] mt-2 leading-relaxed">
                  Thực đơn công bố trước 3 ngày giúp bạn chủ động chọn món hợp khẩu vị, giữ nhịp sống cân bằng giữa những giờ làm việc bận rộn.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#FFF6EB] border border-[#E3D5C8] flex items-start gap-2.5">
                  <Utensils className="w-4 h-4 text-[#C84B24] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#241914]">Nguyên liệu tươi mỗi sáng</div>
                    <p className="text-xs text-[#695951] mt-0.5">Nhập mới theo đúng lượng suất đặt trước.</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFF6EB] border border-[#E3D5C8] flex items-start gap-2.5">
                  <PackageCheck className="w-4 h-4 text-[#C84B24] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#241914]">Đóng gói Kraft sạch sẽ</div>
                    <p className="text-xs text-[#695951] mt-0.5">Tách riêng canh nóng và nước sốt ủ vị.</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFF6EB] border border-[#E3D5C8] flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#C84B24] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#241914]">Giao đúng giờ hẹn</div>
                    <p className="text-xs text-[#695951] mt-0.5">Đúng khung 09:00 – 11:30 trước giờ nghỉ.</p>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FFF6EB] border border-[#E3D5C8] flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#C84B24] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#241914]">Đổi & hủy trước 07:00</div>
                    <p className="text-xs text-[#695951] mt-0.5">Hoàn suất tự động về thẻ thành viên.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Half: High-Contrast Hot-Red Quick Reservation Form */}
          <form
            onSubmit={handleReservationSubmit}
            className="rounded-[24px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 border border-[#F5B041]/40 shadow-editorial-lg flex flex-col justify-between space-y-5"
          >
            <div className="space-y-1.5 border-b border-[#F5B041]/30 pb-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5B041]">
                ĐẶT NHANH 30 GIÂY
              </div>
              <h3 className="font-editorial text-3xl font-bold text-[#FFF8EE] tracking-wide">
                ĐẶT LỊCH CƠM TRƯA
              </h3>
              <p className="text-xs text-[#F5DDD0]">
                Đặt trước bữa trưa nóng hổi để bếp chuẩn bị phần ăn vừa khẩu vị cho bạn.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={resName}
                    onChange={(e) => setResName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3.5 py-2.5 text-sm text-[#FFF8EE] placeholder:text-[#F5DDD0]/65 outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={resPhone}
                    onChange={(e) => setResPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3.5 py-2.5 text-sm text-[#FFF8EE] placeholder:text-[#F5DDD0]/65 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                  Địa chỉ giao cơm (TP.HCM) *
                </label>
                <input
                  type="text"
                  required
                  value={resAddress}
                  onChange={(e) => setResAddress(e.target.value)}
                  placeholder="Tầng, tòa nhà, đường, quận..."
                  className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3.5 py-2.5 text-sm text-[#FFF8EE] placeholder:text-[#F5DDD0]/65 outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Ngày nhận cơm
                  </label>
                  <select
                    value={resDay}
                    onChange={(e) => setResDay(e.target.value)}
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#FFF8EE] outline-none"
                  >
                    {dayOptions.slice(0, 6).map((d) => (
                      <option key={d.value} value={d.value} className="bg-[#340907] text-[#FFF8EE]">
                        {d.label} ({d.value})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Khung giờ (09:00–11:30)
                  </label>
                  <select
                    value={resTime}
                    onChange={(e) => setResTime(e.target.value)}
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#FFF8EE] outline-none"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot} className="bg-[#340907] text-[#FFF8EE]">
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-[1.5fr_0.5fr] gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Món ăn chọn trước
                  </label>
                  <select
                    value={resFoodId}
                    onChange={(e) => setResFoodId(Number(e.target.value))}
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3 py-2.5 text-xs font-semibold text-[#FFF8EE] outline-none"
                  >
                    {mainDishes.map((dish) => (
                      <option key={dish.id} value={dish.id} className="bg-[#340907] text-[#FFF8EE]">
                        {dish.name} ({formatVND(dish.price)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                    Số suất
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={resQty}
                    onChange={(e) => setResQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3 py-2.5 text-xs font-bold text-[#FFF8EE] text-center tabular-nums outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#F5DDD0] mb-1.5">
                  Ghi chú khẩu vị
                </label>
                <input
                  type="text"
                  value={resNote}
                  onChange={(e) => setResNote(e.target.value)}
                  placeholder="Ít cơm, không hành, để sốt riêng..."
                  className="w-full bg-[#340907]/90 border border-[#F5B041]/40 focus:border-[#F5B041] rounded-xl px-3.5 py-2.5 text-sm text-[#FFF8EE] placeholder:text-[#F5DDD0]/65 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
              >
                <span>Xác nhận đặt lịch cơm</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {resSubmitted && (
                <div className="p-3.5 rounded-2xl bg-[#340907] border border-[#F5B041] text-xs text-[#FFF8EE] flex items-center justify-between gap-2">
                  <span>Đã lưu lịch cơm & thêm vào giỏ!</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('checkout')}
                    className="text-[#F5B041] font-bold underline cursor-pointer shrink-0"
                  >
                    Thanh toán ngay →
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* 4. WEEKLY MEAL PLANNER PREVIEW */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="bg-[#FFFDF9] rounded-[24px] border border-[#E3D5C8] p-6 sm:p-9 space-y-6 shadow-editorial">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C84B24] mb-1.5">
                Lịch ăn của tôi
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914]">
                Lịch ăn tuần làm việc (Thứ 2 – Thứ 6)
              </h2>
              <p className="text-sm text-[#695951] mt-1">
                Lên sẵn thực đơn cả tuần để không phải nghĩ trưa nay ăn gì. Thay đổi món linh hoạt bất kỳ lúc nào.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <div className="px-4 py-2 rounded-full bg-[#FFF6EB] border border-[#E3D5C8]">
                <span className="text-[#695951]">Đã chọn: </span>
                <span className="font-bold text-[#241914] tabular-nums">{plannedCount} bữa</span>
              </div>
              <div className="px-4 py-2 rounded-full bg-[#FFF6EB] border border-[#E3D5C8]">
                <span className="text-[#695951]">Tạm tính: </span>
                <span className="font-bold text-[#C84B24] tabular-nums">
                  {formatVND(plannedTotalCost)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="px-5 py-2.5 rounded-full bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE] font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#F5B041]" />
                <span>Mở lịch ăn đầy đủ</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {weeklyMeals.map((slot) => (
              <div
                key={slot.value}
                className="rounded-[18px] border border-[#E3D5C8] bg-[#FDF9F5] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#6E1A14]">{slot.shortWeekday}</span>
                  <span className="text-[#695951] tabular-nums">{slot.label}</span>
                </div>

                {slot.dish ? (
                  <div className="space-y-2.5">
                    <div className="aspect-[4/3] rounded-[14px] overflow-hidden border border-[#E3D5C8] bg-[#FFFDF9]">
                      <img
                        src={resolveDishImage(slot.dish.id, slot.dish.imageUrl)}
                        alt={slot.dish.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-editorial text-lg font-bold text-[#241914] line-clamp-2 min-h-[44px] leading-snug">
                        {slot.dish.name}
                      </h3>
                      <div className="text-xs font-bold text-[#C84B24] mt-1 tabular-nums">
                        {formatVND(slot.dish.price)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-[#695951]">Chưa chọn món</div>
                )}

                {editingWeekDay === slot.value ? (
                  <select
                    value={slot.dish?.id || ''}
                    onChange={(e) => {
                      onUpdateCalendarDay(slot.value, Number(e.target.value));
                      setEditingWeekDay(null);
                    }}
                    onBlur={() => setEditingWeekDay(null)}
                    autoFocus
                    className="w-full px-2.5 py-2 rounded-xl border border-[#6E1A14] bg-[#FFFDF9] text-xs font-medium text-[#241914] outline-none"
                  >
                    {foods
                      .filter((f) => f.cat !== 'Món thêm')
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({formatVND(f.price)})
                        </option>
                      ))}
                  </select>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingWeekDay(slot.value)}
                    className="w-full py-2 px-3 rounded-full bg-[#FFFDF9] border border-[#E3D5C8] hover:border-[#6E1A14] text-xs font-semibold text-[#241914] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#C84B24]" />
                    <span>Đổi món</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PERSONALIZED RECOMMENDATIONS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C84B24] mb-1">
            {activeCustomer ? `Dành riêng cho ${activeCustomer.name}` : 'Khám phá theo nhu cầu'}
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914]">
            {activeCustomer ? 'Gợi ý hợp khẩu vị & đơn gần đây' : 'Thực đơn cân bằng & tiết kiệm'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {personalizedDishes.map((food) => (
            <FoodCard
              key={`rec-${food.id}`}
              food={food}
              onAddToCart={onAddToCart}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              isFavorite={favoriteIds.includes(food.id)}
              inCartCount={cartCountMap[food.id] || 0}
            />
          ))}
        </div>
      </section>

      {/* Vouchers Hub */}
      <section id="vouchers" className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6 scroll-mt-24">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C84B24] mb-1">
            Ưu đãi hôm nay
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914]">
            Mã giảm giá đang áp dụng
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {vouchers.slice(0, 3).map((v) => (
            <div
              key={v.id}
              className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] flex flex-col justify-between gap-4 shadow-editorial"
            >
              <div className="space-y-1.5">
                <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#F5B041] text-[#241914] text-[10px] font-bold uppercase tracking-[0.12em]">
                  {v.badge}
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#241914] pt-1">{v.title}</h3>
                <p className="text-xs text-[#695951] leading-relaxed">{v.description}</p>
              </div>
              <div className="pt-3 border-t border-[#E8DDD4] flex items-center justify-between gap-2">
                <code className="text-xs font-bold text-[#6E1A14] bg-[#FFF6EB] px-3.5 py-1.5 rounded-full border border-[#E3D5C8] tracking-wider">
                  {v.code}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCode(v.code)}
                  className="px-4 py-1.5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedCode === v.code ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#F5B041]" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép mã</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. MEMBERSHIP BANNER */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="rounded-[24px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] text-[#FFF8EE] border border-[#F5B041]/35 overflow-hidden shadow-editorial-lg">
          <div className="bg-culinary-dots p-8 sm:p-11 lg:p-14 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
            <div className="space-y-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5B041]">
                TỚI CHƯA LOYALTY & MEAL PASS
              </div>
              <h2 className="font-editorial text-3xl sm:text-5xl font-bold text-[#FFF8EE]">
                Ăn ngon hơn. Nhận nhiều hơn.
              </h2>
              <p className="text-sm text-[#F5DDD0] leading-relaxed max-w-xl">
                Tích điểm tự động trên mỗi bữa trưa, nâng hạng thành viên từ Member đến Platinum để nhân đôi điểm thưởng, đổi voucher cá nhân và tiết kiệm 20% với Gói Suất Ăn.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('member')}
                  className="px-6 py-3 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer shadow-md"
                >
                  <Award className="w-4 h-4 text-[#F5B041]" />
                  <span>Khám phá gói suất ăn</span>
                </button>
              </div>
            </div>

            <div className="bg-[#340907]/90 rounded-[20px] p-6 border border-[#F5B041]/40 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#F5DDD0]">
                    {activeCustomer ? 'Hạng hiện tại của bạn' : 'Cấp độ thành viên'}
                  </div>
                  <div className="font-editorial text-3xl font-bold text-[#FFF8EE] mt-0.5">
                    {currentTier}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#F5DDD0]">Điểm tích lũy</div>
                  <div className="font-editorial text-3xl font-bold text-[#F5B041] tabular-nums">
                    {currentPoints}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#F5B041]/25 text-xs text-[#FFF8EE]">
                {tierInfo.perks.map((perk, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#F5B041] shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C84B24] mb-1">
              Đánh giá từ khách hàng
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#241914]">
              Trải nghiệm thực tế sau bữa trưa
            </h2>
          </div>
          <span className="text-xs font-medium text-[#695951] tabular-nums">
            Hiển thị {reviews.length} đánh giá đã lưu trong hệ thống
          </span>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-[#FFFDF9] rounded-[20px] p-8 border border-[#E3D5C8] text-center text-sm text-[#695951]">
            Chưa có đánh giá nào được ghi nhận.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 6).map((rev) => (
              <article
                key={rev.id}
                className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] flex flex-col justify-between gap-4 shadow-editorial"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#F5B041] text-[#F5B041]" />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#695951]">{rev.createdAt}</span>
                  </div>
                  <p className="font-editorial text-lg text-[#241914] leading-snug italic">
                    “{rev.comment}”
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E8DDD4] flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#FFF6EB] border border-[#E3D5C8] text-[#6E1A14] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                    {rev.customerAvatar ? (
                      <img
                        src={rev.customerAvatar}
                        alt={rev.customerName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      rev.customerName.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#241914] truncate">
                      {rev.customerName}
                    </div>
                    <div className="text-[11px] text-[#695951] truncate">
                      Đã đặt: {rev.foodName}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
