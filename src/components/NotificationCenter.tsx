import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, Trash2, Package, Calendar, Gift, Award, Info, X } from 'lucide-react';
import type { AppNotification, NotificationCategory, PageId } from '../types';

interface NotificationCenterProps {
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  onNavigate: (page: PageId) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onNavigate,
}) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const getCategoryIcon = (cat: NotificationCategory) => {
    switch (cat) {
      case 'order_new':
      case 'order_status':
        return <Package className="w-4 h-4 text-[#6E1A14]" />;
      case 'lunch_reminder':
        return <Calendar className="w-4 h-4 text-[#C84B24]" />;
      case 'voucher':
      case 'promotion':
        return <Gift className="w-4 h-4 text-[#C84B24]" />;
      case 'loyalty':
        return <Award className="w-4 h-4 text-[#6E1A14]" />;
      default:
        return <Info className="w-4 h-4 text-[#695951]" />;
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Trung tâm thông báo"
        className="relative w-9 h-9 rounded-full border border-[#E3D5C8] bg-[#FFF6EB] hover:border-[#6E1A14] text-[#241914] flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4 text-[#6E1A14]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C84B24] border border-[#FFFDF9] text-[#FFF8EE] text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-[340px] sm:w-[380px] max-w-[calc(100vw-24px)] bg-[#FFFDF9] rounded-[20px] border border-[#E3D5C8] shadow-[0_20px_48px_rgba(62,12,9,0.18)] z-50 overflow-hidden text-[#241914]">
          <div className="px-4 py-3.5 border-b border-[#E3D5C8] flex items-center justify-between bg-[#FFF6EB]">
            <div>
              <h3 className="font-editorial text-lg font-semibold text-[#6E1A14]">Thông báo</h3>
              <p className="text-[11px] text-[#695951]">
                {unreadCount > 0 ? `${unreadCount} thông báo chưa đọc` : 'Đã cập nhật mới nhất'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-xs font-semibold text-[#6E1A14] hover:text-[#C84B24] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Đọc tất cả</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-[#695951] hover:text-[#6E1A14] cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[360px] overflow-y-auto divide-y divide-[#E3D5C8]">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[#695951]">
                Chưa có thông báo nào.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3.5 transition-colors flex items-start gap-3 ${
                    n.read ? 'bg-[#FFFDF9]' : 'bg-[#FFF6EB]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#FFFDF9] border border-[#E3D5C8] flex items-center justify-center shrink-0 mt-0.5">
                    {getCategoryIcon(n.category)}
                  </div>
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => {
                      onMarkRead(n.id);
                      if (n.targetPage) {
                        onNavigate(n.targetPage);
                        setOpen(false);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs leading-snug truncate ${
                          n.read ? 'font-medium text-[#241914]' : 'font-semibold text-[#6E1A14]'
                        }`}
                      >
                        {n.title}
                      </span>
                      {!n.read && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#F5B041] text-[#241914] text-[10px] font-bold shrink-0">
                          Mới
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#695951] mt-0.5 line-clamp-2 leading-relaxed">
                      {n.message}
                    </p>
                    <div className="text-[11px] text-[#695951] mt-1">{n.createdAt}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(n.id)}
                    aria-label="Xóa thông báo"
                    className="p-1.5 text-[#695951] hover:text-[#C84B24] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
