import React, { useState, useEffect } from 'react';
import type {
  Customer,
  FoodItem,
  GroupOrderRoom,
  Order,
  PageId,
} from '../types';
import {
  DELIVERY_SLOTS,
  formatCustomizationsSummary,
  formatVND,
  getDayOptions,
} from '../data/initialData';
import { resolveDishImage } from '../data/assets';
import { api } from '../services/api';
import {
  Check,
  CheckCircle2,
  Copy,
  Plus,
  Search,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';

interface GroupOrderViewProps {
  foods: FoodItem[];
  activeCustomer: Customer | null;
  initialRoomCode?: string | null;
  onOrderCreated: (order: Order) => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}

export const GroupOrderView: React.FC<GroupOrderViewProps> = ({
  foods,
  activeCustomer,
  initialRoomCode,
  onOrderCreated,
  onNavigate,
  onToast,
}) => {
  const dayOptions = getDayOptions();

  const [room, setRoom] = useState<GroupOrderRoom | null>(null);
  const [participantId, setParticipantId] = useState<string>('');
  const [participantName, setParticipantName] = useState<string>(activeCustomer?.name || '');

  // Create room form
  const [title, setTitle] = useState('Bữa trưa Team Văn phòng');
  const [hostName, setHostName] = useState(activeCustomer?.name || '');
  const [deliveryDay, setDeliveryDay] = useState(dayOptions[0]?.value || '');
  const [deliveryTime, setDeliveryTime] = useState('10:30 – 11:00');
  const [deliveryAddress, setDeliveryAddress] = useState(activeCustomer?.address || '');

  // Join room form
  const [joinCode, setJoinCode] = useState(initialRoomCode || '');
  const [joinName, setJoinName] = useState(activeCustomer?.name || '');

  // Dish picker inside active room
  const [dishSearch, setDishSearch] = useState('');
  const [hostPhone, setHostPhone] = useState(activeCustomer?.phone || '');
  const [hostPayment, setHostPayment] = useState('Chuyển khoản VietQR');
  const [loading, setLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (activeCustomer) {
      if (!hostName) setHostName(activeCustomer.name);
      if (!joinName) setJoinName(activeCustomer.name);
      if (!participantName) setParticipantName(activeCustomer.name);
      if (!deliveryAddress) setDeliveryAddress(activeCustomer.address);
      if (!hostPhone) setHostPhone(activeCustomer.phone);
    }
  }, [activeCustomer]);

  useEffect(() => {
    if (initialRoomCode && !room) {
      setJoinCode(initialRoomCode);
      api
        .getGroupOrder(initialRoomCode)
        .then((res) => {
          setRoom(res.room);
        })
        .catch(() => {});
    }
  }, [initialRoomCode]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostName.trim() || !deliveryAddress.trim()) {
      onToast('Vui lòng nhập tên người chủ trì và địa chỉ giao cơm nhóm.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.createGroupOrder({
        title: title.trim() || 'Đặt cơm nhóm Tới Chưa',
        hostName: hostName.trim(),
        deliveryDay,
        deliveryTime,
        deliveryAddress: deliveryAddress.trim(),
      });
      setRoom(res.room);
      setParticipantId(res.participantId);
      setParticipantName(hostName.trim());
      onToast(`Đã mở phòng đặt nhóm ${res.room.code}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể tạo phòng đặt nhóm');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || !joinName.trim()) {
      onToast('Vui lòng nhập mã phòng và tên của bạn.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.joinGroupOrder(joinCode.trim().toUpperCase(), joinName.trim(), participantId || undefined);
      setRoom(res.room);
      setParticipantId(res.participantId);
      setParticipantName(joinName.trim());
      onToast(`Đã tham gia phòng ${res.room.code}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không tìm thấy phòng đặt nhóm');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDishToGroup = async (food: FoodItem) => {
    if (!room) return;
    let activePid = participantId;
    let activeName = participantName || joinName || hostName || activeCustomer?.name;

    if (!activePid) {
      if (!activeName) {
        onToast('Vui lòng nhập tên của bạn để tham gia chọn món.');
        return;
      }
      try {
        const joined = await api.joinGroupOrder(room.code, activeName);
        activePid = joined.participantId;
        setParticipantId(joined.participantId);
        setParticipantName(activeName);
        setRoom(joined.room);
      } catch (err) {
        onToast(err instanceof Error ? err.message : 'Không thể tham gia phòng');
        return;
      }
    }

    try {
      const res = await api.mutateGroupItem(room.code, {
        participantId: activePid,
        participantName: activeName || 'Thành viên',
        foodId: food.id,
        qty: 1,
      });
      setRoom(res.room);
      onToast(`Đã thêm "${food.name}" vào đơn nhóm.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể thêm món');
    }
  };

  const handleRemoveGroupItem = async (itemId: string) => {
    if (!room || !participantId) return;
    try {
      const res = await api.mutateGroupItem(room.code, {
        participantId,
        participantName: participantName || 'Thành viên',
        removeItemId: itemId,
      });
      setRoom(res.room);
      onToast('Đã xóa món khỏi đơn nhóm.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Bạn chỉ có thể xóa món do mình đặt');
    }
  };

  const handleConfirmGroup = async () => {
    if (!room) return;
    if (!hostPhone.trim()) {
      onToast('Vui lòng nhập số điện thoại nhận hàng để chốt đơn nhóm.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.confirmGroupOrder(room.code, {
        participantId,
        phone: hostPhone.trim(),
        payment: hostPayment,
      });
      setRoom(res.room);
      onOrderCreated(res.order);
      onToast(`Đã chốt đơn cơm nhóm #${res.order.id} thành công!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Chỉ người tạo phòng mới có quyền chốt đơn');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyInviteLink = () => {
    if (!room) return;
    const url = `${window.location.origin}?group=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    onToast(`Đã sao chép liên kết mời nhóm (${room.code})`);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const filteredFoods = foods.filter((f) => {
    if (f.isAvailable === false) return false;
    const q = dishSearch.trim().toLowerCase();
    if (!q) return true;
    return f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q);
  });

  const isHost = Boolean(room && participantId && room.hostParticipantId === participantId);
  const totalMeals = room ? room.items.reduce((s, i) => s + i.qty, 0) : 0;
  const rawSubtotal = room ? room.items.reduce((s, i) => s + i.unitPrice * i.qty, 0) : 0;
  const groupDiscount = totalMeals >= 4 ? Math.round(rawSubtotal * 0.05) : 0;
  const finalTotal = Math.max(0, rawSubtotal - groupDiscount);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-md">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5B041]">
            GROUP LUNCH ORDER
          </span>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE] mt-1">
            Đặt cơm nhóm văn phòng
          </h1>
          <p className="text-sm text-[#F5DDD0] mt-1 max-w-2xl">
            Mở phòng đặt chung và gửi mã mời cho đồng nghiệp. Từ 4 phần cơm trở lên tự động giảm 5% tổng đơn.
          </p>
        </div>

        {room && (
          <button
            type="button"
            onClick={() => {
              setRoom(null);
              setParticipantId('');
            }}
            className="self-start px-4 py-2 rounded-xl border border-[#F5B041]/45 bg-[#340907]/90 hover:bg-[#5A1410] text-xs font-medium text-[#FFF8EE] cursor-pointer transition-colors"
          >
            Rời / Tạo phòng khác
          </button>
        )}
      </div>

      {!room ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Create Group Room */}
          <form
            onSubmit={handleCreateRoom}
            className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-7 border border-[#E3D5C8] space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#6E1A14] text-[#FFF8EE] flex items-center justify-center">
                <Users className="w-5 h-5 text-[#F5B041]" />
              </div>
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#241914]">
                  Tạo phòng đặt cơm nhóm
                </h2>
                <p className="text-xs text-[#695951]">Bạn sẽ là Host quản lý và chốt đơn</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#695951] mb-1">
                  Tên nhóm / Phòng ban *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Tên người chủ trì (Host) *
                  </label>
                  <input
                    type="text"
                    required
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Khung giờ nhận
                  </label>
                  <select
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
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
                <label className="block text-xs font-medium text-[#695951] mb-1">
                  Ngày nhận cơm
                </label>
                <select
                  value={deliveryDay}
                  onChange={(e) => setDeliveryDay(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                >
                  {dayOptions.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label} ({d.value})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#695951] mb-1">
                  Địa chỉ giao chung *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Tòa nhà, tầng, phòng ban, quận..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE] font-semibold text-sm cursor-pointer transition-colors"
            >
              {loading ? 'Đang khởi tạo...' : 'Mở phòng đặt nhóm ngay'}
            </button>
          </form>

          {/* Join Existing Room */}
          <form
            onSubmit={handleJoinRoom}
            className="bg-[#FFFDF9] rounded-[20px] p-6 sm:p-7 border border-[#E3D5C8] space-y-4 shadow-xs"
          >
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B24]">
                THAM GIA PHÒNG CÓ SẴN
              </span>
              <h2 className="font-editorial text-2xl font-semibold text-[#241914] mt-1">
                Nhập mã phòng từ đồng nghiệp
              </h2>
              <p className="text-xs text-[#695951] mt-1">
                Nhập mã phòng nhóm (hoặc thử mã mẫu <strong className="text-[#6E1A14]">TRUA-TEAM</strong>) để vào chọn món cùng đồng nghiệp.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#695951] mb-1">
                  Mã phòng nhóm *
                </label>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="VD: TRUA-TEAM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] font-mono uppercase tracking-wider outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#695951] mb-1">
                  Tên hiển thị của bạn *
                </label>
                <input
                  type="text"
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Tên để đồng nghiệp nhận biết món"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-sm text-[#241914] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] font-semibold text-sm cursor-pointer transition-colors"
              >
                Vào phòng chọn món
              </button>
              <button
                type="button"
                onClick={() => setJoinCode('TRUA-TEAM')}
                className="px-4 py-3 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] hover:bg-[#FFF6EB] text-xs font-medium text-[#241914] cursor-pointer"
              >
                Dùng mã TRUA-TEAM
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Active Group Room Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
          {/* Left: Room Banner + Dish Picker */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] rounded-[20px] p-6 space-y-4 shadow-md">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#F5B041] font-semibold">
                    Phòng #{room.code} · {room.status === 'confirmed' ? 'Đã chốt đơn' : 'Đang mở chọn món'}
                  </div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#FFF8EE] mt-1">
                    {room.title}
                  </h2>
                  <p className="text-xs text-[#F5DDD0] mt-1">
                    Host: {room.hostName} · Giao {room.deliveryDay} ({room.deliveryTime})
                  </p>
                  <p className="text-xs text-[#F5DDD0] mt-0.5">{room.deliveryAddress}</p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="px-3.5 py-2 rounded-xl bg-[#340907]/90 border border-[#F5B041]/45 hover:bg-[#5A1410] text-xs font-medium text-[#FFF8EE] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-[#F5B041]" /> : <Copy className="w-3.5 h-3.5 text-[#F5B041]" />}
                  <span>{copiedLink ? 'Đã chép link mời' : 'Sao chép link mời'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F5B041]/25 text-xs text-[#F5DDD0]">
                <span>Thành viên ({room.participants.length}):</span>
                {room.participants.map((p) => (
                  <span key={p.id} className="font-medium text-[#FFF8EE]">
                    {p.name}
                    {p.isHost ? ' (Host)' : ''}
                  </span>
                ))}
              </div>
            </div>

            {!participantId && room.status === 'open' && (
              <form
                onSubmit={handleJoinRoom}
                className="bg-[#FFF6EB] rounded-2xl p-4 border border-[#F5B041] flex flex-wrap items-center gap-3"
              >
                <input
                  type="text"
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="Nhập tên của bạn để bắt đầu chọn món..."
                  className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-[#E3D5C8] bg-white text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer"
                >
                  Xác nhận tham gia
                </button>
              </form>
            )}

            {/* Menu Picker */}
            {room.status === 'open' && (
              <div className="bg-[#FFFDF9] rounded-[20px] p-5 sm:p-6 border border-[#E3D5C8] space-y-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
                    Chọn món cho phần của bạn
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#695951] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      placeholder="Tìm món ăn..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[520px] overflow-y-auto pr-1">
                  {filteredFoods.map((food) => {
                    const selectedByUser = room.items.some(
                      (i) => i.foodId === food.id && i.participantId === participantId
                    );
                    return (
                      <div
                        key={food.id}
                        className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                          selectedByUser
                            ? 'border-[#F5B041] bg-[#FFF6EB] ring-1 ring-[#F5B041]/50'
                            : 'border-[#E3D5C8] hover:border-[#6E1A14]/45 bg-[#FDF9F5]'
                        }`}
                      >
                        <img
                          src={resolveDishImage(food.id, food.imageUrl)}
                          alt={food.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#FFF6EB] border border-[#E3D5C8]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-[#241914] truncate">
                            {food.name}
                          </div>
                          <div className="text-xs text-[#C84B24] font-semibold mt-0.5 tabular-nums">
                            {formatVND(food.price)}{' '}
                            <span className="text-[#695951] font-normal">
                              · {food.nutrition?.calories || 500} kcal
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddDishToGroup(food)}
                          className="px-3 py-2 rounded-lg bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-medium shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Chọn</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Group Order Summary & Host Confirmation */}
          <aside className="bg-[#FFFDF9] rounded-[20px] p-6 border border-[#E3D5C8] space-y-5 lg:sticky lg:top-24 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-3">
              <h3 className="font-editorial text-2xl font-semibold text-[#241914]">
                Danh sách món của nhóm
              </h3>
              <span className="text-xs font-semibold text-[#C84B24] tabular-nums">
                {totalMeals} suất
              </span>
            </div>

            {room.items.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#695951] space-y-2">
                <Utensils className="w-6 h-6 mx-auto text-[#695951]" />
                <p>Chưa có món nào trong phòng. Hãy chọn món đầu tiên!</p>
              </div>
            ) : (
              <div className="divide-y divide-[#E8DDD4] max-h-[340px] overflow-y-auto pr-1">
                {room.items.map((item) => {
                  const canRemove =
                    room.status === 'open' &&
                    (isHost || (participantId && item.participantId === participantId));
                  const customText = formatCustomizationsSummary(item.customizations);

                  return (
                    <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#241914]">
                          {item.qty}x {item.foodName}
                        </div>
                        <div className="text-xs text-[#695951] mt-0.5">
                          Đặt bởi <strong className="text-[#6E1A14]">{item.participantName}</strong>
                          {customText ? ` · ${customText}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold text-[#C84B24] tabular-nums">
                          {formatVND(item.unitPrice * item.qty)}
                        </span>
                        {canRemove && (
                          <button
                            type="button"
                            onClick={() => handleRemoveGroupItem(item.id)}
                            aria-label="Xóa món"
                            className="p-1 text-[#695951] hover:text-[#C84B24] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-[#E8DDD4] text-xs">
              <div className="flex justify-between text-[#695951]">
                <span>Tạm tính ({totalMeals} suất)</span>
                <span className="tabular-nums text-[#241914]">{formatVND(rawSubtotal)}</span>
              </div>
              {groupDiscount > 0 ? (
                <div className="flex justify-between text-[#6E1A14] font-medium">
                  <span>Ưu đãi đặt nhóm -5% (&ge; 4 suất)</span>
                  <span className="tabular-nums">-{formatVND(groupDiscount)}</span>
                </div>
              ) : (
                <div className="text-[11px] text-[#C84B24]">
                  Chọn thêm {Math.max(1, 4 - totalMeals)} suất để mở khóa giảm 5% cho cả nhóm.
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-[#E3D5C8]">
                <span className="text-sm font-semibold text-[#241914]">Tổng cộng</span>
                <span className="text-xl font-semibold text-[#C84B24] tabular-nums">
                  {formatVND(finalTotal)}
                </span>
              </div>
            </div>

            {room.status === 'confirmed' ? (
              <div className="p-4 rounded-xl bg-[#FFF6EB] border border-[#F5B041] space-y-2 text-xs text-[#6E1A14]">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#C84B24]" />
                  <span>Đơn nhóm đã được chốt (#{room.orderId})</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="underline font-semibold cursor-pointer"
                >
                  Theo dõi trạng thái giao hàng →
                </button>
              </div>
            ) : isHost ? (
              <div className="space-y-3 pt-2 border-t border-[#E8DDD4]">
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Số điện thoại nhận cơm (Host) *
                  </label>
                  <input
                    type="tel"
                    value={hostPhone}
                    onChange={(e) => setHostPhone(e.target.value)}
                    placeholder="0903 123 456"
                    className="w-full px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#695951] mb-1">
                    Thanh toán
                  </label>
                  <select
                    value={hostPayment}
                    onChange={(e) => setHostPayment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
                  >
                    <option value="Chuyển khoản VietQR">Chuyển khoản VietQR</option>
                    <option value="Thanh toán khi nhận hàng (COD)">
                      Thanh toán khi nhận hàng (COD)
                    </option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={loading || room.items.length === 0}
                  onClick={handleConfirmGroup}
                  className="w-full py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] font-semibold text-sm cursor-pointer transition-colors"
                >
                  {loading ? 'Đang chốt đơn...' : 'Chốt đơn cơm nhóm'}
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[#695951] text-center pt-2 border-t border-[#E8DDD4]">
                Chỉ người tạo phòng (<strong>{room.hostName}</strong>) mới có quyền chốt đơn nhóm cuối cùng.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
