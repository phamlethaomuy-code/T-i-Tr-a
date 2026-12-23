import React, { useState, useEffect } from 'react';
import type {
  AppNotification,
  CalendarEntry,
  CartItem,
  Customer,
  DishCustomizations,
  FoodItem,
  Language,
  Order,
  OrderStatus,
  PackageCatalogItem,
  PageId,
  PointHistoryEntry,
  ReviewItem,
  UserPackage,
  Voucher,
} from './types';
import {
  buildCartItemKey,
  calculateCustomizationExtra,
  DEFAULT_CUSTOMIZATIONS,
  DEFAULT_PACKAGES,
  DEFAULT_VOUCHERS,
  getDayOptions,
  getWorkweekOptions,
  INITIAL_CUSTOMERS,
  INITIAL_DEMO_PACKAGES,
  INITIAL_FOODS,
} from './data/initialData';
import { api, setAuthToken } from './services/api';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthGate } from './components/AuthGate';
import { HomeView, type QuickReservationPayload } from './components/HomeView';
import { MenuView } from './components/MenuView';
import { LunchCalendarView } from './components/LunchCalendarView';
import { CheckoutView } from './components/CheckoutView';
import { OrdersView } from './components/OrdersView';
import { MemberView } from './components/MemberView';
import { GroupOrderView } from './components/GroupOrderView';
import { AccountView } from './components/AccountView';
import { SettingsView } from './components/SettingsView';
import { AdminView } from './components/AdminView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SmartCartDrawer } from './components/SmartCartDrawer';
import { AiAssistantWidget } from './components/AiAssistantWidget';

