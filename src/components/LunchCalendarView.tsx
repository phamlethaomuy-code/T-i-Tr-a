import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { CalendarEntry, Customer, FoodItem, PageId } from '../types';
import {
  DELIVERY_SLOTS,
  formatVND,
  getDayOptions,
  getWorkweekOptions,
  isDayClosedForOrdering,
} from '../data/initialData';
import { resolveDishImage } from '../data/assets';

interface LunchCalendarViewProps {
  foods: FoodItem[];
  entries: CalendarEntry[];
  activeCustomer: Customer | null;
  onSaveEntries: (entries: CalendarEntry[]) => Promise<void>;
  onBatchCheckout: (entries: CalendarEntry[]) => void;
  onNavigate: (page: PageId) => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}

export const LunchCalendarView: React.FC<LunchCalendarViewProps> = ({
  foods,
  entries,
  activeCustomer,
  onSaveEntries,
  onBatchCheckout,
  onOpenAuth,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('week');
  const [saving, setSaving] = useState(false);
  const [selectedDayForAdd, setSelectedDayForAdd] = useState<string | null>(null);
  const [copySourceDay, setCopySourceDay] = useState<string | null>(null);

  const workweekDays = useMemo(() => getWorkweekOptions(), []);
  const monthDays = useMemo(() => getDayOptions(21), []);
  const [focusedDay, setFocusedDay] = useState(workweekDays[0]?.value || monthDays[0].value);

  const visibleDays =
    viewMode === 'day'
      ? monthDays.filter((d) => d.value === focusedDay).length > 0
        ? monthDays.filter((d) => d.value === focusedDay)
        : [workweekDays[0]]
      : viewMode === 'week'
      ? workweekDays
      : monthDays;

  const mainDishes = foods.filter((f) => f.cat !== 'Món thêm' && f.isAvailable !== false);

  const getEntryForDay = (day: string) => entries.find((e) => e.day === day);

  const handleSetDayDish = async (day: string, foodId: number) => {
    const closed = isDayClosedForOrdering(day);
    if (closed.closed) {
      onToast(closed.reason || 'Ngày này đã đóng đơn');
      return;
    }
    const dish = foods.find((f) => f.id === foodId);
    if (!dish || (typeof dish.stock === 'number' && dish.stock <= 0)) {
      onToast('Món ăn đã hết suất cho ngày này');
      return;
    }

    const existing = getEntryForDay(day);
    const next: CalendarEntry[] = existing
      ? entries.map((e) =>
          e.day === day ? { ...e, foodId, paused: false, status: e.status === 'ordered' ? 'ordered' : 'planned' } : e
        )
      : [
          ...entries,
          {
            id: `cal-${day}-${foodId}`,
            day,
            foodId,
            qty: 1,
            timeSlot: '10:30 – 11:00',
            paused: false,
            status: 'planned',
          },
        ];

    await onSaveEntries(next);
    setSelectedDayForAdd(null);
  };

  const handleChangeTimeSlot = async (day: string, timeSlot: string) => {
    const next = entries.map((e) => (e.day === day ? { ...e, timeSlot } : e));
    await onSaveEntries(next);
  };

  const handleTogglePause = async (day: string) => {
    const next = entries.map((e) =>
      e.day === day
        ? { ...e, paused: !e.paused, status: !e.paused ? ('paused' as const) : ('planned' as const) }
        : e
    );
    await onSaveEntries(next);
    onToast('Đã cập nhật trạng thái ngày ăn');
  };

  const handleRemoveDay = async (day: string) => {
    const next = entries.filter((e) => e.day !== day);
    await onSaveEntries(next);
    onToast('Đã xóa món khỏi lịch ăn');
  };

  const handleCopyToDay = async (targetDay: string) => {
    if (!copySourceDay) return;
    const source = getEntryForDay(copySourceDay);
    if (!source) return;
    const closed = isDayClosedForOrdering(targetDay);
    if (closed.closed) {
      onToast(closed.reason || 'Ngày đích đã đóng đơn');
      return;
    }
    const filtered = entries.filter((e) => e.day !== targetDay);
    const copied: CalendarEntry = {
      ...source,
      id: `cal-${targetDay}-${source.foodId}`,
      day: targetDay,
      status: 'planned',
      paused: false,
      orderId: undefined,
    };
    await onSaveEntries([...filtered, copied]);
    setCopySourceDay(null);
    onToast(`Đã sao chép món sang ngày ${targetDay}`);
  };

  const activePlanned = entries.filter((e) => !e.paused && e.status === 'planned');
  const totalPlannedMeals = activePlanned.reduce((s, e) => s + e.qty, 0);
  const totalPlannedCost = activePlanned.reduce((s, e) => {
    const dish = foods.find((f) => f.id === e.foodId);
    return s + (dish?.price || 0) * e.qty;
  }, 0);

  const handlePersistAll = async () => {
    setSaving(true);
    try {
      await onSaveEntries(entries);
      onToast('Đã lưu lịch ăn của bạn lên hệ thống');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header Banner */}
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4 shadow-md">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5B041] mb-1">
            My Lunch Calendar
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE]">
            Lịch ăn của tôi
          </h1>
          <p className="text-sm text-[#F5DDD0] mt-1 max-w-2xl">
            Chủ động sắp xếp bữa trưa theo ngày, tuần hoặc tháng. Tự động kiểm tra hạn đặt món và tồn kho bếp.
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#340907]/90 border border-[#F5B041]/35 self-start lg:self-auto text-xs font-medium">
          {[
            { id: 'day' as const, label: 'Theo ngày' },
            { id: 'week' as const, label: 'Tuần làm việc' },
            { id: 'month' as const, label: 'Theo tháng' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === m.id
                  ? 'bg-[#F5B041] text-[#241914] font-semibold'
                  : 'text-[#F5DDD0] hover:text-[#FFF8EE]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {!activeCustomer && (
        <div className="p-4 rounded-[14px] bg-[#FFF6EB] border border-[#F5B041] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-[#241914]">
            Đăng nhập tài khoản thành viên để đồng bộ lịch ăn lên máy chủ và đặt nhiều ngày cùng lúc.
          </span>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-xl bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE] text-xs font-semibold cursor-pointer transition-colors"
          >
            Đăng nhập ngay
          </button>
        </div>
      )}

      {/* Summary & Batch Actions */}
      <div className="bg-[#FFFDF9] rounded-[18px] p-5 border border-[#E3D5C8] flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm">
          <div>
            <span className="text-[#695951]">Số bữa chờ đặt: </span>
            <strong className="text-[#6E1A14] tabular-nums">{totalPlannedMeals} suất</strong>
          </div>
          <div>
            <span className="text-[#695951]">Tổng chi phí dự kiến: </span>
            <strong className="text-[#C84B24] tabular-nums">{formatVND(totalPlannedCost)}</strong>
          </div>
          {copySourceDay && (
            <span className="text-xs text-[#C84B24] font-medium">
              Đang chọn sao chép từ ngày {copySourceDay} — hãy bấm “Dán vào đây” ở ngày đích.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {viewMode === 'day' && (
            <select
              value={focusedDay}
              onChange={(e) => setFocusedDay(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-xs text-[#241914] outline-none focus:border-[#6E1A14]"
            >
              {monthDays.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.shortWeekday} ({d.value})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handlePersistAll}
            className="px-4 py-2.5 rounded-xl border border-[#6E1A14] text-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Đang lưu...' : 'Lưu lịch ăn'}</span>
          </button>
          <button
            type="button"
            disabled={activePlanned.length === 0}
            onClick={() => onBatchCheckout(activePlanned)}
            className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Đặt {activePlanned.length} ngày đã chọn</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div
        className={
          viewMode === 'day'
            ? 'max-w-md'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4'
        }
      >
        {visibleDays.map((dayObj) => {
          const entry = getEntryForDay(dayObj.value);
          const dish = entry ? foods.find((f) => f.id === entry.foodId) : null;
          const closedInfo = isDayClosedForOrdering(dayObj.value);
          const isOrdered = entry?.status === 'ordered';
          const isPaused = Boolean(entry?.paused);

          return (
            <div
              key={dayObj.value}
              className={`rounded-[18px] border p-4 flex flex-col justify-between gap-3 transition-all ${
                isOrdered
                  ? 'bg-[#FFF6EB] border-[#F5B041] ring-1 ring-[#F5B041]/50'
                  : isPaused
                  ? 'bg-[#FDF9F5] border-[#E3D5C8]'
                  : entry
                  ? 'bg-[#FFFDF9] border-[#F5B041] shadow-xs'
                  : 'bg-[#FFFDF9] border-[#E3D5C8]'
              }`}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between border-b border-[#E8DDD4] pb-2.5">
                <div>
                  <div className="text-xs font-semibold text-[#6E1A14]">
                    {dayObj.shortWeekday}
                  </div>
                  <div className="text-[11px] text-[#695951] tabular-nums">{dayObj.value}</div>
                </div>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                    isOrdered
                      ? 'bg-[#6E1A14] text-[#FFF8EE]'
                      : entry && !isPaused
                      ? 'bg-[#FFF6EB] text-[#C84B24] border border-[#F5B041]/60'
                      : isPaused
                      ? 'bg-[#E3D5C8] text-[#241914]'
                      : 'text-[#695951]'
                  }`}
                >
                  {isOrdered
                    ? 'Đã đặt đơn'
                    : isPaused
                    ? 'Đang tạm dừng'
                    : entry
                    ? 'Đã lên lịch'
                    : closedInfo.closed
                    ? 'Đã đóng đơn'
                    : 'Chưa chọn'}
                </span>
              </div>

              {/* Body */}
              {entry && dish ? (
                <div className="space-y-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3D5C8]">
                    <img
                      src={resolveDishImage(dish.id, dish.imageUrl)}
                      alt={dish.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className={`text-sm font-semibold leading-snug ${isPaused ? 'text-[#695951]' : 'text-[#241914]'}`}>
                      {dish.name}
                    </h3>
                    <div className="text-xs font-semibold text-[#C84B24] mt-1 tabular-nums">
                      {formatVND(dish.price)}
                    </div>
                  </div>

                  {!isOrdered && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#695951] shrink-0" />
                      <select
                        value={entry.timeSlot}
                        onChange={(e) => handleChangeTimeSlot(dayObj.value, e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#E3D5C8] bg-[#FDF9F5] text-[11px] text-[#241914] outline-none focus:border-[#6E1A14]"
                      >
                        {DELIVERY_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <Calendar className="w-6 h-6 text-[#695951] mx-auto" />
                  <p className="text-xs text-[#695951]">Chưa có món cho ngày này</p>
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 border-t border-[#E8DDD4] space-y-2">
                {copySourceDay && copySourceDay !== dayObj.value && !isOrdered && !closedInfo.closed && (
                  <button
                    type="button"
                    onClick={() => handleCopyToDay(dayObj.value)}
                    className="w-full py-2 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-medium cursor-pointer"
                  >
                    Dán vào đây
                  </button>
                )}

                {selectedDayForAdd === dayObj.value ? (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleSetDayDish(dayObj.value, Number(e.target.value));
                    }}
                    onBlur={() => setSelectedDayForAdd(null)}
                    autoFocus
                    className="w-full px-2.5 py-2 rounded-xl border border-[#6E1A14] bg-[#FFF6EB] text-xs text-[#241914] outline-none"
                  >
                    <option value="">-- Chọn món --</option>
                    {mainDishes.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({formatVND(f.price)})
                      </option>
                    ))}
                  </select>
                ) : (
                  !isOrdered &&
                  !closedInfo.closed && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedDayForAdd(dayObj.value)}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-[#FFF6EB] hover:bg-[#F5B041]/25 border border-[#E3D5C8] text-xs font-medium text-[#6E1A14] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{entry ? 'Đổi món' : 'Thêm món'}</span>
                      </button>

                      {entry && (
                        <>
                          <button
                            type="button"
                            title="Sao chép món sang ngày khác"
                            onClick={() =>
                              setCopySourceDay(copySourceDay === dayObj.value ? null : dayObj.value)
                            }
                            className={`p-2 rounded-xl border cursor-pointer ${
                              copySourceDay === dayObj.value
                                ? 'bg-[#6E1A14] text-[#FFF8EE] border-[#6E1A14]'
                                : 'bg-[#FFFDF9] border-[#E3D5C8] text-[#241914]'
                            }`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={isPaused ? 'Tiếp tục ngày ăn' : 'Tạm dừng ngày ăn'}
                            onClick={() => handleTogglePause(dayObj.value)}
                            className="p-2 rounded-xl bg-[#FFFDF9] border border-[#E3D5C8] text-[#241914] cursor-pointer"
                          >
                            {isPaused ? (
                              <PlayCircle className="w-3.5 h-3.5 text-[#6E1A14]" />
                            ) : (
                              <PauseCircle className="w-3.5 h-3.5 text-[#695951]" />
                            )}
                          </button>
                          <button
                            type="button"
                            title="Xóa món"
                            onClick={() => handleRemoveDay(dayObj.value)}
                            className="p-2 rounded-xl bg-[#FFFDF9] border border-[#E3D5C8] text-[#C84B24] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )
                )}

                {isOrdered && entry?.orderId && (
                  <div className="text-[11px] text-[#6E1A14] font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-[#C84B24]" />
                    <span>Đã gắn đơn #{entry.orderId}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
