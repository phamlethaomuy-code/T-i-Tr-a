import React, { useState, useMemo } from 'react';
import { Calendar, History, Search, SlidersHorizontal, X } from 'lucide-react';
import type { CategoryType, Customer, FoodItem } from '../types';
import { FoodCard } from './FoodCard';
import {
  getDayOptions,
  isWednesday,
  WEDNESDAY_SPECIAL_DISH_IDS,
} from '../data/initialData';

interface MenuViewProps {
  foods: FoodItem[];
  activeDay: string;
  activeCustomer: Customer | null;
  cartCountMap: Record<number, number>;
  onSelectDay: (dayVal: string) => void;
  onAddToCart: (food: FoodItem) => void;
  onOpenDetail: (food: FoodItem) => void;
  onToggleFavorite: (foodId: number) => void;
}

const FILTER_CATEGORIES: CategoryType[] = [
  'Tất cả',
  'Cơm gà',
  'Cơm thịt',
  'Cơm bò',
  'Cơm cá',
  'Món chay',
  'Healthy',
  'Ít calo',
  'Nhiều protein',
];

const SEARCH_SUGGESTIONS = ['Gà Teriyaki', 'Cá hồi', 'Sườn nướng', 'Bò lúc lắc', 'Đậu hũ', 'Ít calo'];

