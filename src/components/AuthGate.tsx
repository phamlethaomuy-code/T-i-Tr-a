import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import type { Customer } from '../types';
import { api } from '../services/api';
import {
  ArrowRight,
  Award,
  Calendar,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';

interface AuthGateProps {
  mode?: 'fullscreen' | 'modal';
  onLoginSuccess: (token: string, customer: Customer) => void;
  onCloseOrGuest: () => void;
  onToast: (msg: string) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  mode = 'modal',
  onLoginSuccess,
  onCloseOrGuest,
  onToast,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  // Login form
  const [loginIdentity, setLoginIdentity] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.login(loginIdentity.trim(), loginPassword);
      onLoginSuccess(res.token, res.customer);
      onToast(`Chào mừng trở lại, ${res.customer.name}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Thông tin đăng nhập chưa chính xác');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async (customerId: string) => {
    setLoading(true);
    try {
      const res = await api.demoLogin(customerId);
      onLoginSuccess(res.token, res.customer);
      onToast(`Đã đăng nhập tài khoản ${res.customer.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể đăng nhập');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword !== regConfirm) {
      onToast('Mật khẩu nhập lại chưa khớp');
      return;
    }
    setLoading(true);
    try {
      const res = await api.register({
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        phone: regPhone.trim(),
        password: regPassword,
      });
      onLoginSuccess(res.token, res.customer);
      onToast(`Đăng ký thành công! Mã thành viên của bạn là ${res.customer.memberCode}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể tạo tài khoản');
    } finally {
      setLoading(false);
    }
  };

  const cardContent = (
    <div className="w-full max-w-[460px] bg-[#FFFDF9] rounded-[20px] p-7 sm:p-8 border border-[#E3D5C8] shadow-[0_24px_60px_rgba(62,12,9,0.22)] relative">
      {mode === 'modal' && (
        <button
          type="button"
          onClick={onCloseOrGuest}
          aria-label="Đóng"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-[#FFF6EB] flex items-center justify-center text-[#695951] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 p-1 bg-[#FDF9F5] border border-[#E3D5C8] rounded-xl mb-6">
        <button
          type="button"
          onClick={() => setTab('login')}
          className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
            tab === 'login' ? 'bg-[#6E1A14] text-[#FFF8EE] shadow-xs' : 'text-[#695951] hover:text-[#241914]'
          }`}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={() => setTab('register')}
          className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
            tab === 'register'
              ? 'bg-[#6E1A14] text-[#FFF8EE] shadow-xs'
              : 'text-[#695951] hover:text-[#241914]'
          }`}
        >
          Đăng ký
        </button>
      </div>

      {tab === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
              Chào mừng trở lại
            </h2>
            <p className="text-xs text-[#695951] mt-1">
              Đăng nhập để đồng bộ lịch ăn tuần, điểm thưởng và thẻ thành viên.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#695951] mb-1.5">
              Email hoặc số điện thoại
            </label>
            <input
              type="text"
              autoComplete="username"
              required
              value={loginIdentity}
              onChange={(e) => setLoginIdentity(e.target.value)}
              placeholder="email@example.com hoặc 09xx..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#695951] mb-1.5">Mật khẩu</label>
            <input
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{loading ? 'Đang xác thực...' : 'Đăng nhập'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Quick Demo Member Access */}
          <div className="pt-3 border-t border-[#E8DDD4] space-y-2">
            <div className="text-[11px] font-medium text-[#695951]">
              Trải nghiệm nhanh tài khoản thành viên mẫu:
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoSignIn('CUST-001')}
                className="px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] hover:border-[#F5B041] hover:bg-[#FFF6EB] text-left cursor-pointer transition-colors"
              >
                <div className="text-xs font-semibold text-[#241914]">Nguyễn Văn An</div>
                <div className="text-[11px] text-[#C84B24]">Hạng Gold · Có thẻ ăn</div>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoSignIn('CUST-002')}
                className="px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] hover:border-[#F5B041] hover:bg-[#FFF6EB] text-left cursor-pointer transition-colors"
              >
                <div className="text-xs font-semibold text-[#241914]">Trần Thị Mai</div>
                <div className="text-[11px] text-[#6E1A14]">Hạng Silver</div>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
              Tạo tài khoản mới
            </h2>
            <p className="text-xs text-[#695951] mt-1">
              Nhận ngay mã thành viên, tích điểm thưởng và lên lịch bữa trưa cả tuần.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#695951] mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="Nguyễn Văn An"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#695951] mb-1">Email *</label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="email@example.com"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#695951] mb-1">Số điện thoại *</label>
              <input
                type="tel"
                required
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="w-full px-3.5 py-2 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#695951] mb-1">
              Mật khẩu (tối thiểu 6 ký tự) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Tạo mật khẩu"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#695951] mb-1">
              Nhập lại mật khẩu *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={regConfirm}
              onChange={(e) => setRegConfirm(e.target.value)}
              placeholder="Xác nhận mật khẩu"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] outline-none text-sm text-[#241914] bg-[#FDF9F5] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-1 py-3 px-4 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      <div className="mt-5 pt-4 border-t border-[#E8DDD4] text-center">
        <button
          type="button"
          onClick={onCloseOrGuest}
          className="text-xs font-medium text-[#6E1A14] hover:text-[#C84B24] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Tiếp tục khám phá thực đơn với vai trò Khách</span>
        </button>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 bg-[#241914]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        {cardContent}
      </div>
    );
  }

  return (
    <section className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] bg-[#FDF9F5] text-[#241914]">
      <div className="bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-8 sm:p-12 lg:p-16 flex flex-col justify-between gap-10">
        <BrandLogo whiteText size="lg" />
        <div className="space-y-4 max-w-lg">
          <span className="text-[11px] uppercase tracking-[0.18em] text-[#F5B041] font-semibold">
            GOOD FOOD, GOOD MOOD
          </span>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold leading-tight text-[#FFF8EE]">
            Trưa nay ăn gì? Để Tới Chưa lo.
          </h1>
          <p className="text-sm text-[#F5DDD0] leading-relaxed">
            Bữa trưa văn phòng tinh tế, nấu tươi mỗi sáng và giao nóng đúng giờ hẹn 09:00 – 11:30.
          </p>
        </div>

        <div className="space-y-3 max-w-md text-xs text-[#F5DDD0]">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#340907]/90 border border-[#F5B041]/35">
            <Calendar className="w-5 h-5 text-[#F5B041] shrink-0" />
            <span>Công bố thực đơn sớm 3 ngày, lên lịch ăn trưa cả tuần</span>
          </div>
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#340907]/90 border border-[#F5B041]/35">
            <Ticket className="w-5 h-5 text-[#F5B041] shrink-0" />
            <span>Gói suất ăn thành viên tự động giảm 20% mỗi phần cơm</span>
          </div>
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#340907]/90 border border-[#F5B041]/35">
            <Award className="w-5 h-5 text-[#F5B041] shrink-0" />
            <span>Tích điểm Loyalty đổi voucher và nhận đặc quyền sinh nhật</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">{cardContent}</div>
    </section>
  );
};
