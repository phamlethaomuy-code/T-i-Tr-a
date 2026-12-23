import React from 'react';
import { BrandLogo } from './BrandLogo';
import type { PageId } from '../types';
import { Phone, Mail, MapPin, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onNavigate: (page: PageId) => void;
  onJumpToDeals: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onJumpToDeals }) => {
  return (
    <footer className="bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] text-[#FFF8EE] border-t border-[#F5B041]/30 mt-20">
      <div className="bg-culinary-dots">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14">
            {/* Column 1: Brand, Seal & Editorial Navigation */}
            <div className="space-y-5">
              <BrandLogo whiteText size="lg" />
              <p className="font-editorial italic text-lg text-[#F5B041]">
                “Trưa nay ăn gì? Để Tới Chưa lo.”
              </p>
              <p className="text-xs text-[#F5DDD0] leading-relaxed max-w-sm">
                Không gian ẩm thực trưa văn phòng tinh tuyển tại TP. Hồ Chí Minh. Công bố thực đơn sớm 3 ngày, chuẩn bị nguyên liệu tươi vừa đủ và giao nóng đúng hẹn.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-[#FFF8EE]">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Thực đơn
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Lịch ăn của tôi
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('member')}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Gói suất ăn
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('group')}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Đặt cơm nhóm
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Đơn hàng
                </button>
                <button
                  type="button"
                  onClick={onJumpToDeals}
                  className="hover:text-[#F5B041] transition-colors cursor-pointer"
                >
                  Ưu đãi
                </button>
              </div>
            </div>

            {/* Column 2: Service Hours & 12 Free-Ship Districts */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5B041]">
                Giờ phục vụ & Khu vực giao nóng
              </h4>
              <div className="space-y-2.5 text-xs text-[#FFF8EE] leading-relaxed">
                <div className="pb-2.5 border-b border-[#F5B041]/25">
                  <div className="font-semibold text-[#FFF8EE]">Khung giờ giao cơm</div>
                  <div className="text-[#F5DDD0] tabular-nums mt-0.5">
                    09:00 – 11:30 · Thứ 2 đến Thứ 7
                  </div>
                </div>
                <div className="pb-2.5 border-b border-[#F5B041]/25">
                  <div className="font-semibold text-[#FFF8EE]">Miễn phí giao hàng 12 quận TP.HCM</div>
                  <div className="text-[#F5DDD0] mt-0.5">
                    Quận 1, 2, 3, 4, 5, 10, 12, Bình Thạnh, Thủ Đức, Gò Vấp, Tân Bình, Tân Phú.
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-[#FFF8EE]">Chính sách đổi/hủy linh hoạt</div>
                  <div className="text-[#F5DDD0] mt-0.5">
                    Hủy hoặc đổi suất trước 07:00 sáng ngày giao để hoàn tiền tự động.
                  </div>
                </div>
              </div>
            </div>

            {/* Column 3: Contact, Social & Kitchen Portal */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5B041]">
                Liên hệ & Hỗ trợ
              </h4>
              <div className="space-y-3 text-xs text-[#FFF8EE]">
                <a
                  href="tel:19001234"
                  className="flex items-center gap-2.5 hover:text-[#F5B041] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#F5B041]" />
                  <span className="tabular-nums">Hotline: 1900 1234 (07:00 – 14:00)</span>
                </a>
                <a
                  href="mailto:cskh@toichua.vn"
                  className="flex items-center gap-2.5 hover:text-[#F5B041] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#F5B041]" />
                  <span>cskh@toichua.vn</span>
                </a>
                <div className="flex items-start gap-2.5 text-[#F5DDD0]">
                  <MapPin className="w-4 h-4 text-[#F5B041] shrink-0 mt-0.5" />
                  <span>Bếp Trung Tâm TỚI CHƯA Quận 1, TP. Hồ Chí Minh</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F5B041]/25 flex flex-wrap items-center gap-4 text-xs">
                <a
                  href="#facebook"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home');
                  }}
                  className="text-[#F5DDD0] hover:text-[#FFF8EE] underline underline-offset-4 transition-colors"
                >
                  Facebook
                </a>
                <a
                  href="#instagram"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home');
                  }}
                  className="text-[#F5DDD0] hover:text-[#FFF8EE] underline underline-offset-4 transition-colors"
                >
                  Instagram
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-[#F5B041] hover:text-[#FFF8EE] inline-flex items-center gap-1.5 cursor-pointer transition-colors font-semibold"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F5B041]" />
                  <span>Quản trị bếp</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#F5B041]/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#F5DDD0]">
            <span>© 2026 TỚI CHƯA Vietnam · Bữa Trưa Văn Phòng Chuẩn Vị.</span>
            <span>Nấu nóng mỗi sáng · Đóng gói Kraft giữ nhiệt</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