export default function App() {
  const dayOptions = getDayOptions();

  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [foods, setFoods] = useState<FoodItem[]>(INITIAL_FOODS);
  const [packageCatalog, setPackageCatalog] = useState<PackageCatalogItem[]>(DEFAULT_PACKAGES);
  const [vouchers, setVouchers] = useState<Voucher[]>(DEFAULT_VOUCHERS);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [packages, setPackages] = useState<UserPackage[]>(INITIAL_DEMO_PACKAGES);
  const [calendarEntries, setCalendarEntries] = useState<CalendarEntry[]>([]);
  const [pointHistory, setPointHistory] = useState<PointHistoryEntry[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [adminHasClaimedPasscode, setAdminHasClaimedPasscode] = useState<boolean>(true);

  const [language, setLanguage] = useState<Language>(() => {
    try {
      return (localStorage.getItem('tt_customer_language') as Language) || 'vi';
    } catch {
      return 'vi';
    }
  });

  const [initialGroupCode] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('group')?.toUpperCase() || null;
    } catch {
      return null;
    }
  });

  const [activePage, setActivePage] = useState<PageId>(() =>
    initialGroupCode ? 'group' : 'home'
  );
  const [activeDay, setActiveDay] = useState<string>(dayOptions[0]?.value || '');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('tt_cart_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [detailFood, setDetailFood] = useState<FoodItem | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem('tt_cart_v2', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('tt_customer_language', language);
    } catch {}
    document.documentElement.lang = language;
  }, [language]);

  const loadBootstrap = async () => {
    try {
      const data = await api.bootstrap();
      setFoods(data.foods);
      setPackageCatalog(data.packageCatalog);
      setVouchers(data.vouchers);
      setReviews(data.reviews);
      setActiveCustomer(data.customer);
      setOrders(data.orders);
      setPackages(data.packages);
      setCalendarEntries(data.calendar);
      setPointHistory(data.pointHistory);
      setNotifications(data.notifications);
      setAdminHasClaimedPasscode(data.adminHasClaimedPasscode);
    } catch {
      // Keep client fallback gracefully if backend is momentarily restarting
    }
  };

  useEffect(() => {
    loadBootstrap();
  }, []);

  // Realtime SSE subscription
  useEffect(() => {
    const es = new EventSource('/api/events');

    es.addEventListener('order_created', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data);
        if (payload?.order) {
          setOrders((prev) => {
            if (prev.some((o) => o.id === payload.order.id)) return prev;
            return [payload.order, ...prev];
          });
        }
      } catch {}
    });

    es.addEventListener('order_updated', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data);
        if (payload?.order) {
          setOrders((prev) =>
            prev.map((o) => (o.id === payload.order.id ? payload.order : o))
          );
        }
      } catch {}
    });

    es.addEventListener('notification', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data);
        if (payload?.notification) {
          setNotifications((prev) => {
            if (prev.some((n) => n.id === payload.notification.id)) return prev;
            return [payload.notification, ...prev];
          });
        }
      } catch {}
    });

    return () => {
      es.close();
    };
  }, []);

  // Auth Handlers
  const handleLoginSuccess = async (token: string, customer: Customer) => {
    setAuthToken(token);
    setActiveCustomer(customer);
    setAuthModalOpen(false);
    await loadBootstrap();
  };

  const handleLogout = async () => {
    setAuthToken(null);
    setActiveCustomer(null);
    setPointHistory([]);
    await loadBootstrap();
    setActivePage('home');
    showToast('Bạn đã đăng xuất tài khoản');
  };

  // Cart Helpers
  const handleAddToCart = (food: FoodItem) => {
    const custom = { ...DEFAULT_CUSTOMIZATIONS };
    const unitPrice = food.price;
    const key = buildCartItemKey(food.id, custom, activeDay);

    setCart((prev) => {
      const existing = prev.find((i) => (i.cartItemKey || String(i.id)) === key);
      if (existing) {
        return prev.map((i) =>
          (i.cartItemKey || String(i.id)) === key ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          ...food,
          cartItemKey: key,
          qty: 1,
          unitPrice,
          deliveryDay: activeDay,
          deliveryTime: '10:30 – 11:00',
          customizations: custom,
        },
      ];
    });
    showToast(`Đã thêm "${food.name}" vào giỏ hàng`);
  };

  const handleAddCustomizedToCart = (
    food: FoodItem,
    qty: number,
    customizations: DishCustomizations,
    deliveryDay: string,
    deliveryTime: string,
    buyNow = false
  ) => {
    const extra = calculateCustomizationExtra(customizations);
    const unitPrice = food.price + extra;
    const key = buildCartItemKey(food.id, customizations, deliveryDay);

    setCart((prev) => {
      const existing = prev.find((i) => (i.cartItemKey || String(i.id)) === key);
      if (existing) {
        return prev.map((i) =>
          (i.cartItemKey || String(i.id)) === key
            ? { ...i, qty: i.qty + qty, deliveryTime, unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          ...food,
          cartItemKey: key,
          qty,
          unitPrice,
          deliveryDay,
          deliveryTime,
          customizations,
        },
      ];
    });

    setDetailFood(null);
    if (buyNow) {
      setActivePage('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showToast(`Đã thêm ${qty}x "${food.name}" vào giỏ hàng`);
    }
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          const key = item.cartItemKey || String(item.id);
          if (key === cartKey) {
            return { ...item, qty: item.qty + delta };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveCartItem = (cartKey: string) => {
    setCart((prev) =>
      prev.filter((item) => (item.cartItemKey || String(item.id)) !== cartKey)
    );
  };

  const cartCountMap: Record<number, number> = {};
  cart.forEach((item) => {
    cartCountMap[item.id] = (cartCountMap[item.id] || 0) + item.qty;
  });
  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Favorites
  const handleToggleFavorite = async (foodId: number) => {
    if (!activeCustomer) {
      showToast('Đăng nhập để lưu món ăn yêu thích vào tài khoản.');
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await api.toggleFavorite(foodId);
      setActiveCustomer((prev) =>
        prev ? { ...prev, favoriteFoodIds: res.favoriteFoodIds } : prev
      );
      showToast(res.added ? 'Đã thêm vào Món yêu thích' : 'Đã bỏ khỏi Món yêu thích');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật yêu thích');
    }
  };

  // Calendar handlers
  const handleSaveCalendarEntries = async (nextEntries: CalendarEntry[]) => {
    setCalendarEntries(nextEntries);
    if (activeCustomer) {
      const res = await api.saveCalendar(nextEntries);
      setCalendarEntries(res.calendar);
    }
  };

  const handleUpdateCalendarDay = async (day: string, foodId: number) => {
    const existing = calendarEntries.find((e) => e.day === day);
    let nextEntries: CalendarEntry[];
    if (existing) {
      nextEntries = calendarEntries.map((e) =>
        e.day === day ? { ...e, foodId, paused: false, status: 'planned' } : e
      );
    } else {
      nextEntries = [
        ...calendarEntries,
        {
          id: 'CAL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          day,
          foodId,
          qty: 1,
          timeSlot: '10:30 – 11:00',
          status: 'planned',
        },
      ];
    }
    try {
      await handleSaveCalendarEntries(nextEntries);
      const dish = foods.find((f) => f.id === foodId);
      showToast(`Đã chọn "${dish?.name || 'món ăn'}" cho ngày ${day}`);
    } catch {
      showToast('Đã cập nhật lịch dự kiến.');
    }
  };

  const handleQuickReserveLunch = async (payload: QuickReservationPayload) => {
    const dish = foods.find((f) => f.id === payload.foodId) || foods[0];
    if (!dish) return;
    const custom: DishCustomizations = {
      ...DEFAULT_CUSTOMIZATIONS,
      kitchenNote: payload.note,
    };
    const key = buildCartItemKey(dish.id, custom, payload.day);

    setCart((prev) => {
      const existing = prev.find((i) => (i.cartItemKey || String(i.id)) === key);
      if (existing) {
        return prev.map((i) =>
          (i.cartItemKey || String(i.id)) === key
            ? { ...i, qty: i.qty + payload.qty, deliveryTime: payload.timeSlot }
            : i
        );
      }
      return [
        ...prev,
        {
          ...dish,
          cartItemKey: key,
          qty: payload.qty,
          unitPrice: dish.price,
          deliveryDay: payload.day,
          deliveryTime: payload.timeSlot,
          customizations: custom,
        },
      ];
    });

    const existingCal = calendarEntries.find((e) => e.day === payload.day);
    const nextCal: CalendarEntry[] = existingCal
      ? calendarEntries.map((e) =>
          e.day === payload.day
            ? {
                ...e,
                foodId: dish.id,
                qty: payload.qty,
                timeSlot: payload.timeSlot,
                customizations: custom,
                paused: false,
                status: 'planned',
              }
            : e
        )
      : [
          ...calendarEntries,
          {
            id: 'CAL-RES-' + Date.now().toString(36),
            day: payload.day,
            foodId: dish.id,
            qty: payload.qty,
            timeSlot: payload.timeSlot,
            customizations: custom,
            status: 'planned',
          },
        ];

    try {
      await handleSaveCalendarEntries(nextCal);
    } catch {}
    showToast(`Đã đặt lịch ${payload.qty} suất "${dish.name}" ngày ${payload.day} (${payload.timeSlot})!`);
  };

  const handleBatchCheckoutFromCalendar = (selectedEntries: CalendarEntry[]) => {
    const itemsToAdd: CartItem[] = [];
    for (const entry of selectedEntries) {
      const dish = foods.find((f) => f.id === entry.foodId);
      if (!dish || dish.isAvailable === false) continue;
      const custom = entry.customizations || { ...DEFAULT_CUSTOMIZATIONS };
      const extra = calculateCustomizationExtra(custom);
      itemsToAdd.push({
        ...dish,
        cartItemKey: buildCartItemKey(dish.id, custom, entry.day),
        qty: entry.qty,
        unitPrice: dish.price + extra,
        deliveryDay: entry.day,
        deliveryTime: entry.timeSlot,
        customizations: custom,
      });
    }
    if (itemsToAdd.length === 0) {
      showToast('Không có món hợp lệ để đưa vào giỏ hàng.');
      return;
    }
    setCart(itemsToAdd);
    if (selectedEntries[0]?.day) {
      setActiveDay(selectedEntries[0].day);
    }
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Đã chuyển ${itemsToAdd.length} bữa từ Lịch ăn sang thanh toán.`);
  };

  const handleApplySuggestedPlan = async (
    plan: { dayIndex: number; foodId: number; reason: string }[]
  ) => {
    const workdays = getWorkweekOptions();
    const nextEntries = [...calendarEntries];

    plan.forEach((step) => {
      const targetDay = workdays[step.dayIndex]?.value;
      if (!targetDay) return;
      const idx = nextEntries.findIndex((e) => e.day === targetDay);
      const updatedEntry: CalendarEntry = {
        id: idx >= 0 ? nextEntries[idx].id : 'CAL-AI-' + step.dayIndex + '-' + Date.now(),
        day: targetDay,
        foodId: step.foodId,
        qty: 1,
        timeSlot: '10:30 – 11:00',
        status: 'planned',
      };
      if (idx >= 0) nextEntries[idx] = updatedEntry;
      else nextEntries.push(updatedEntry);
    });

    try {
      await handleSaveCalendarEntries(nextEntries);
      setActivePage('calendar');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Đã áp dụng thực đơn tuần gợi ý vào Lịch ăn của bạn!');
    } catch {
      showToast('Đã cập nhật thực đơn gợi ý.');
    }
  };

  // Orders & Checkout
  const handleOrderCreated = async (
    order: Order,
    updatedPackage?: UserPackage,
    updatedCustomer?: Customer | null
  ) => {
    setOrders((prev) => {
      if (prev.some((o) => o.id === order.id)) {
        return prev.map((o) => (o.id === order.id ? order : o));
      }
      return [order, ...prev];
    });
    if (updatedPackage) {
      setPackages((prev) =>
        prev.map((p) => (p.id === updatedPackage.id ? updatedPackage : p))
      );
    }
    if (updatedCustomer) {
      setActiveCustomer(updatedCustomer);
    }
    setCart([]);
    setAppliedVoucher(null);
    if (activeCustomer) {
      api
        .getLoyalty()
        .then((l) => {
          setPointHistory(l.pointHistory);
        })
        .catch(() => {});
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderId) return;
    const id = cancelOrderId;
    setCancelOrderId(null);
    try {
      const res = await api.cancelOrder(id);
      setOrders((prev) => prev.map((o) => (o.id === id ? res.order : o)));
      if (res.updatedPackage) {
        setPackages((prev) =>
          prev.map((p) => (p.id === res.updatedPackage!.id ? res.updatedPackage! : p))
        );
      }
      showToast(
        res.updatedPackage
          ? `Đã hủy đơn #${id} và hoàn lại số dư vào thẻ ăn thành viên.`
          : `Đã hủy đơn hàng #${id}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể hủy đơn hàng');
    }
  };

  const handleReorder = (order: Order) => {
    const cloned: CartItem[] = order.items.map((it) => {
      const freshFood = foods.find((f) => f.id === it.id) || it;
      const custom = it.customizations || { ...DEFAULT_CUSTOMIZATIONS };
      return {
        ...freshFood,
        cartItemKey: buildCartItemKey(freshFood.id, custom, activeDay),
        qty: it.qty,
        unitPrice: freshFood.price + calculateCustomizationExtra(custom),
        deliveryDay: activeDay,
        deliveryTime: order.time || '10:30 – 11:00',
        customizations: custom,
      };
    });
    setCart(cloned);
    setCartDrawerOpen(true);
    showToast(`Đã đưa các món từ đơn #${order.id} vào giỏ hàng`);
  };

  // Notifications
  const handleMarkNotifRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    api.markNotificationRead(id).catch(() => {});
  };

  const handleMarkAllNotifRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    api.markAllNotificationsRead().catch(() => {});
  };

  const handleDeleteNotif = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    api.deleteNotification(id).catch(() => {});
  };

  // Admin synced handlers
  const handleAdminUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await api.updateOrderStatus(orderId, newStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      showToast(`Đã cập nhật trạng thái đơn #${orderId} sang "${newStatus}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái');
    }
  };

  const handleAdminBulkStatus = async (orderIds: string[], newStatus: OrderStatus) => {
    await Promise.all(orderIds.map((id) => handleAdminUpdateOrderStatus(id, newStatus)));
  };

  const handleAdminAddFood = async (newFoodData: Omit<FoodItem, 'id'>) => {
    try {
      const res = await api.addFood(newFoodData);
      setFoods((prev) => [...prev, res.food]);
      showToast(`Đã thêm món "${res.food.name}" vào thực đơn`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể thêm món');
    }
  };

  const handleAdminUpdateFood = async (foodId: number, updated: Partial<FoodItem>) => {
    try {
      const res = await api.updateFood(foodId, updated);
      setFoods((prev) => prev.map((f) => (f.id === foodId ? res.food : f)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật món');
    }
  };

  const handleAdminRemoveFood = async (foodId: number) => {
    try {
      await api.deleteFood(foodId);
      setFoods((prev) => prev.filter((f) => f.id !== foodId));
      showToast('Đã xóa món khỏi thực đơn');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa món');
    }
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToDeals = () => {
    setActivePage('home');
    setTimeout(() => {
      document.getElementById('vouchers')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const customerPastOrdersCount = activeCustomer
    ? orders.filter(
        (o) =>
          o.status !== 'Đã hủy' &&
          (o.customerId === activeCustomer.id || o.phone === activeCustomer.phone)
      ).length
    : 0;

  const personalVouchers = activeCustomer
    ? vouchers.filter((v) => v.ownerCustomerId === activeCustomer.id)
    : [];

  return (
    <div className="min-h-screen bg-[#FDF9F5] text-[#241914] flex flex-col">
      <Navbar
        currentPage={activePage}
        onNavigate={handleNavigate}
        onJumpToDeals={handleJumpToDeals}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        cartCount={totalCartCount}
        language={language}
        activeCustomer={activeCustomer}
        notifications={notifications}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifRead={handleMarkAllNotifRead}
        onDeleteNotif={handleDeleteNotif}
      />

      <main className="w-full flex-1">
        {activePage === 'home' ? (
          <HomeView
            foods={foods}
            vouchers={vouchers}
            reviews={reviews}
            orders={orders}
            calendarEntries={calendarEntries}
            activeCustomer={activeCustomer}
            cartCountMap={cartCountMap}
            language={language}
            onAddToCart={handleAddToCart}
            onOpenDetail={setDetailFood}
            onToggleFavorite={handleToggleFavorite}
            onUpdateCalendarDay={handleUpdateCalendarDay}
            onQuickReserveLunch={handleQuickReserveLunch}
            onNavigate={handleNavigate}
          />
        ) : (
          <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 py-7 sm:py-10">
            {activePage === 'menu' && (
              <MenuView
                foods={foods}
                activeDay={activeDay}
                activeCustomer={activeCustomer}
                cartCountMap={cartCountMap}
                onSelectDay={setActiveDay}
                onAddToCart={handleAddToCart}
                onOpenDetail={setDetailFood}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

        {activePage === 'calendar' && (
          <LunchCalendarView
            foods={foods}
            entries={calendarEntries}
            activeCustomer={activeCustomer}
            onSaveEntries={handleSaveCalendarEntries}
            onBatchCheckout={handleBatchCheckoutFromCalendar}
            onNavigate={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToast={showToast}
          />
        )}

        {activePage === 'checkout' && (
          <CheckoutView
            cart={cart}
            vouchers={vouchers}
            appliedVoucher={appliedVoucher}
            activeCustomer={activeCustomer}
            packages={packages}
            orders={orders}
            activeDay={activeDay}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onApplyVoucher={setAppliedVoucher}
            onOrderCreated={handleOrderCreated}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}

        {activePage === 'orders' && (
          <OrdersView
            orders={orders}
            onCancelOrder={(id) => setCancelOrderId(id)}
            onReorder={handleReorder}
            onReviewSubmitted={(rev) => {
              setReviews((prev) => [rev, ...prev]);
              loadBootstrap();
            }}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}

        {activePage === 'member' && (
          <MemberView
            catalog={packageCatalog}
            packages={packages}
            activeCustomer={activeCustomer}
            pointHistory={pointHistory}
            personalVouchers={personalVouchers}
            onBuyPackageSuccess={(pkg, updatedCust) => {
              setPackages((prev) => [pkg, ...prev]);
              setActiveCustomer(updatedCust);
              loadBootstrap();
            }}
            onLoyaltyRedeemed={(voucher, updatedCust, history) => {
              setVouchers((prev) => [voucher, ...prev]);
              setActiveCustomer(updatedCust);
              setPointHistory(history);
            }}
            onNavigate={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToast={showToast}
          />
        )}

        {activePage === 'group' && (
          <GroupOrderView
            foods={foods}
            activeCustomer={activeCustomer}
            initialRoomCode={initialGroupCode}
            onOrderCreated={(order) => {
              setOrders((prev) => [order, ...prev]);
            }}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}

        {activePage === 'account' && (
          <AccountView
            activeCustomer={activeCustomer}
            foods={foods}
            orders={orders}
            packages={packages}
            personalVouchers={personalVouchers}
            cartCountMap={cartCountMap}
            onCustomerUpdated={setActiveCustomer}
            onLogout={handleLogout}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToggleFavorite={handleToggleFavorite}
            onAddToCart={handleAddToCart}
            onOpenDetail={setDetailFood}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView
            activeCustomer={activeCustomer}
            language={language}
            onSetLanguage={setLanguage}
            onCustomerUpdated={setActiveCustomer}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={handleNavigate}
            onToast={showToast}
          />
        )}

        {activePage === 'admin' && (
          <AdminView
            orders={orders}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
            onBulkUpdateOrderStatus={handleAdminBulkStatus}
            onAddOrder={(newOrd) => setOrders((prev) => [newOrd, ...prev])}
            foods={foods}
            onAddFood={handleAdminAddFood}
            onUpdateFood={handleAdminUpdateFood}
            onRemoveFood={handleAdminRemoveFood}
            onResetFoods={() => {
              setFoods(INITIAL_FOODS);
              showToast('Đã đồng bộ lại thực đơn mặc định.');
            }}
            packages={packages}
            onUpdatePackages={setPackages}
            packageCatalog={packageCatalog}
            onUpdatePackageCatalog={setPackageCatalog}
            customers={customers}
            onUpdateCustomers={setCustomers}
            onToast={showToast}
            onNavigateHome={() => handleNavigate('home')}
            onSeedDemoData={() => loadBootstrap()}
            onClearOrders={() => setOrders([])}
              adminHasClaimedPasscode={adminHasClaimedPasscode}
              onAdminClaimed={() => setAdminHasClaimedPasscode(true)}
            />
            )}
          </div>
        )}
      </main>

      <Footer onNavigate={handleNavigate} onJumpToDeals={handleJumpToDeals} />

      {/* Product Detail Modal */}
      <ProductDetailModal
        food={detailFood}
        reviews={reviews}
        isFavorite={Boolean(
          detailFood && activeCustomer?.favoriteFoodIds?.includes(detailFood.id)
        )}
        defaultDay={activeDay}
        onClose={() => setDetailFood(null)}
        onToggleFavorite={handleToggleFavorite}
        onAddToCalendarDay={handleUpdateCalendarDay}
        onAddCustomizedToCart={handleAddCustomizedToCart}
      />

      {/* Smart Slide-over Cart Drawer */}
      <SmartCartDrawer
        open={cartDrawerOpen}
        cart={cart}
        vouchers={vouchers}
        appliedVoucher={appliedVoucher}
        customerPastOrdersCount={customerPastOrdersCount}
        activeDay={activeDay}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyVoucher={setAppliedVoucher}
        onProceedToCheckout={() => {
          setCartDrawerOpen(false);
          handleNavigate('checkout');
        }}
        onNavigateMenu={() => {
          setCartDrawerOpen(false);
          handleNavigate('menu');
        }}
        onToast={showToast}
      />

      {/* Auth Modal Overlay */}
      {authModalOpen && (
        <AuthGate
          mode="modal"
          onLoginSuccess={handleLoginSuccess}
          onCloseOrGuest={() => setAuthModalOpen(false)}
          onToast={showToast}
        />
      )}

      {/* Cancel Order Confirmation Modal */}
      {cancelOrderId && (
        <div className="fixed inset-0 z-50 bg-[#241914]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-[24px] max-w-sm w-full p-6 border border-[#E3D5C8] shadow-2xl space-y-4">
            <h3 className="font-editorial text-2xl font-semibold text-[#6E1A14]">
              Xác nhận hủy đơn #{cancelOrderId}
            </h3>
            <p className="text-xs text-[#695951] leading-relaxed">
              Nếu hủy trước 07:00 sáng ngày giao cơm, hệ thống sẽ tự động hoàn tiền/suất ăn về thẻ thành viên của bạn.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCancelOrderId(null)}
                className="flex-1 py-2.5 rounded-full border border-[#E3D5C8] bg-[#FFF6EB] text-xs font-semibold text-[#241914] hover:border-[#6E1A14] cursor-pointer"
              >
                Giữ lại đơn
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelOrder}
                className="flex-1 py-2.5 rounded-full bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer"
              >
                Xác nhận hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating TỚI CHƯA AI Assistant */}
      {activePage !== 'admin' && (
        <AiAssistantWidget
          foods={foods}
          onAddToCart={handleAddToCart}
          onOpenDetail={setDetailFood}
          onApplySuggestedPlan={handleApplySuggestedPlan}
          onNavigate={handleNavigate}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-animate fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#3E0C09] text-[#FFF8EE] text-xs sm:text-sm font-semibold px-6 py-3 rounded-full shadow-2xl border border-[#F5B041]/60">
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
