import React, { useState } from 'react';
import { Check, Heart, Plus, Star, UtensilsCrossed } from 'lucide-react';
import type { FoodItem } from '../types';
import { formatVND } from '../data/initialData';
import { resolveDishImage } from '../data/assets';

interface FoodCardProps {
  food: FoodItem;
  onAddToCart: (food: FoodItem) => void;
  onOpenDetail?: (food: FoodItem) => void;
  onToggleFavorite?: (foodId: number) => void;
  isFavorite?: boolean;
  inCartCount?: number;
  isWednesdayDeal?: boolean;
}

export const FoodCard: React.FC<FoodCardProps> = ({
  food,
  onAddToCart,
  onOpenDetail,
  onToggleFavorite,
  isFavorite = false,
  inCartCount = 0,
  isWednesdayDeal = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const imageSrc = resolveDishImage(food.id, food.imageUrl);
  const discountedPrice = Math.round(food.price * 0.8);
  const outOfStock = food.isAvailable === false || (typeof food.stock === 'number' && food.stock <= 0);
  const isSelected = inCartCount > 0;

  return (
    <article
      className={`group bg-[#FFFDF9] rounded-[22px] overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between ${
        isSelected
          ? 'border-2 border-[#F5B041] ring-2 ring-[#F5B041]/35 shadow-[0_16px_36px_rgba(110,26,20,0.14)]'
          : 'border border-[#E3D5C8] shadow-[0_10px_28px_rgba(62,12,9,0.06)] hover:border-[#C84B24]/60 hover:shadow-[0_16px_36px_rgba(62,12,9,0.11)]'
      }`}
    >
      <div>
        {/* Crisp Dish Photo Frame */}
        <div
          onClick={() => onOpenDetail?.(food)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF6EB] cursor-pointer"
        >
          {!imgError ? (
            <img
              src={imageSrc}
              alt={food.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF6EB] text-[#6E1A14] p-4 text-center">
              <UtensilsCrossed className="w-8 h-8 mb-2 opacity-60" />
              <span className="font-editorial text-sm font-semibold">{food.name}</span>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#241914]/55 via-transparent to-transparent pointer-events-none" />

          {/* Featured / Wednesday Tag */}
          {(isWednesdayDeal || food.tag) && (
            <span
              className={`absolute top-3 left-3 text-[10px] font-bold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full shadow-xs ${
                isWednesdayDeal
                  ? 'bg-[#F5B041] text-[#241914]'
                  : 'bg-[#6E1A14] text-[#FFF8EE] border border-[#F5B041]/50'
              }`}
            >
              {isWednesdayDeal ? 'Thứ Tư -20%' : food.tag}
            </span>
          )}

          {/* Favorite button */}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(food.id);
              }}
              aria-label={isFavorite ? `Bỏ yêu thích ${food.name}` : `Yêu thích ${food.name}`}
              className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-xs ${
                isFavorite
                  ? 'bg-[#C84B24] text-[#FFF8EE]'
                  : 'bg-[#FFFDF9] text-[#6E1A14] hover:bg-[#FFF6EB] border border-[#E3D5C8]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          )}

          {/* Selected Count Pill */}
          {isSelected && (
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#F5B041] text-[#241914] text-[11px] font-bold inline-flex items-center gap-1 tabular-nums shadow-md">
              <Check className="w-3 h-3 text-[#6E1A14]" />
              <span>Đã chọn · {inCartCount}</span>
            </div>
          )}

          {outOfStock && (
            <div className="absolute inset-0 bg-[#241914]/65 backdrop-blur-[2px] flex items-center justify-center">
              <span className="px-4 py-1.5 rounded-full bg-[#FFFDF9] text-[#6E1A14] border border-[#E3D5C8] text-xs font-bold">
                Hết suất hôm nay
              </span>
            </div>
          )}
        </div>

        {/* Dish Title, Nutrition Kcal & Short Description */}
        <div
          onClick={() => onOpenDetail?.(food)}
          className="px-5 pt-4 pb-3 cursor-pointer space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-semibold uppercase tracking-[0.08em] text-[#695951]">
              {food.subCategory || food.cat}
              {food.nutrition?.calories ? ` · ${food.nutrition.calories} kcal` : ''}
            </span>
            {food.rating && (
              <span className="inline-flex items-center gap-1 text-[#241914] font-bold tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#F5B041] text-[#F5B041]" />
                {food.rating.toFixed(1)}
              </span>
            )}
          </div>

          <h3 className="font-editorial text-[22px] font-bold text-[#241914] group-hover:text-[#6E1A14] transition-colors leading-tight line-clamp-1">
            {food.name}
          </h3>

          <p className="text-xs text-[#695951] leading-relaxed line-clamp-2 min-h-[38px]">
            {food.desc}
          </p>
        </div>
      </div>

      {/* Separated Price & Quick Action Area */}
      <div className="px-5 pb-4 pt-3 flex items-center justify-between gap-3 border-t border-[#E8DDD4] bg-[#FDF9F5]/75">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[18px] font-bold text-[#C84B24] tabular-nums">
              {formatVND(isWednesdayDeal ? discountedPrice : food.price)}
            </span>
            {isWednesdayDeal && (
              <span className="text-xs text-[#695951] line-through tabular-nums">
                {formatVND(food.price)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenDetail && (
            <button
              type="button"
              onClick={() => onOpenDetail(food)}
              className="px-3.5 py-2 rounded-full border border-[#E3D5C8] bg-[#FFFDF9] hover:border-[#6E1A14] hover:bg-[#FFF6EB] text-[11px] font-semibold text-[#241914] transition-colors cursor-pointer whitespace-nowrap"
            >
              Chi tiết
            </button>
          )}
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(food)}
            aria-label={`Thêm ${food.name} vào giỏ`}
            className={`h-9 px-3 rounded-full disabled:opacity-40 active:scale-95 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 text-xs font-bold shadow-xs ${
              isSelected
                ? 'bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE]'
                : 'bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Thêm</span>
          </button>
        </div>
      </div>
    </article>
  );
};
