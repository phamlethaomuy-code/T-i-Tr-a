import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import type { CartItem, Customer, Order, PageId, UserPackage, Voucher } from '../types';
import {
  calculateShipping,
  checkVoucherEligibility,
  DELIVERY_SLOTS,
  formatCustomizationsSummary,
  formatVND,
  FREE_SHIPPING_DISTRICTS,
  getDayOptions,
} from '../data/initialData';
import { api } from '../services/api';

interface CheckoutViewProps {
  cart: CartItem[];
  vouchers: Voucher[];
  appliedVoucher: Voucher | null;
  activeCustomer: Customer | null;
  packages: UserPackage[];
  orders: Order[];
  activeDay: string;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onApplyVoucher: (v: Voucher | null) => void;
  onOrderCreated: (order: Order, updatedPackage?: UserPackage, updatedCustomer?: Customer | null) => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}

// Deterministic inline SVG QR graphic (no external image host dependency)
const InlineQrGraphic: React.FC<{ value: string }> = ({ value }) => {
  const size = 21;
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = inBottomLeft ? r - (size - 7) : r;
        const lc = inTopRight ? c - (size - 7) : c;
        const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const center = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        cells.push(border || center);
      } else {
        const seed = (hash ^ (r * 31 + c * 17)) >>> 0;
        cells.push(seed % 3 === 0);
      }
    }
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-40 h-40 bg-white p-2 rounded-xl border border-[#E3D5C8]">
      {cells.map((on, idx) =>
        on ? (
          <rect
            key={idx}
            x={idx % size}
            y={Math.floor(idx / size)}
            width={1}
            height={1}
            fill="#6E1A14"
          />
        ) : null
      )}
    </svg>
  );
};

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  cart,
  vouchers,
  appliedVoucher,
  activeCustomer,
  packages,
  orders,
  activeDay,
  onUpdateQty,
  onRemoveItem,
  onApplyVoucher,
  onOrderCreated,
  onNavigate,
  onToast,
}) => {
  const dayOptions = getDayOptions(7);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Delivery
  const [customerName, setCustomerName] = useState(activeCustomer?.name || '');
  const [customerPhone, setCustomerPhone] = useState(activeCustomer?.phone || '');
  const [address, setAddress] = useState(activeCustomer?.address || '');
  const [useDay, setUseDay] = useState(activeDay || dayOptions[0].value);
  const [deliveryTime, setDeliveryTime] = useState('10:30 – 11:00');
  const [note, setNote] = useState('');

  // Step 2: Payment & Voucher
  const userPackages = activeCustomer
    ? packages.filter((p) => p.customerId === activeCustomer.id && p.balance > 0)
    : [];
  const hasUsablePackage = userPackages.length > 0;
  const [paymentMethod, setPaymentMethod] = useState<string>(
    hasUsablePackage ? 'Sử dụng gói suất ăn' : 'Thanh toán khi nhận hàng (COD)'
  );
  const [voucherInput, setVoucherInput] = useState(appliedVoucher?.code || '');
  const [submitting, setSubmitting] = useState(false);

  // Online Payment Confirmation Modal (only confirmed when transaction reference is submitted)
  const [pendingOnlineOrder, setPendingOnlineOrder] = useState<Order | null>(null);
  const [txRefCode, setTxRefCode] = useState('');
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  useEffect(() => {
    if (activeCustomer) {
      if (!customerName) setCustomerName(activeCustomer.name || '');
      if (!customerPhone) setCustomerPhone(activeCustomer.phone || '');
      if (!address && activeCustomer.address) setAddress(activeCustomer.address);
    }
  }, [activeCustomer]);

  const customerPastOrdersCount = activeCustomer
    ? orders.filter((o) => o.customerId === activeCustomer.id && o.status !== 'Đã hủy').length
    : 0;

  const rawSubtotal = cart.reduce((sum, item) => sum + (item.unitPrice ?? item.price) * item.qty, 0);
  const isPackagePayment = paymentMethod === 'Sử dụng gói suất ăn';
  const packageDiscount = isPackagePayment ? Math.round(rawSubtotal * 0.2) : 0;

  const voucherCheck = appliedVoucher
    ? checkVoucherEligibility(appliedVoucher, cart, customerPastOrdersCount, useDay)
    : { eligible: false, discount: 0 };
  const voucherDiscount = appliedVoucher && voucherCheck.eligible ? voucherCheck.discount : 0;

  const totalDiscount = packageDiscount + voucherDiscount;
  const foodTotal = Math.max(0, rawSubtotal - totalDiscount);
  const shippingFee =
    activeCustomer?.tier === 'Platinum' ? 0 : rawSubtotal > 0 ? calculateShipping(address) : 0;
  const grandTotal = foodTotal + shippingFee;

  const isFreeShip =
    activeCustomer?.tier === 'Platinum' ||
    (address.trim().length > 0 &&
      FREE_SHIPPING_DISTRICTS.some((d) => address.toLowerCase().includes(d)));

  const handleApplyVoucherCode = (codeStr?: string) => {
    const clean = (codeStr || voucherInput).trim().toUpperCase();
    if (!clean) {
      onToast('Vui lòng nhập mã giảm giá');
      return;
    }
    const found = vouchers.find((v) => v.code.toUpperCase() === clean);
    if (!found) {
      onToast(`Mã giảm giá "${clean}" không tồn tại`);
      return;
    }
    const elig = checkVoucherEligibility(found, cart, customerPastOrdersCount, useDay);
    if (!elig.eligible) {
      onToast(elig.reason || 'Đơn hàng chưa đủ điều kiện');
      return;
    }
    onApplyVoucher(found);
    setVoucherInput(clean);
    onToast(`Áp dụng mã ${found.code} thành công (-${formatVND(elig.discount)})`);
  };

  const handlePlaceOrderSubmit = async () => {
    if (!cart.length) {
      onToast('Giỏ hàng chưa có món');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        name: customerName.trim(),
        phone: customerPhone.trim(),
        address: address.trim(),
        day: useDay,
        time: deliveryTime,
        note: note.trim(),
        payment: paymentMethod,
        items: cart,
        voucherCode: appliedVoucher?.code || null,
        paymentConfirmed: false,
      });

      onOrderCreated(res.order, res.updatedPackage, res.customer);

      if (
        paymentMethod.includes('VietQR') ||
        paymentMethod.includes('Ví') ||
        paymentMethod.includes('Chuyển khoản')
      ) {
        setPendingOnlineOrder(res.order);
      } else {
        onToast(`Đặt đơn #${res.order.id} thành công!`);
        onNavigate('orders');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể tạo đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmOnlinePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOnlineOrder) return;
    setConfirmingPayment(true);
    try {
      const res = await api.confirmOrderPayment(pendingOnlineOrder.id, txRefCode);
      onOrderCreated(res.order, undefined, res.customer);
      setPendingOnlineOrder(null);
      setTxRefCode('');
      onToast(`Đã xác nhận thanh toán cho đơn #${res.order.id}!`);
      onNavigate('orders');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Mã giao dịch chưa hợp lệ.');
    } finally {
      setConfirmingPayment(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + 3-Step Indicator */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-md">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5B041] mb-1">
            Thanh toán đơn hàng
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE]">
            Hoàn tất bữa trưa của bạn
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {[
            { num: 1 as const, label: '1. Giao hàng' },
            { num: 2 as const, label: '2. Thanh toán' },
            { num: 3 as const, label: '3. Xác nhận' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < step || (s.num === 2 && customerName && customerPhone && address)) {
                  setStep(s.num);
                }
              }}
              className={`px-3.5 py-2 rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                step === s.num
                  ? 'bg-[#F5B041] text-[#241914] border-[#F5B041] font-semibold'
                  : step > s.num
                  ? 'bg-[#5A1410] text-[#FFF8EE] border-[#F5B041]/55'
                  : 'bg-[#340907]/90 text-[#F5DDD0] border-[#F5B041]/30'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_0.9fr] gap-6 items-start">
        {/* Left: Step Forms */}
        <div className="space-y-6">
          {step === 1 && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-3">
                <div className="flex items-center gap-2 font-semibold text-base text-[#241914]">
                  <MapPin className="w-5 h-5 text-[#6E1A14]" />
                  <span>Bước 1: Thông tin giao hàng</span>
                </div>
              </div>

              {/* Saved Address Quick Picker */}
              {activeCustomer?.savedAddresses && activeCustomer.savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#695951]">Chọn từ sổ địa chỉ:</div>
                  <div className="flex flex-wrap gap-2">
                    {activeCustomer.savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(addr.recipientName);
                          setCustomerPhone(addr.phone);
                          setAddress(addr.address);
                        }}
                        className={`px-3 py-2 rounded-xl border text-xs text-left cursor-pointer transition-colors ${
                          address === addr.address
                            ? 'border-[#F5B041] bg-[#FFF6EB] text-[#6E1A14] font-semibold'
                            : 'border-[#E3D5C8] bg-[#FDF9F5] text-[#241914]'
                        }`}
                      >
                        {addr.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#241914] mb-1.5">
                    Tên người nhận *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#241914] mb-1.5">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#241914]">
                    Địa chỉ giao hàng *
                  </label>
                  {address && (
                    <span className={`text-xs font-medium ${isFreeShip ? 'text-[#6E1A14]' : 'text-[#C84B24]'}`}>
                      {isFreeShip ? 'Miễn phí giao hàng' : 'Phí giao 15.000 ₫'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Số tầng, tòa nhà, tên đường, phường, quận..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                />
                <p className="text-[11px] text-[#695951] mt-1">
                  Miễn phí giao hàng tại Quận 1, 2, 3, 4, 5, 10, 12, Bình Thạnh, Thủ Đức, Gò Vấp, Tân Bình, Tân Phú.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#241914] flex items-center gap-1.5 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#6E1A14]" />
                    <span>Ngày nhận cơm</span>
                  </label>
                  <select
                    value={useDay}
                    onChange={(e) => setUseDay(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
                  >
                    {dayOptions.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label} ({d.value})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#241914] flex items-center gap-1.5 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#6E1A14]" />
                    <span>Khung giờ giao</span>
                  </label>
                  <select
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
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
                <label className="block text-xs font-medium text-[#241914] mb-1.5">
                  Ghi chú giao hàng
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Gửi lễ tân sảnh A, gọi trước 5 phút..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                />
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  if (!customerName.trim() || !customerPhone.trim() || !address.trim()) {
                    onToast('Vui lòng điền họ tên, số điện thoại và địa chỉ giao hàng');
                    return;
                  }
                  setStep(2);
                }}
                className="w-full py-3.5 px-5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Tiếp tục: Phương thức thanh toán</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-3">
                <div className="flex items-center gap-2 font-semibold text-base text-[#241914]">
                  <CreditCard className="w-5 h-5 text-[#6E1A14]" />
                  <span>Bước 2: Thanh toán & Mã giảm giá</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-[#6E1A14] hover:underline cursor-pointer"
                >
                  ← Sửa giao hàng
                </button>
              </div>

              {/* Vouchers */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#241914] flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-[#C84B24]" />
                  <span>Mã giảm giá</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã voucher..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-sm text-[#241914] uppercase font-medium outline-none focus:border-[#6E1A14]"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyVoucherCode()}
                    className="px-4 py-2.5 rounded-xl bg-[#6E1A14] text-[#FFF8EE] text-xs font-medium hover:bg-[#5A1410] cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {vouchers.map((v) => {
                    const elig = checkVoucherEligibility(v, cart, customerPastOrdersCount, useDay);
                    const active = appliedVoucher?.id === v.id;
                    return (
                      <div
                        key={v.id}
                        className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#F5B041] bg-[#FFF6EB]'
                            : 'border-[#E3D5C8] bg-[#FDF9F5]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#241914] truncate">{v.code}</div>
                          <div className="text-[11px] text-[#695951] truncate">{v.title}</div>
                        </div>
                        {active ? (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyVoucher(null);
                              setVoucherInput('');
                            }}
                            className="text-[#C84B24] font-medium cursor-pointer shrink-0"
                          >
                            Gỡ
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!elig.eligible}
                            onClick={() => handleApplyVoucherCode(v.code)}
                            className="px-2.5 py-1 rounded-lg bg-[#FFFDF9] border border-[#E3D5C8] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#6E1A14] font-medium cursor-pointer shrink-0"
                          >
                            Dùng
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#241914]">Chọn phương thức thanh toán</div>
                {[
                  {
                    id: 'Thanh toán khi nhận hàng (COD)',
                    title: 'Tiền mặt khi nhận hàng (COD)',
                    desc: 'Thanh toán trực tiếp cho tài xế khi nhận hộp cơm.',
                  },
                  {
                    id: 'Chuyển khoản VietQR',
                    title: 'Chuyển khoản ngân hàng VietQR',
                    desc: 'Quét mã QR và nhập mã tham chiếu giao dịch để xác nhận đơn.',
                  },
                  {
                    id: 'Ví điện tử MoMo / ZaloPay',
                    title: 'Ví điện tử MoMo / ZaloPay',
                    desc: 'Chuyển nhanh qua ví và xác nhận mã giao dịch.',
                  },
                  {
                    id: 'Sử dụng gói suất ăn',
                    title: 'Thẻ ăn thành viên Tới Chưa (-20% tiền món)',
                    desc: activeCustomer
                      ? hasUsablePackage
                        ? `Khả dụng ${userPackages.length} thẻ (${formatVND(userPackages[0].balance)} còn lại)`
                        : 'Bạn chưa có gói suất ăn còn số dư.'
                      : 'Đăng nhập để thanh toán bằng thẻ ăn thành viên.',
                  },
                ].map((m) => {
                  const selected = paymentMethod === m.id;
                  const disabled = m.id === 'Sử dụng gói suất ăn' && !hasUsablePackage;
                  return (
                    <label
                      key={m.id}
                      className={`block p-3.5 rounded-xl border transition-colors ${
                        disabled ? 'bg-[#FDF9F5] border-[#E8DDD4] text-[#695951] cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        selected
                          ? 'border-[#F5B041] bg-[#FFF6EB] ring-1 ring-[#F5B041]/50'
                          : !disabled
                          ? 'border-[#E3D5C8] bg-[#FDF9F5] hover:border-[#6E1A14]/45'
                          : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          disabled={disabled}
                          checked={selected}
                          onChange={() => setPaymentMethod(m.id)}
                          className="mt-1 accent-[#C84B24]"
                        />
                        <div>
                          <div className={`text-sm font-semibold ${disabled ? 'text-[#695951]' : 'text-[#241914]'}`}>
                            {m.title}
                          </div>
                          <div className="text-xs text-[#695951] mt-0.5">{m.desc}</div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-3.5 rounded-xl border border-[#E3D5C8] text-sm font-medium text-[#241914] hover:bg-[#FFF6EB] cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 py-3.5 px-5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Tiếp tục: Kiểm tra & Xác nhận</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-3">
                <div className="flex items-center gap-2 font-semibold text-base text-[#241914]">
                  <Check className="w-5 h-5 text-[#6E1A14]" />
                  <span>Bước 3: Xác nhận đặt hàng</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-[#6E1A14] hover:underline cursor-pointer"
                >
                  ← Thay đổi thanh toán
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] space-y-1">
                  <div className="font-semibold text-[#695951]">Thông tin nhận hàng</div>
                  <div className="text-sm font-semibold text-[#241914]">
                    {customerName} · {customerPhone}
                  </div>
                  <div className="text-[#241914]">{address}</div>
                  <div className="text-[#6E1A14] font-medium pt-1">
                    {useDay} · {deliveryTime}
                  </div>
                  {note && <div className="text-[#695951]">Ghi chú: {note}</div>}
                </div>

                <div className="p-4 rounded-xl bg-[#FFF6EB] border border-[#F5B041] space-y-1">
                  <div className="font-semibold text-[#695951]">Thanh toán</div>
                  <div className="text-sm font-semibold text-[#241914]">{paymentMethod}</div>
                  {appliedVoucher && voucherCheck.eligible && (
                    <div className="text-[#6E1A14]">Mã áp dụng: {appliedVoucher.code}</div>
                  )}
                  <div className="text-lg font-semibold text-[#C84B24] pt-1 tabular-nums">
                    Tổng cộng: {formatVND(grandTotal)}
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-3.5 rounded-xl border border-[#E3D5C8] text-sm font-medium text-[#241914] hover:bg-[#FFF6EB] cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  disabled={submitting || cart.length === 0}
                  onClick={handlePlaceOrderSubmit}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{submitting ? 'Đang gửi đơn...' : 'Xác nhận đặt cơm'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Order Summary */}
        <aside className="sticky top-24 bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-3">
            <h3 className="font-semibold text-base text-[#241914] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#6E1A14]" />
              <span>Chi tiết giỏ hàng</span>
            </h3>
            <span className="text-xs text-[#695951] tabular-nums">
              {cart.reduce((a, b) => a + b.qty, 0)} phần
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#695951]">Giỏ hàng chưa có món ăn nào.</p>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="px-4 py-2 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-medium cursor-pointer"
              >
                Chọn món ngay
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="divide-y divide-[#E8DDD4] max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => {
                  const key = item.cartItemKey || String(item.id);
                  const unit = item.unitPrice ?? item.price;
                  const summary = formatCustomizationsSummary(item.customizations);
                  return (
                    <div key={key} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-[#241914] truncate">
                          {item.name}
                        </div>
                        {summary && (
                          <div className="text-[11px] text-[#695951] mt-0.5">{summary}</div>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(key, -1)}
                            className="w-6 h-6 rounded-lg bg-[#FDF9F5] border border-[#E3D5C8] text-[#241914] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums w-4 text-center text-[#241914]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(key, 1)}
                            className="w-6 h-6 rounded-lg bg-[#FDF9F5] border border-[#E3D5C8] text-[#241914] flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(key)}
                            className="ml-1 text-[#695951] hover:text-[#C84B24] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-[#C84B24] tabular-nums shrink-0">
                        {formatVND(unit * item.qty)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E8DDD4] space-y-2 text-xs">
                <div className="flex justify-between text-[#695951]">
                  <span>Tạm tính</span>
                  <span className="tabular-nums font-medium text-[#241914]">
                    {formatVND(rawSubtotal)}
                  </span>
                </div>
                {packageDiscount > 0 && (
                  <div className="flex justify-between text-[#6E1A14] font-medium">
                    <span>Giảm thẻ thành viên (-20%)</span>
                    <span className="tabular-nums">-{formatVND(packageDiscount)}</span>
                  </div>
                )}
                {voucherDiscount > 0 && appliedVoucher && (
                  <div className="flex justify-between text-[#C84B24] font-medium">
                    <span>Voucher {appliedVoucher.code}</span>
                    <span className="tabular-nums">-{formatVND(voucherDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#695951]">
                  <span>Phí giao hàng</span>
                  <span className="tabular-nums font-medium text-[#6E1A14]">
                    {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#241914] pt-2 border-t border-[#E3D5C8]">
                  <span>Tổng thanh toán</span>
                  <span className="text-[#C84B24] tabular-nums">{formatVND(grandTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="w-full py-2.5 rounded-xl border border-[#E3D5C8] text-xs font-medium text-[#695951] hover:text-[#241914] hover:bg-[#FFF6EB] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Chọn thêm món</span>
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Explicit Payment Verification Modal (No fake auto-success) */}
      {pendingOnlineOrder && (
        <div className="fixed inset-0 z-50 bg-[#241914]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmOnlinePayment}
            className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 max-w-md w-full border border-[#E3D5C8] shadow-2xl space-y-5 text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FFF6EB] border border-[#F5B041] text-[#6E1A14] flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
                Chuyển khoản đơn #{pendingOnlineOrder.id}
              </h3>
              <p className="text-xs text-[#695951] mt-1">
                Số tiền: <strong className="text-[#C84B24] text-sm tabular-nums">{formatVND(pendingOnlineOrder.total)}</strong>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FDF9F5] border border-[#E3D5C8] flex flex-col items-center gap-2">
              <InlineQrGraphic
                value={`TOICHUA|${pendingOnlineOrder.id}|${pendingOnlineOrder.total}`}
              />
              <div className="text-xs font-medium text-[#241914]">
                Nội dung CK: <code>TOICHUA {pendingOnlineOrder.id}</code>
              </div>
            </div>

            <div className="text-left space-y-1.5">
              <label className="block text-xs font-medium text-[#241914]">
                Nhập mã tham chiếu giao dịch ngân hàng / ví (tối thiểu 4 ký tự) *
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={txRefCode}
                onChange={(e) => setTxRefCode(e.target.value)}
                placeholder="VD: FT263281994"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPendingOnlineOrder(null);
                  onToast('Đơn đã lưu ở trạng thái Chờ xác nhận giao dịch.');
                  onNavigate('orders');
                }}
                className="px-4 py-3 rounded-xl border border-[#E3D5C8] text-xs font-medium text-[#695951] hover:text-[#241914] cursor-pointer"
              >
                Thanh toán sau
              </button>
              <button
                type="submit"
                disabled={confirmingPayment}
                className="flex-1 py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {confirmingPayment ? 'Đang xác thực...' : 'Gửi mã xác nhận giao dịch'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
