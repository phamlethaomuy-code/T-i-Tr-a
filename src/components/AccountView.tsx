import React, { useState, useEffect } from 'react';
import type {
  Customer,
  FoodItem,
  NotificationSettings,
  Order,
  PageId,
  UserPackage,
  Voucher,
} from '../types';
import { formatVND } from '../data/initialData';
import { api } from '../services/api';
import { FoodCard } from './FoodCard';
import {
  Award,
  Bell,
  Copy,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Save,
  Settings,
  Ticket,
  Trash2,
  User,
} from 'lucide-react';

interface AccountViewProps {
  activeCustomer: Customer | null;
  foods: FoodItem[];
  orders: Order[];
  packages: UserPackage[];
  personalVouchers: Voucher[];
  cartCountMap: Record<number, number>;
  onCustomerUpdated: (updated: Customer) => void;
  onLogout: () => void;
  onOpenAuth: () => void;
  onToggleFavorite: (foodId: number) => void;
  onAddToCart: (food: FoodItem) => void;
  onOpenDetail: (food: FoodItem) => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  activeCustomer,
  foods,
  orders,
  packages,
  personalVouchers,
  cartCountMap,
  onCustomerUpdated,
  onLogout,
  onOpenAuth,
  onToggleFavorite,
  onAddToCart,
  onOpenDetail,
  onNavigate,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<
    'profile' | 'addresses' | 'favorites' | 'rewards' | 'notifications'
  >('profile');

  // Profile fields
  const [editName, setEditName] = useState(activeCustomer?.name || '');
  const [editPhone, setEditPhone] = useState(activeCustomer?.phone || '');
  const [editAddress, setEditAddress] = useState(activeCustomer?.address || '');
  const [editBirthday, setEditBirthday] = useState(activeCustomer?.birthday || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address form
  const [addrLabel, setAddrLabel] = useState('Văn phòng');
  const [addrRecipient, setAddrRecipient] = useState(activeCustomer?.name || '');
  const [addrPhone, setAddrPhone] = useState(activeCustomer?.phone || '');
  const [addrText, setAddrText] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);
  const [savingAddr, setSavingAddr] = useState(false);

  // Notifications
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(
    activeCustomer?.notificationSettings || {
      orderUpdates: true,
      lunchReminders: true,
      promotions: true,
    }
  );

  useEffect(() => {
    if (activeCustomer) {
      setEditName(activeCustomer.name || '');
      setEditPhone(activeCustomer.phone || '');
      setEditAddress(activeCustomer.address || '');
      setEditBirthday(activeCustomer.birthday || '');
      setAddrRecipient(activeCustomer.name || '');
      setAddrPhone(activeCustomer.phone || '');
      setNotifSettings(
        activeCustomer.notificationSettings || {
          orderUpdates: true,
          lunchReminders: true,
          promotions: true,
        }
      );
    }
  }, [activeCustomer]);

  if (!activeCustomer) {
    return (
      <div className="bg-[#FFFDF9] rounded-[20px] p-10 border border-[#E3D5C8] text-center max-w-lg mx-auto my-8 space-y-4 shadow-xs">
        <User className="w-10 h-10 text-[#6E1A14] mx-auto" />
        <h2 className="font-editorial text-3xl font-semibold text-[#241914]">
          Đăng nhập tài khoản Tới Chưa
        </h2>
        <p className="text-sm text-[#695951]">
          Quản lý hồ sơ cá nhân, sổ địa chỉ giao cơm, món ăn yêu thích, điểm thưởng và thẻ ăn thành viên.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-6 py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-sm font-semibold cursor-pointer transition-colors"
        >
          Đăng nhập / Đăng ký ngay
        </button>
      </div>
    );
  }

