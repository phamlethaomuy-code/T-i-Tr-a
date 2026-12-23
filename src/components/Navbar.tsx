import React, { useState, useEffect } from 'react';
import { BrandLogo } from './BrandLogo';
import { NotificationCenter } from './NotificationCenter';
import type { AppNotification, Customer, Language, PageId } from '../types';
import {
  Award,
  BookOpen,
  Calendar,
  Home,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onJumpToDeals: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  cartCount: number;
  language: Language;
  activeCustomer: Customer | null;
  notifications: AppNotification[];
  onMarkNotifRead: (id: string) => void;
  onMarkAllNotifRead: () => void;
  onDeleteNotif: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  onJumpToDeals,
  onOpenCart,
  onOpenAuth,
  cartCount,
  activeCustomer,
  notifications,
  onMarkNotifRead,
  onMarkAllNotifRead,
  onDeleteNotif,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleJumpStory = () => {
    if (currentPage !== 'home') {
      onNavigate('home');
      setTimeout(() => {
        document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems = [
    {
      id: 'home' as const,
      label: 'Trang chủ',
      icon: Home,
      onClick: () => onNavigate('home'),
      isActive: currentPage === 'home',
    },
    {
      id: 'menu' as const,
      label: 'Thực đơn',
      icon: UtensilsCrossed,
      onClick: () => onNavigate('menu'),
      isActive: currentPage === 'menu',
    },
    {
      id: 'calendar' as const,
      label: 'Lịch ăn của tôi',
      icon: Calendar,
      onClick: () => onNavigate('calendar'),
      isActive: currentPage === 'calendar',
    },
    {
      id: 'member' as const,
      label: 'Gói suất ăn',
      icon: Award,
      onClick: () => onNavigate('member'),
      isActive: currentPage === 'member',
    },
    {
      id: 'group' as const,
      label: 'Đặt cơm nhóm',
      icon: Users,
      onClick: () => onNavigate('group'),
      isActive: currentPage === 'group',
    },
    {
      id: 'orders' as const,
      label: 'Đơn hàng',
      icon: Package,
      onClick: () => onNavigate('orders'),
      isActive: currentPage === 'orders',
    },
    {
      id: 'deals' as const,
      label: 'Ưu đãi',
      icon: Sparkles,
      onClick: onJumpToDeals,
      isActive: false,
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 bg-[#FFFDF9] border-b transition-shadow duration-200 ${
        scrolled
          ? 'border-[#D9C7B7] shadow-[0_10px_28px_rgba(62,12,9,0.10)]'
          : 'border-[#E3D5C8] shadow-[0_4px_14px_rgba(62,12,9,0.05)]'
      }`}
    >
      <div className="max-w-[1340px] mx-auto px-3 sm:px-6 h-[68px] flex items-center justify-between gap-2">
        {/* Zone 1: Brand Wordmark + Seal */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1A14]/30 rounded-xl shrink-0"
        >
          <BrandLogo size="sm" />
        </button>

        {/* Zone 2: Full 7 Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`px-2.5 xl:px-3 py-2 rounded-full text-[12.5px] xl:text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                item.isActive
                  ? 'bg-[#6E1A14] text-[#FFF8EE] font-semibold shadow-xs'
                  : 'text-[#241914] font-medium hover:bg-[#FFF6EB] hover:text-[#6E1A14]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Notification Bell, Account, Cart, Mobile Drawer Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <NotificationCenter
            notifications={notifications}
            onMarkRead={onMarkNotifRead}
            onMarkAllRead={onMarkAllNotifRead}
            onDelete={onDeleteNotif}
            onNavigate={onNavigate}
          />

          <button
            type="button"
            onClick={() => (activeCustomer ? onNavigate('account') : onOpenAuth())}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              currentPage === 'account'
                ? 'border-[#6E1A14] bg-[#6E1A14] text-[#FFF8EE]'
                : 'border-[#E3D5C8] bg-[#FFF6EB] hover:border-[#6E1A14] text-[#241914]'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0 text-[#C84B24]" />
            <span className="max-w-[96px] truncate">
              {activeCustomer ? activeCustomer.name.split(' ').slice(-2).join(' ') : 'Đăng nhập'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-xs"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#FFF8EE] shrink-0" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#F5B041] text-[#241914] text-[11px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Mở menu điều hướng"
            className="lg:hidden w-9 h-9 rounded-full border border-[#E3D5C8] bg-[#FFF6EB] hover:border-[#6E1A14] flex items-center justify-center text-[#241914] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Panel with ALL tabs & quick anchors */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E3D5C8] bg-[#FFFDF9] px-4 py-4 shadow-[0_18px_40px_rgba(62,12,9,0.14)] space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.onClick();
                    setMobileOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                    item.isActive
                      ? 'bg-[#6E1A14] text-[#FFF8EE]'
                      : 'bg-[#FFF6EB] border border-[#E3D5C8] text-[#241914] hover:border-[#6E1A14]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${item.isActive ? 'text-[#F5B041]' : 'text-[#C84B24]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                handleJumpStory();
                setMobileOpen(false);
              }}
              className="px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 bg-[#FFF6EB] border border-[#E3D5C8] text-[#241914] hover:border-[#6E1A14] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#C84B24]" />
              <span className="truncate">Câu chuyện</span>
            </button>
          </div>

          <div className="pt-2.5 border-t border-[#E3D5C8] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (activeCustomer) onNavigate('account');
                else onOpenAuth();
                setMobileOpen(false);
              }}
              className="px-3.5 py-2 rounded-xl border border-[#E3D5C8] bg-[#FFFDF9] text-xs text-[#241914] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#C84B24]" />
              <span>{activeCustomer ? activeCustomer.name : 'Đăng nhập / Đăng ký'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('admin');
                setMobileOpen(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#6E1A14] text-[#FFF8EE] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5B041]" />
              <span>Quản trị bếp</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
