import React, { useState } from 'react';
import type {
  Customer,
  LoyaltyTier,
  PackageCatalogItem,
  PageId,
  PointHistoryEntry,
  UserPackage,
  Voucher,
} from '../types';
import { formatVND, LOYALTY_TIERS, REDEEMABLE_REWARDS } from '../data/initialData';
import { resolveDishImage } from '../data/assets';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  ShieldCheck,
  Ticket,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';

interface MemberViewProps {
  catalog: PackageCatalogItem[];
  packages: UserPackage[];
  activeCustomer: Customer | null;
  pointHistory: PointHistoryEntry[];
  personalVouchers: Voucher[];
  onBuyPackageSuccess: (pkg: UserPackage, updatedCustomer: Customer) => void;
  onLoyaltyRedeemed: (voucher: Voucher, updatedCustomer: Customer, history: PointHistoryEntry[]) => void;
  onNavigate: (page: PageId) => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}

export const MemberView: React.FC<MemberViewProps> = ({
  catalog,
  packages,
  activeCustomer,
  pointHistory,
  personalVouchers,
  onBuyPackageSuccess,
  onLoyaltyRedeemed,
  onNavigate,
  onOpenAuth,
  onToast,
}) => {
  const [confirmPkg, setConfirmPkg] = useState<PackageCatalogItem | null>(null);
  const [paymentChecked, setPaymentChecked] = useState(false);
  const [buying, setBuying] = useState(false);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const userPackages = activeCustomer
    ? packages.filter((p) => p.customerId === activeCustomer.id)
    : [];

  const points = activeCustomer?.points ?? 0;
  const currentTier: LoyaltyTier = activeCustomer?.tier || 'Member';
  const currentTierIdx = LOYALTY_TIERS.findIndex((t) => t.tier === currentTier);
  const currentTierMeta = LOYALTY_TIERS[Math.max(0, currentTierIdx)];
  const nextTierMeta =
    currentTierIdx >= 0 && currentTierIdx < LOYALTY_TIERS.length - 1
      ? LOYALTY_TIERS[currentTierIdx + 1]
      : null;

  const progressPercent = nextTierMeta
    ? Math.min(
        100,
        Math.max(
          4,
          Math.round(
            ((points - currentTierMeta.minPoints) /
              Math.max(1, nextTierMeta.minPoints - currentTierMeta.minPoints)) *
              100
          )
        )
      )
    : 100;

  const handleConfirmPurchase = async () => {
    if (!confirmPkg) return;
    if (!activeCustomer) {
      onOpenAuth();
      return;
    }
    if (!paymentChecked) {
      onToast('Vui lòng xác nhận đã hoàn tất thanh toán gói suất ăn.');
      return;
    }
    setBuying(true);
    try {
      const res = await api.buyPackage(confirmPkg.id, true);
      onBuyPackageSuccess(res.package, res.customer);
      onToast(`Đã kích hoạt ${confirmPkg.title} cho mã ${activeCustomer.memberCode}!`);
      setConfirmPkg(null);
      setPaymentChecked(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể kích hoạt gói suất ăn');
    } finally {
      setBuying(false);
    }
  };

  const handleRedeem = async (rewardId: string) => {
    if (!activeCustomer) {
      onOpenAuth();
      return;
    }
    setRedeemingId(rewardId);
    try {
      const res = await api.redeemLoyalty(rewardId);
      onLoyaltyRedeemed(res.voucher, res.customer, res.pointHistory);
      onToast(`Đổi thành công voucher ${res.voucher.code}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể đổi điểm thưởng');
    } finally {
      setRedeemingId(null);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    onToast(`Đã sao chép mã ${code}`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Luxury Membership Hero */}
      <section className="rounded-[24px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-7 sm:p-10 border border-[#3E0C09] shadow-[0_16px_40px_rgba(62,12,9,0.22)]">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
          <div className="space-y-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5B041]">
              TỚI CHƯA LOYALTY & MEAL PACKAGES
            </span>
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight text-[#FFF8EE]">
              Đặc quyền Hội viên & Gói Suất Ăn
            </h1>
            <p className="text-sm text-[#F5DDD0] leading-relaxed max-w-2xl">
              Tích điểm tự động trên mỗi bữa trưa, nâng hạng từ Member lên Platinum để nhân đôi điểm thưởng, nhận quà sinh nhật và tiết kiệm 20% với thẻ ăn trả trước.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#F5B041]">
              <span>Chiết khấu 20% mỗi suất</span>
              <span>·</span>
              <span>Hoàn suất khi hủy trước 07:00</span>
              <span>·</span>
              <span>Đổi điểm lấy voucher cá nhân</span>
            </div>
          </div>

          {/* Personal Loyalty Card */}
          <div className="rounded-2xl bg-[#340907]/90 border border-[#F5B041]/40 p-6 space-y-4">
            {activeCustomer ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.14em] text-[#F5B041] font-semibold">
                      Hạng thành viên
                    </div>
                    <div className="font-editorial text-2xl font-semibold text-[#FFF8EE] mt-0.5 flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#F5B041]" />
                      <span>{currentTier}</span>
                      <span className="text-xs font-sans font-normal text-[#F5DDD0]">
                        · {currentTierMeta.label}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#F5DDD0]">Điểm hiện có</div>
                    <div className="text-2xl font-semibold text-[#F5B041] tabular-nums">
                      {points.toLocaleString('vi-VN')} điểm
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-[#FFF8EE]/15 overflow-hidden">
                    <div
                      className="h-full bg-[#F5B041] rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-[#F5DDD0]">
                    <span>Mã: {activeCustomer.memberCode}</span>
                    {nextTierMeta ? (
                      <span>
                        Còn{' '}
                        <strong className="text-[#FFF8EE] tabular-nums">
                          {Math.max(0, nextTierMeta.minPoints - points)}
                        </strong>{' '}
                        điểm lên {nextTierMeta.tier}
                      </span>
                    ) : (
                      <span className="text-[#F5B041]">Đã đạt hạng cao nhất</span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F5B041]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5DDD0]">
                  <span className="flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#F5B041]" />
                    <span>
                      Sinh nhật: {activeCustomer.birthday || 'Chưa cập nhật (cài đặt trong Hồ sơ)'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('account')}
                    className="text-[#F5B041] hover:text-[#FFF8EE] font-medium underline cursor-pointer"
                  >
                    Hồ sơ cá nhân
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-4 space-y-3">
                <Award className="w-8 h-8 text-[#F5B041] mx-auto" />
                <div className="font-editorial text-xl font-semibold text-[#FFF8EE]">
                  Tham gia Hội viên Tới Chưa
                </div>
                <p className="text-xs text-[#F5DDD0]">
                  Đăng nhập để xem hạng thẻ, điểm tích lũy và đổi voucher độc quyền.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Đăng nhập / Đăng ký ngay
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Loyalty Tiers Overview */}
      <section className="space-y-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C84B24]">
            CHƯƠNG TRÌNH HẠNG THÀNH VIÊN
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#241914] mt-1">
            Quyền lợi theo từng cấp bậc
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LOYALTY_TIERS.map((tier) => {
            const isCurrent = activeCustomer && currentTier === tier.tier;
            return (
              <div
                key={tier.tier}
                className={`rounded-2xl p-5 border transition-colors flex flex-col justify-between ${
                  isCurrent
                    ? 'bg-[#FFF6EB] border-[#F5B041] ring-2 ring-[#F5B041]/40 shadow-sm'
                    : 'bg-[#FFFDF9] border-[#E3D5C8]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-xl font-semibold text-[#241914]">
                      {tier.tier}
                    </span>
                    <span className="text-xs font-semibold text-[#695951] tabular-nums">
                      Từ {tier.minPoints} đ
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#C84B24]">
                    {isCurrent ? 'Hạng hiện tại của bạn' : tier.label}
                  </div>
                  <ul className="space-y-2 text-xs text-[#695951] pt-1 border-t border-[#E3D5C8]">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#6E1A14] shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Redeem Points & Personal Vouchers + Point Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
        {/* Redeem Rewards */}
        <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-7 border border-[#E3D5C8] space-y-5 shadow-xs">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C84B24]">
              ĐỔI ĐIỂM LẤY ƯU ĐÃI
            </span>
            <h3 className="font-editorial text-2xl font-semibold text-[#241914] mt-1">
              Đổi điểm thành Voucher
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {REDEEMABLE_REWARDS.map((rw) => {
              const canAfford = activeCustomer && points >= rw.pointsCost;
              return (
                <div
                  key={rw.id}
                  className="rounded-2xl p-4 bg-[#FDF9F5] border border-[#E3D5C8] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#C84B24] tabular-nums">
                      {rw.pointsCost} điểm
                    </div>
                    <div className="font-semibold text-sm text-[#241914]">{rw.title}</div>
                    <div className="text-xs text-[#695951]">
                      Áp dụng cho đơn từ {formatVND(rw.minOrder)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!activeCustomer || !canAfford || redeemingId === rw.id}
                    onClick={() => handleRedeem(rw.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      !activeCustomer || !canAfford
                        ? 'bg-[#E3D5C8] text-[#695951] cursor-not-allowed'
                        : 'bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE]'
                    }`}
                  >
                    {redeemingId === rw.id
                      ? 'Đang đổi...'
                      : !activeCustomer
                      ? 'Cần đăng nhập'
                      : canAfford
                      ? 'Đổi ngay'
                      : 'Chưa đủ điểm'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Personal Redeemed Vouchers */}
          {activeCustomer && personalVouchers.length > 0 && (
            <div className="pt-4 border-t border-[#E3D5C8] space-y-3">
              <h4 className="text-sm font-semibold text-[#241914]">
                Voucher cá nhân của bạn ({personalVouchers.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personalVouchers.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-xl bg-[#FFF6EB] border border-[#F5B041] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-mono font-semibold text-sm text-[#6E1A14]">{v.code}</div>
                      <div className="text-xs text-[#695951] mt-0.5">{v.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(v.code)}
                      className="px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#E3D5C8] hover:bg-[#FDF9F5] text-xs font-medium text-[#241914] flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedCode === v.code ? (
                        <Check className="w-3.5 h-3.5 text-[#C84B24]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode === v.code ? 'Đã chép' : 'Chép mã'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Point History Ledger */}
        <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-7 border border-[#E3D5C8] space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
              Lịch sử tích & đổi điểm
            </h3>
            {activeCustomer && (
              <span className="text-xs text-[#695951] tabular-nums">
                {pointHistory.length} giao dịch
              </span>
            )}
          </div>

          {!activeCustomer ? (
            <p className="text-xs text-[#695951] py-6 text-center">
              Đăng nhập để xem lịch sử biến động điểm thưởng của bạn.
            </p>
          ) : pointHistory.length === 0 ? (
            <p className="text-xs text-[#695951] py-6 text-center">
              Chưa có lịch sử tích điểm. Đặt bữa trưa đầu tiên để nhận điểm thưởng.
            </p>
          ) : (
            <div className="divide-y divide-[#E8DDD4] max-h-[340px] overflow-y-auto pr-1">
              {pointHistory.map((entry) => (
                <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#241914]">{entry.description}</div>
                    <div className="text-[11px] text-[#695951] mt-0.5">{entry.date}</div>
                  </div>
                  <span
                    className={`text-sm font-semibold tabular-nums shrink-0 ${
                      entry.points >= 0 ? 'text-[#6E1A14]' : 'text-[#C84B24]'
                    }`}
                  >
                    {entry.points >= 0 ? `+${entry.points}` : entry.points} đ
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Meal Package Catalog */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C84B24]">
              THẺ ĂN TRẢ TRƯỚC
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#241914] mt-1">
              Bảng giá gói suất ăn hiện hành
            </h2>
          </div>
          <span className="text-xs font-medium text-[#6E1A14]">
            Kích hoạt dùng ngay · Tự động giảm 20% mỗi món
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {catalog.map((pkg) => {
            const isPopular = pkg.popular || pkg.id === 'p10';
            const isActive = pkg.isActive !== false;
            const pricePerMeal = Math.round(pkg.price / (pkg.count || 1));
            const hasOrigPrice = pkg.originalPrice && pkg.originalPrice > pkg.price;

            return (
              <div
                key={pkg.id}
                className={`rounded-[20px] overflow-hidden flex flex-col justify-between transition-all ${
                  isPopular
                    ? 'bg-[#FFFDF9] border-2 border-[#F5B041] shadow-[0_12px_32px_rgba(200,75,36,0.14)]'
                    : 'bg-[#FFFDF9] border border-[#E3D5C8]'
                }`}
              >
                <div>
                  <div className="h-44 overflow-hidden relative bg-[#FFF6EB]">
                    <img
                      src={resolveDishImage(isPopular ? 2 : pkg.count >= 20 ? 6 : 4, pkg.image)}
                      alt={pkg.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3E0C09]/80 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-4 text-xs font-semibold text-[#FFF8EE] bg-[#6E1A14] px-2.5 py-1 rounded-lg border border-[#F5B041]/55">
                      {pkg.tag} · {pkg.count} suất ăn
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
                        {pkg.title}
                      </h3>
                      <p className="text-xs text-[#695951] mt-1.5 leading-relaxed">{pkg.desc}</p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] space-y-1">
                      <div className="text-[11px] uppercase tracking-wider text-[#695951] font-semibold">
                        Giá trọn gói
                      </div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-2xl font-semibold text-[#C84B24] tabular-nums">
                          {formatVND(pkg.price)}
                        </span>
                        {hasOrigPrice && (
                          <span className="text-xs text-[#695951] line-through tabular-nums">
                            {formatVND(pkg.originalPrice!)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#695951] pt-1 border-t border-[#E8DDD4] flex justify-between">
                        <span>Đơn giá bình quân</span>
                        <span className="font-semibold text-[#241914] tabular-nums">
                          ~{formatVND(pricePerMeal)}/suất
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2 text-xs text-[#695951]">
                      {(pkg.features || []).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#6E1A14] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-6 pt-0">
                  <button
                    type="button"
                    disabled={!isActive}
                    onClick={() => {
                      if (!activeCustomer) {
                        onOpenAuth();
                        return;
                      }
                      setPaymentChecked(false);
                      setConfirmPkg(pkg);
                    }}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                      !isActive
                        ? 'bg-[#E3D5C8] text-[#695951] cursor-not-allowed'
                        : isPopular
                        ? 'bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE]'
                        : 'bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE]'
                    }`}
                  >
                    <span>{isActive ? 'Đăng ký gói suất ăn' : 'Tạm ngưng mở bán'}</span>
                    {isActive && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Meal Cards Wallet */}
      <section className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8DDD4] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#6E1A14] font-semibold uppercase tracking-[0.14em] mb-1">
              <Ticket className="w-4 h-4 text-[#C84B24]" />
              <span>Ví thẻ ăn cá nhân</span>
            </div>
            <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
              Thẻ ăn thành viên của bạn
            </h3>
          </div>

          {activeCustomer && (
            <div className="text-left sm:text-right">
              <span className="text-[11px] text-[#695951] block">Mã thành viên</span>
              <span className="text-sm font-semibold text-[#6E1A14] font-mono">
                {activeCustomer.memberCode}
              </span>
            </div>
          )}
        </div>

        {!activeCustomer ? (
          <div className="py-10 text-center space-y-3 max-w-md mx-auto">
            <Ticket className="w-8 h-8 text-[#6E1A14] mx-auto" />
            <h4 className="font-editorial text-xl font-semibold text-[#241914]">
              Đăng nhập để quản lý gói suất ăn
            </h4>
            <p className="text-xs text-[#695951]">
              Gói suất ăn liên kết trực tiếp với mã thành viên để tự động giảm 20% khi đặt cơm.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-semibold text-xs cursor-pointer"
            >
              Đăng nhập tài khoản
            </button>
          </div>
        ) : userPackages.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#695951]">
            Bạn chưa kích hoạt gói suất ăn nào. Chọn gói phù hợp ở bảng giá phía trên để bắt đầu tiết kiệm 20%.
          </div>
        ) : (
          <div className="divide-y divide-[#E8DDD4]">
            {userPackages.map((pkg) => {
              const percentLeft = Math.min(100, Math.max(0, (pkg.balance / pkg.price) * 100));
              return (
                <div key={pkg.id} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-lg text-[#241914]">{pkg.title}</span>
                        <span className="text-xs text-[#695951] font-mono">#{pkg.id}</span>
                      </div>
                      <div className="text-xs text-[#695951] mt-1">
                        Ngày kích hoạt: {pkg.datePurchased} · Giá trị gốc: {formatVND(pkg.price)}
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <div className="text-left sm:text-right">
                        <span className="text-[11px] text-[#695951] block">Số dư còn lại</span>
                        <span className="text-xl font-semibold text-[#C84B24] tabular-nums">
                          {formatVND(pkg.balance)}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#6E1A14] tabular-nums">
                        Đã dùng {pkg.used} / {pkg.count} suất
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2.5 w-full bg-[#FFF6EB] border border-[#E3D5C8] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C84B24] rounded-full transition-all duration-500"
                        style={{ width: `${percentLeft}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#695951] tabular-nums">
                      <span>Còn lại {Math.round(percentLeft)}%</span>
                      <span>
                        Đã sử dụng {pkg.used} / {pkg.count} suất
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Benefits Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E3D5C8] flex items-start gap-3.5">
          <Zap className="w-5 h-5 text-[#C84B24] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-sm text-[#241914]">Thanh toán 1 chạm</h4>
            <p className="text-xs text-[#695951] mt-1 leading-relaxed">
              Hệ thống tự động trừ vào số dư thẻ thành viên và áp dụng giảm 20% tiền món ăn.
            </p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E3D5C8] flex items-start gap-3.5">
          <Clock className="w-5 h-5 text-[#6E1A14] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-sm text-[#241914]">Hoàn suất linh hoạt</h4>
            <p className="text-xs text-[#695951] mt-1 leading-relaxed">
              Hủy đơn trước 07:00 sáng ngày giao để được hoàn tiền và lượt suất ăn tự động về thẻ.
            </p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E3D5C8] flex items-start gap-3.5">
          <ShieldCheck className="w-5 h-5 text-[#C84B24] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-sm text-[#241914]">Minh bạch từng giao dịch</h4>
            <p className="text-xs text-[#695951] mt-1 leading-relaxed">
              Theo dõi số dư thẻ ăn, điểm thưởng và lịch sử sử dụng rõ ràng trên tài khoản cá nhân.
            </p>
          </div>
        </div>
      </section>

      {/* Explicit Package Purchase Confirmation Modal */}
      {confirmPkg && activeCustomer && (
        <div className="fixed inset-0 z-50 bg-[#241914]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-[20px] max-w-md w-full border border-[#E3D5C8] shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#E8DDD4] pb-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B24]">
                  Xác nhận kích hoạt gói
                </span>
                <h3 className="font-editorial text-2xl font-semibold text-[#241914] mt-0.5">
                  {confirmPkg.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmPkg(null)}
                className="w-8 h-8 rounded-lg hover:bg-[#FFF6EB] flex items-center justify-center text-[#695951] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#695951]">Thành viên</span>
                <span className="font-semibold text-[#241914]">
                  {activeCustomer.name} ({activeCustomer.memberCode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#695951]">Số suất ăn</span>
                <span className="font-semibold text-[#241914] tabular-nums">{confirmPkg.count} suất</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E8DDD4]">
                <span className="text-[#695951]">Tổng thanh toán</span>
                <span className="text-base font-semibold text-[#C84B24] tabular-nums">
                  {formatVND(confirmPkg.price)}
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#F5B041] bg-[#FFF6EB] cursor-pointer text-xs text-[#241914]">
              <input
                type="checkbox"
                checked={paymentChecked}
                onChange={(e) => setPaymentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#C84B24] cursor-pointer"
              />
              <span>
                Tôi xác nhận hoàn tất thanh toán gói <strong>{confirmPkg.title}</strong> để kích hoạt thẻ ăn vào tài khoản.
              </span>
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmPkg(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#E3D5C8] text-xs font-medium text-[#241914] hover:bg-[#FFF6EB] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={buying || !paymentChecked}
                onClick={handleConfirmPurchase}
                className="flex-1 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{buying ? 'Đang xử lý...' : 'Kích hoạt ngay'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