export const MenuView: React.FC<MenuViewProps> = ({
  foods,
  activeDay,
  activeCustomer,
  cartCountMap,
  onSelectDay,
  onAddToCart,
  onOpenDetail,
  onToggleFavorite,
}) => {
  const [activeCat, setActiveCat] = useState<CategoryType>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([
    'Cơm gà Teriyaki',
    'Cá hồi gạo lứt',
  ]);
  const [priceRange, setPriceRange] = useState<'all' | 'under55' | '55to65' | 'above65'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'calories_asc'>('popular');

  const dayOptions = getDayOptions(7);
  const isSelectedWed = isWednesday(activeDay);
  const favoriteIds = activeCustomer?.favoriteFoodIds || [];

  const commitSearch = (q: string) => {
    const clean = q.trim();
    setSearchQuery(clean);
    if (clean && !searchHistory.includes(clean)) {
      setSearchHistory((prev) => [clean, ...prev].slice(0, 5));
    }
    setSearchFocused(false);
  };

  const filteredFoods = useMemo(() => {
    const list = foods.filter((f) => {
      let matchCat = true;
      if (activeCat === 'Tất cả') {
        matchCat = true;
      } else if (['Healthy', 'Ít calo', 'Nhiều protein'].includes(activeCat)) {
        if (activeCat === 'Ít calo') {
          matchCat =
            Boolean(f.dietTags?.includes('Ít calo')) ||
            (typeof f.nutrition?.calories === 'number' && f.nutrition.calories <= 520);
        } else if (activeCat === 'Nhiều protein') {
          matchCat =
            Boolean(f.dietTags?.includes('Nhiều protein')) ||
            (typeof f.nutrition?.protein === 'number' && f.nutrition.protein >= 32);
        } else {
          matchCat = Boolean(f.dietTags?.includes('Healthy'));
        }
      } else {
        matchCat = f.subCategory === activeCat || f.cat === activeCat;
      }

      let matchPrice = true;
      if (priceRange === 'under55') matchPrice = f.price < 55000;
      else if (priceRange === '55to65') matchPrice = f.price >= 55000 && f.price <= 65000;
      else if (priceRange === 'above65') matchPrice = f.price > 65000;

      let matchSearch = true;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inIngredients = (f.ingredients || []).some((ing) =>
          ing.toLowerCase().includes(q)
        );
        matchSearch =
          f.name.toLowerCase().includes(q) ||
          f.desc.toLowerCase().includes(q) ||
          f.cat.toLowerCase().includes(q) ||
          (f.subCategory || '').toLowerCase().includes(q) ||
          inIngredients;
      }

      return matchCat && matchPrice && matchSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'calories_asc') {
        return (a.nutrition?.calories ?? 9999) - (b.nutrition?.calories ?? 9999);
      }
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    });
  }, [foods, activeCat, priceRange, searchQuery, sortBy]);

  return (
    <div className="space-y-8">
      {/* Warm Hot-Red Header */}
      <div className="rounded-[24px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] border border-[#F5B041]/30 p-7 sm:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-editorial-lg">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5B041] mb-2">
            THỰC ĐƠN BỮA TRƯA TƯƠI MỖI NGÀY
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#FFF8EE] leading-tight">
            Thực đơn <span className="italic font-semibold text-[#F5B041]">Tới Chưa</span>
          </h1>
          <p className="text-sm text-[#F5DDD0] mt-2 max-w-xl">
            Chọn nhanh món trưa hoặc bấm vào từng món để xem dinh dưỡng, nguyên liệu, chọn lượng cơm và món ăn kèm.
          </p>
        </div>

        <div className="px-4 py-2 rounded-full bg-[#340907]/90 border border-[#F5B041]/40 text-xs text-[#F5DDD0] tabular-nums shrink-0">
          Công bố sớm 3 ngày · Hiển thị <strong className="text-[#F5B041]">{filteredFoods.length}</strong> món
        </div>
      </div>

      {/* Day Selector */}
      <div className="bg-[#FFFDF9] rounded-[20px] p-4 sm:p-5 border border-[#E3D5C8] space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#241914]">
            <Calendar className="w-4 h-4 text-[#C84B24]" />
            <span>Chọn ngày giao cơm:</span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FFF6EB] border border-[#F5B041] text-[#6E1A14] font-semibold">
            Thứ Tư áp dụng ưu đãi -20% (Mã THUTUVUIVE)
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {dayOptions.slice(0, 6).map((d) => {
            const isSelected = d.value === activeDay;
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => onSelectDay(d.value)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14] shadow-xs'
                    : 'bg-[#FDF9F5] text-[#241914] border-[#E3D5C8] hover:border-[#6E1A14]'
                }`}
              >
                <span className="tabular-nums">{d.label}</span>
                {d.isWed && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-[#F5B041] text-[#241914]' : 'bg-[#FFF6EB] text-[#C84B24]'
                    }`}
                  >
                    -20%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {isSelectedWed && (
        <div className="p-4 rounded-[18px] bg-[#FFF6EB] border border-[#F5B041] text-xs sm:text-sm text-[#241914] flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong className="text-[#6E1A14]">Thứ Tư vui vẻ:</strong> Các món gắn nhãn Thứ Tư -20% được giảm trực tiếp khi nhập mã{' '}
            <code className="px-2.5 py-0.5 rounded-full bg-[#FFFDF9] border border-[#E3D5C8] font-bold text-[#C84B24]">
              THUTUVUIVE
            </code>{' '}
            ở bước thanh toán.
          </span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-[#FFFDF9] rounded-[22px] p-4 sm:p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.8fr_0.8fr] gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#695951] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitSearch(searchQuery);
              }}
              placeholder="Tìm tên món, nguyên liệu (cá hồi, măng tây, mật ong)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-full border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-[#FFFDF9] focus:border-[#6E1A14] text-sm text-[#241914] placeholder:text-[#695951] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#695951] hover:text-[#6E1A14] cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {searchFocused && (
              <div className="absolute left-0 right-0 mt-2 bg-[#FFFDF9] rounded-[20px] border border-[#E3D5C8] shadow-editorial-lg p-4 z-30 space-y-3">
                {searchHistory.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold text-[#695951] flex items-center gap-1.5 mb-1.5">
                      <History className="w-3 h-3" />
                      <span>Tìm kiếm gần đây</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {searchHistory.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onMouseDown={() => commitSearch(item)}
                          className="px-3 py-1 rounded-full bg-[#FFF6EB] hover:bg-[#6E1A14] hover:text-[#FFF8EE] border border-[#E3D5C8] text-xs font-medium text-[#241914] cursor-pointer transition-colors"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-[11px] font-bold text-[#695951] mb-1.5">Gợi ý phổ biến</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SEARCH_SUGGESTIONS.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onMouseDown={() => commitSearch(sug)}
                        className="px-3 py-1 rounded-full bg-[#FDF9F5] hover:bg-[#FFF6EB] border border-[#E3D5C8] text-xs font-semibold text-[#6E1A14] cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#695951] shrink-0" />
            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
              aria-label="Lọc theo khoảng giá"
              className="w-full px-3.5 py-2.5 rounded-full border border-[#E3D5C8] bg-[#FDF9F5] text-xs sm:text-sm font-medium text-[#241914] outline-none focus:border-[#6E1A14]"
            >
              <option value="all">Mọi khoảng giá</option>
              <option value="under55">Dưới 55.000 ₫</option>
              <option value="55to65">55.000 ₫ – 65.000 ₫</option>
              <option value="above65">Trên 65.000 ₫</option>
            </select>
          </div>

          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sắp xếp thực đơn"
              className="w-full px-3.5 py-2.5 rounded-full border border-[#E3D5C8] bg-[#FDF9F5] text-xs sm:text-sm font-medium text-[#241914] outline-none focus:border-[#6E1A14]"
            >
              <option value="popular">Sắp xếp: Phổ biến nhất</option>
              <option value="price_asc">Giá: Thấp đến cao</option>
              <option value="price_desc">Giá: Cao đến thấp</option>
              <option value="calories_asc">Ít calo nhất trước</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
          {FILTER_CATEGORIES.map((cat) => {
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  active
                    ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14]'
                    : 'bg-[#FDF9F5] text-[#241914] border-[#E3D5C8] hover:border-[#6E1A14] hover:text-[#6E1A14]'
                }`}
              >
                {cat === 'Tất cả' ? 'Tất cả món' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {filteredFoods.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFoods.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              onAddToCart={onAddToCart}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              isFavorite={favoriteIds.includes(food.id)}
              inCartCount={cartCountMap[food.id] || 0}
              isWednesdayDeal={isSelectedWed && WEDNESDAY_SPECIAL_DISH_IDS.includes(food.id)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-[#FFFDF9] rounded-[24px] p-12 border border-[#E3D5C8] text-center space-y-3">
          <h3 className="font-editorial text-2xl font-bold text-[#6E1A14]">
            Không tìm thấy món phù hợp
          </h3>
          <p className="text-xs sm:text-sm text-[#695951] max-w-md mx-auto">
            Thử đổi bộ lọc danh mục, khoảng giá hoặc tìm theo từ khóa khác như “gà”, “cá hồi”, “chay”.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCat('Tất cả');
              setPriceRange('all');
              setSearchQuery('');
            }}
            className="mt-2 px-5 py-2.5 rounded-full bg-[#C84B24] text-[#FFF8EE] text-xs font-bold hover:bg-[#AD3E1B] transition-colors cursor-pointer"
          >
            Đặt lại tất cả bộ lọc
          </button>
        </div>
      )}
    </div>
  );
};