  const defaultAvatar = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="60" fill="#FFF6EB"/><circle cx="60" cy="43" r="22" fill="#6E1A14"/><path d="M20 112c3-25 19-38 40-38s37 13 40 38" fill="#6E1A14"/></svg>'
  )}`;

  const favoriteFoods = foods.filter((f) => activeCustomer.favoriteFoodIds?.includes(f.id));
  const savedAddresses = activeCustomer.savedAddresses || [];
  const userOrdersCount = orders.filter(
    (o) => o.customerId === activeCustomer.id || o.phone === activeCustomer.phone
  ).length;
  const userPackagesCount = packages.filter((p) => p.customerId === activeCustomer.id).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        name: editName.trim(),
        phone: editPhone.trim(),
        address: editAddress.trim(),
        birthday: editBirthday,
      });
      onCustomerUpdated(res.customer);
      onToast('Đã lưu cập nhật thông tin tài khoản!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể lưu hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrText.trim()) {
      onToast('Vui lòng nhập chi tiết địa chỉ giao hàng.');
      return;
    }
    setSavingAddr(true);
    try {
      const res = await api.addAddress({
        label: addrLabel.trim() || 'Văn phòng',
        recipientName: addrRecipient.trim() || activeCustomer.name,
        phone: addrPhone.trim() || activeCustomer.phone,
        address: addrText.trim(),
        isDefault: addrDefault,
      });
      onCustomerUpdated(res.customer);
      setAddrText('');
      onToast('Đã thêm địa chỉ mới vào sổ địa chỉ!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể thêm địa chỉ');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await api.deleteAddress(id);
      onCustomerUpdated({ ...activeCustomer, savedAddresses: res.savedAddresses || [] });
      onToast('Đã xóa địa chỉ.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể xóa địa chỉ');
    }
  };

  const handleToggleNotif = async (key: keyof NotificationSettings) => {
    const updated = { ...notifSettings, [key]: !notifSettings[key] };
    setNotifSettings(updated);
    try {
      const res = await api.updateProfile({ notificationSettings: updated });
      onCustomerUpdated(res.customer);
      onToast('Đã cập nhật tùy chọn thông báo');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể lưu tùy chọn thông báo');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-md">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5B041]">
            TÀI KHOẢN CÁ NHÂN
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE] mt-1">
            Xin chào, {activeCustomer.name}
          </h1>
          <p className="text-sm text-[#F5DDD0] mt-1">
            Hạng {activeCustomer.tier || 'Member'} · {(activeCustomer.points || 0).toLocaleString('vi-VN')} điểm · Mã {activeCustomer.memberCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="px-4 py-2 rounded-xl border border-[#F5B041]/45 bg-[#340907]/90 hover:bg-[#5A1410] text-xs font-medium text-[#FFF8EE] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-[#F5B041]" />
            <span>Cài đặt & Bảo mật</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 rounded-xl border border-[#F5B041]/30 bg-[#340907]/90 hover:bg-[#C84B24] text-xs font-medium text-[#F5DDD0] hover:text-[#FFF8EE] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'profile', label: 'Hồ sơ & Liên hệ', icon: User },
          { id: 'addresses', label: `Sổ địa chỉ (${savedAddresses.length})`, icon: MapPin },
          { id: 'favorites', label: `Món yêu thích (${favoriteFoods.length})`, icon: Heart },
          { id: 'rewards', label: `Voucher & Điểm (${personalVouchers.length})`, icon: Award },
          { id: 'notifications', label: 'Cài đặt thông báo', icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#6E1A14] text-[#FFF8EE] shadow-xs'
                  : 'bg-[#FFFDF9] border border-[#E3D5C8] text-[#695951] hover:border-[#6E1A14] hover:text-[#241914]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#F5B041]' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr] gap-6 items-start">
        <div className="space-y-6">
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-8 border border-[#E3D5C8] space-y-5 shadow-xs"
            >
              <div className="flex items-center gap-4 border-b border-[#E8DDD4] pb-5">
                <img
                  src={activeCustomer.avatar || defaultAvatar}
                  alt={activeCustomer.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#E3D5C8] shrink-0"
                />
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                    {activeCustomer.name}
                  </h2>
                  <p className="text-xs text-[#695951] mt-0.5">
                    {activeCustomer.email} · {activeCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Ngày sinh (nhận ưu đãi sinh nhật)
                  </label>
                  <input
                    type="date"
                    value={editBirthday}
                    onChange={(e) => setEditBirthday(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Địa chỉ giao hàng mặc định
                  </label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Tòa nhà, số nhà, phường, quận..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Đang lưu...' : 'Lưu cập nhật hồ sơ'}</span>
              </button>
            </form>
          )}

          {activeTab === 'addresses' && (
            <div className="space-y-5">
              <div className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
                <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                  Địa chỉ đã lưu
                </h2>
                {savedAddresses.length === 0 ? (
                  <p className="text-xs text-[#695951]">
                    Bạn chưa lưu địa chỉ phụ nào. Thêm địa chỉ công ty hoặc nhà riêng bên dưới để đặt cơm nhanh 1 chạm.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {savedAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] flex items-start justify-between gap-3"
                      >
                        <div className="text-xs space-y-1">
                          <div className="font-semibold text-[#241914]">
                            {addr.label}
                            {addr.isDefault ? ' · Mặc định' : ''}
                          </div>
                          <div className="text-[#695951]">
                            {addr.recipientName} · {addr.phone}
                          </div>
                          <div className="text-[#695951]">{addr.address}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="p-2 text-[#695951] hover:text-[#C84B24] cursor-pointer"
                          title="Xóa địa chỉ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs"
              >
                <h3 className="font-editorial text-xl font-semibold text-[#241914]">
                  Thêm địa chỉ mới
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#695951] mb-1">Nhãn</label>
                    <input
                      type="text"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Văn phòng / Nhà riêng"
                      className="w-full px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#695951] mb-1">Người nhận</label>
                    <input
                      type="text"
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#695951] mb-1">Số điện thoại</label>
                    <input
                      type="tel"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Địa chỉ chi tiết *
                  </label>
                  <input
                    type="text"
                    required
                    value={addrText}
                    onChange={(e) => setAddrText(e.target.value)}
                    placeholder="Số nhà, tòa nhà, đường, phường, quận..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[#695951] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrDefault}
                    onChange={(e) => setAddrDefault(e.target.checked)}
                    className="w-4 h-4 accent-[#C84B24]"
                  />
                  <span>Đặt làm địa chỉ giao hàng mặc định</span>
                </label>
                <button
                  type="submit"
                  disabled={savingAddr}
                  className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingAddr ? 'Đang lưu...' : 'Thêm vào sổ địa chỉ'}</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'favorites' && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                  Món ăn bạn đã lưu yêu thích
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="text-xs font-semibold text-[#6E1A14] underline cursor-pointer"
                >
                  Khám phá thêm món
                </button>
              </div>
              {favoriteFoods.length === 0 ? (
                <p className="text-xs text-[#695951] py-8 text-center">
                  Bạn chưa đánh dấu yêu thích món nào. Nhấn biểu tượng trái tim trên thẻ món ăn để lưu lại.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {favoriteFoods.map((food) => (
                    <FoodCard
                      key={food.id}
                      food={food}
                      inCartCount={cartCountMap[food.id] || 0}
                      isFavorite
                      onAddToCart={onAddToCart}
                      onOpenDetail={onOpenDetail}
                      onToggleFavorite={onToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'rewards' && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                    Điểm thưởng & Voucher cá nhân
                  </h2>
                  <p className="text-xs text-[#695951] mt-0.5">
                    Hiện có {(activeCustomer.points || 0).toLocaleString('vi-VN')} điểm · Hạng{' '}
                    {activeCustomer.tier || 'Member'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('member')}
                  className="px-4 py-2 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer"
                >
                  Đổi điểm thưởng
                </button>
              </div>

              {personalVouchers.length === 0 ? (
                <p className="text-xs text-[#695951] py-6 text-center">
                  Bạn chưa đổi voucher cá nhân nào. Vào mục Gói suất ăn & Hội viên để đổi điểm lấy ưu đãi.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {personalVouchers.map((v) => (
                    <div
                      key={v.id}
                      className="p-4 rounded-xl bg-[#FFF6EB] border border-[#F5B041] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-mono font-semibold text-sm text-[#6E1A14]">{v.code}</div>
                        <div className="text-xs text-[#695951] mt-0.5">{v.description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(v.code).catch(() => {});
                          onToast(`Đã sao chép mã ${v.code}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#E3D5C8] text-xs font-medium text-[#241914] flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Chép</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
              <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                Cài đặt thông báo
              </h2>
              {[
                {
                  key: 'orderUpdates' as const,
                  title: 'Cập nhật trạng thái đơn hàng',
                  desc: 'Nhận thông báo khi bếp xác nhận, đang nấu và shipper bắt đầu giao cơm.',
                },
                {
                  key: 'lunchReminders' as const,
                  title: 'Nhắc nhở đặt cơm & lịch tuần',
                  desc: 'Nhắc trước giờ khóa sổ nếu lịch ăn tuần của bạn còn ngày trống.',
                },
                {
                  key: 'promotions' as const,
                  title: 'Ưu đãi Thứ Tư & điểm Loyalty',
                  desc: 'Thông tin voucher mới, quà sinh nhật và biến động điểm tích lũy.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#241914]">{item.title}</div>
                    <div className="text-xs text-[#695951] mt-0.5">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifSettings[item.key]}
                    onChange={() => handleToggleNotif(item.key)}
                    className="w-4 h-4 mt-1 accent-[#C84B24] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Right Quick Summary */}
        <aside className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
          <h3 className="font-editorial text-xl font-semibold text-[#241914]">Tóm tắt hoạt động</h3>
          <div className="divide-y divide-[#E8DDD4] text-xs">
            <div className="py-3 flex justify-between items-center">
              <span className="text-[#695951] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#6E1A14]" />
                <span>Đơn hàng đã đặt</span>
              </span>
              <span className="font-semibold text-[#241914] tabular-nums">{userOrdersCount}</span>
            </div>
            <div className="py-3 flex justify-between items-center">
              <span className="text-[#695951] flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[#6E1A14]" />
                <span>Gói suất ăn đang có</span>
              </span>
              <span className="font-semibold text-[#6E1A14] tabular-nums">{userPackagesCount}</span>
            </div>
            <div className="py-3 flex justify-between items-center">
              <span className="text-[#695951] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C84B24]" />
                <span>Tổng chi tiêu tích lũy</span>
              </span>
              <span className="font-semibold text-[#C84B24] tabular-nums">
                {formatVND(activeCustomer.lifetimeSpend || 0)}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="w-full py-2.5 rounded-xl border border-[#E3D5C8] hover:border-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-medium text-[#241914] cursor-pointer"
            >
              Theo dõi đơn hàng →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="w-full py-2.5 rounded-xl border border-[#E3D5C8] hover:border-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-medium text-[#241914] cursor-pointer"
            >
              Mở Lịch ăn của tôi →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('member')}
              className="w-full py-2.5 rounded-xl bg-[#FFF6EB] hover:bg-[#F5B041]/25 border border-[#F5B041] text-xs font-medium text-[#6E1A14] cursor-pointer"
            >
              Quản lý điểm thưởng & thẻ ăn →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
