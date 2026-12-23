import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, Tag, ArrowRight, Check } from 'lucide-react';
import type { CartItem, Voucher } from '../types';
import {
  checkVoucherEligibility,
  formatCustomizationsSummary,
  formatVND,
} from '../data/initialData';
import { resolveDishImage } from '../data/assets';

interface SmartCartDrawerProps {
  open: boolean;
  cart: CartItem[];
  vouchers: Voucher[];
  appliedVoucher: Voucher | null;
  customerPastOrdersCount: number;
  activeDay: string;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onApplyVoucher: (voucher: Voucher | null) => void;
  onProceedToCheckout: () => void;
  onNavigateMenu: () => void;
  onToast: (msg: string) => void;
}

export const SmartCartDrawer: React.FC<SmartCartDrawerProps> = ({
  open,
  cart,
  vouchers,
  appliedVoucher,
  customerPastOrdersCount,
  activeDay,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyVoucher,
  onProceedToCheckout,
  onNavigateMenu,
  onToast,
}) => {
  const [voucherCode, setVoucherCode] = useState(appliedVoucher?.code || '');

  if (!open) return null;

  const subtotal = cart.reduce((sum, i) => sum + (i.unitPrice ?? i.price) * i.qty, 0);
  const voucherResult = appliedVoucher
    ? checkVoucherEligibility(appliedVoucher, cart, customerPastOrdersCount, activeDay)
    : { eligible: false, discount: 0 };
  const discount = voucherResult.eligible ? voucherResult.discount : 0;
  const total = Math.max(0, subtotal - discount);

  const handleApply = () => {
    const clean = voucherCode.trim().toUpperCase();
    if (!clean) return;
    const found = vouchers.find((v) => v.code.toUpperCase() === clean);
    if (!found) {
      onToast(`Mã "${clean}" không hợp lệ`);
      return;
    }
    const elig = checkVoucherEligibility(found, cart, customerPastOrdersCount, activeDay);
    if (!elig.eligible) {
      onToast(elig.reason || 'Chưa đủ điều kiện áp dụng mã này');
      return;
    }
    onApplyVoucher(found);
    onToast(`Đã áp dụng mã ${found.code} (-${formatVND(elig.discount)})`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#241914]/65 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FDF9F5] h-full flex flex-col border-l border-[#E3D5C8] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] border-b border-[#3E0C09] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#340907]/90 border border-[#F5B041]/45 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-[#F5B041]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#FFF8EE]">Giỏ hàng thông minh</h2>
              <p className="text-[11px] text-[#F5DDD0] tabular-nums">
                {cart.reduce((s, i) => s + i.qty, 0)} phần cơm đã chọn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng giỏ hàng"
            className="w-9 h-9 rounded-xl border border-[#F5B041]/40 bg-[#340907]/85 flex items-center justify-center text-[#FFF8EE] hover:bg-[#5A1410] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF6EB] border border-[#F5B041]/60 text-[#6E1A14] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-editorial text-xl font-semibold text-[#241914]">
                Giỏ hàng đang trống
              </h3>
              <p className="text-xs text-[#695951] max-w-xs mx-auto">
                Khám phá thực đơn TỚI CHƯA và chọn những món ăn nóng hổi cho bữa trưa sắp tới.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateMenu();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#C84B24] text-[#FFF8EE] text-xs font-semibold hover:bg-[#AD3E1B] transition-colors cursor-pointer"
              >
                Xem thực đơn ngay
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const key = item.cartItemKey || String(item.id);
              const unit = item.unitPrice ?? item.price;
              const summary = formatCustomizationsSummary(item.customizations);
              return (
                <div
                  key={key}
                  className="bg-[#FFFDF9] rounded-[16px] p-3.5 border border-[#E3D5C8] shadow-xs flex gap-3"
                >
                  <img
                    src={resolveDishImage(item.id, item.imageUrl)}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E3D5C8]"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-semibold text-[#241914] leading-snug line-clamp-1">
                        {item.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(key)}
                        aria-label={`Xóa ${item.name}`}
                        className="text-[#695951] hover:text-[#C84B24] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {summary && (
                      <p className="text-[11px] text-[#695951] line-clamp-2 bg-[#FFF6EB] px-2 py-1 rounded-lg border border-[#E8DDD4]">
                        {summary}
                      </p>
                    )}

                    <div className="text-[11px] text-[#695951] tabular-nums">
                      Giao: {item.deliveryDay || activeDay}
                      {item.deliveryTime ? ` · ${item.deliveryTime}` : ''}
                    </div>

                    <div className="pt-1 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 bg-[#FDF9F5] border border-[#E3D5C8] rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(key, -1)}
                          className="w-6 h-6 flex items-center justify-center text-[#241914] hover:text-[#C84B24] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold text-[#241914] tabular-nums w-4 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(key, 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#241914] hover:text-[#C84B24] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-[#C84B24] tabular-nums">
                        {formatVND(unit * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E3D5C8] bg-[#FFFDF9] space-y-4">
            {/* Voucher input */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#695951] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Mã voucher (VD: TRUANGON)"
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs font-medium text-[#241914] uppercase outline-none focus:border-[#6E1A14]"
                />
              </div>
              <button
                type="button"
                onClick={handleApply}
                className="px-4 py-2 rounded-xl border border-[#6E1A14] text-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                Áp dụng
              </button>
            </div>

            {appliedVoucher && voucherResult.eligible && (
              <div className="flex items-center justify-between text-xs text-[#6E1A14] bg-[#FFF6EB] border border-[#F5B041] px-3 py-2 rounded-xl">
                <span className="flex items-center gap-1.5 font-medium">
                  <Check className="w-3.5 h-3.5 text-[#C84B24]" />
                  Mã {appliedVoucher.code}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#C84B24] tabular-nums">
                    -{formatVND(discount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyVoucher(null);
                      setVoucherCode('');
                    }}
                    className="text-[#C84B24] underline cursor-pointer"
                  >
                    Gỡ
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#695951]">
                <span>Tạm tính</span>
                <span className="tabular-nums font-medium text-[#241914]">{formatVND(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#6E1A14]">
                  <span>Giảm giá voucher</span>
                  <span className="tabular-nums font-semibold">-{formatVND(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold text-[#241914] pt-2 border-t border-[#E8DDD4]">
                <span>Ước tính thanh toán</span>
                <span className="text-base text-[#C84B24] tabular-nums">{formatVND(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="w-full py-3.5 px-5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <span>Tiến hành thanh toán</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
