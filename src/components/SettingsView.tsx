import React, { useState } from 'react';
import type { Customer, Language, PageId } from '../types';
import { api } from '../services/api';
import { ArrowLeft, Camera, CheckCircle2, Globe, Lock } from 'lucide-react';

interface SettingsViewProps {
  activeCustomer: Customer | null;
  language: Language;
  onSetLanguage: (lang: Language) => void;
  onCustomerUpdated: (updated: Customer) => void;
  onOpenAuth: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  activeCustomer,
  language,
  onSetLanguage,
  onCustomerUpdated,
  onOpenAuth,
  onNavigate,
  onToast,
}) => {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const defaultAvatar = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#FFF6EB"/><circle cx="60" cy="43" r="22" fill="#6E1A14"/><path d="M20 112c3-25 19-38 40-38s37 13 40 38" fill="#6E1A14"/></svg>'
  )}`;

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!activeCustomer) {
      onToast('Vui lòng đăng nhập để cập nhật ảnh đại diện');
      onOpenAuth();
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      onToast('Dung lượng ảnh tối đa 2 MB');
      e.target.value = '';
      return;
    }

    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      onToast('Vui lòng chọn tệp ảnh định dạng PNG, JPG hoặc WebP');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          const res = await api.updateProfile({ avatar: reader.result });
          onCustomerUpdated(res.customer);
          onToast('Đã cập nhật ảnh đại diện thành công!');
        } catch (err) {
          onToast(err instanceof Error ? err.message : 'Không thể lưu ảnh đại diện');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer) {
      onOpenAuth();
      return;
    }

    if (newPass.length < 6) {
      onToast('Mật khẩu mới cần ít nhất 6 ký tự');
      return;
    }

    if (newPass !== confirmPass) {
      onToast('Xác nhận mật khẩu mới chưa khớp');
      return;
    }

    setSavingPass(true);
    try {
      await api.changePassword(currentPass, newPass);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      onToast('Cập nhật mật khẩu mới thành công!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Mật khẩu hiện tại chưa chính xác');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 shadow-md">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5B041]">
          CÁ NHÂN HÓA & BẢO MẬT
        </span>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE] mt-1">
          Cài đặt tài khoản
        </h1>
        <p className="text-sm text-[#F5DDD0] mt-1">
          Tùy chỉnh ảnh đại diện, đổi mật khẩu bảo mật và ngôn ngữ giao diện Tới Chưa.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_0.9fr] gap-6 items-start">
        <div className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-6 shadow-xs">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#241914] mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#6E1A14]" />
              <span>Ảnh đại diện</span>
            </h2>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <img
                src={activeCustomer?.avatar || defaultAvatar}
                alt="Ảnh đại diện"
                className="w-24 h-24 rounded-full object-cover bg-[#FFF6EB] border-2 border-[#E3D5C8]"
              />

              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="font-semibold text-sm text-[#241914]">
                  {activeCustomer?.name || 'Khách tham quan'}
                </div>
                <p className="text-xs text-[#695951] leading-relaxed">
                  Chọn ảnh định dạng JPG, PNG hoặc WebP (tối đa 2MB).
                </p>

                <label className="inline-block px-4 py-2 rounded-xl bg-[#FFF6EB] hover:bg-[#F5B041]/25 text-[#6E1A14] font-semibold text-xs cursor-pointer transition-colors border border-[#E3D5C8]">
                  <span>Tải ảnh từ thiết bị</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <hr className="border-t border-[#E8DDD4]" />

          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#241914] mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#6E1A14]" />
              <span>Đổi mật khẩu tài khoản</span>
            </h2>

            {activeCustomer ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Mật khẩu hiện tại *
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPass}
                    onChange={(e) => setCurrentPass(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] text-sm text-[#241914] outline-none bg-[#FDF9F5] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Mật khẩu mới (ít nhất 6 ký tự) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] text-sm text-[#241914] outline-none bg-[#FDF9F5] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Xác nhận lại mật khẩu mới *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] focus:border-[#6E1A14] text-sm text-[#241914] outline-none bg-[#FDF9F5] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-semibold text-xs transition-colors cursor-pointer"
                >
                  {savingPass ? 'Đang cập nhật...' : 'Cập nhật mật khẩu mới'}
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#695951]">
                  Vui lòng đăng nhập để sử dụng tính năng bảo mật đổi mật khẩu.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-4 py-2 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer"
                >
                  Đăng nhập ngay
                </button>
              </div>
            )}
          </div>
        </div>

        <aside className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
          <h2 className="font-editorial text-xl font-semibold text-[#241914] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#6E1A14]" />
            <span>Ngôn ngữ giao diện</span>
          </h2>

          <p className="text-xs text-[#695951] leading-relaxed">
            Chọn ngôn ngữ hiển thị cho thanh điều hướng và các đề mục chính.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onSetLanguage('vi')}
              className={`w-full flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                language === 'vi'
                  ? 'border-[#F5B041] bg-[#FFF6EB] font-semibold text-[#6E1A14]'
                  : 'border-[#E3D5C8] text-[#695951] hover:bg-[#FDF9F5]'
              }`}
            >
              <span className="text-xs">Tiếng Việt (Mặc định)</span>
              {language === 'vi' && <CheckCircle2 className="w-4 h-4 text-[#C84B24]" />}
            </button>

            <button
              type="button"
              onClick={() => onSetLanguage('en')}
              className={`w-full flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                language === 'en'
                  ? 'border-[#F5B041] bg-[#FFF6EB] font-semibold text-[#6E1A14]'
                  : 'border-[#E3D5C8] text-[#695951] hover:bg-[#FDF9F5]'
              }`}
            >
              <span className="text-xs">English (International)</span>
              {language === 'en' && <CheckCircle2 className="w-4 h-4 text-[#C84B24]" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="w-full py-2.5 rounded-xl border border-[#E3D5C8] hover:border-[#6E1A14] hover:bg-[#FFF6EB] text-[#241914] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại trang tài khoản</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
