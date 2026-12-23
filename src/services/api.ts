import type {
  AppNotification,
  CalendarEntry,
  Customer,
  DishCustomizations,
  FoodItem,
  GroupOrderRoom,
  LoyaltyTier,
  Order,
  OrderStatus,
  PackageCatalogItem,
  PageId,
  PointHistoryEntry,
  ReviewItem,
  UserPackage,
  Voucher,
} from '../types';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (memoryAuthToken) {
    headers['Authorization'] = `Bearer ${memoryAuthToken}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (${res.status})`);
  }
  return data as T;
}

export interface BootstrapResponse {
  foods: FoodItem[];
  packageCatalog: PackageCatalogItem[];
  vouchers: Voucher[];
  reviews: ReviewItem[];
  customer: Customer | null;
  orders: Order[];
  packages: UserPackage[];
  calendar: CalendarEntry[];
  pointHistory: PointHistoryEntry[];
  notifications: AppNotification[];
  adminHasClaimedPasscode: boolean;
}

export const api = {
  bootstrap: () => request<BootstrapResponse>('/api/bootstrap'),

  login: (identity: string, password: string) =>
    request<{ token: string; customer: Customer }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identity, password }),
    }),

  demoLogin: (customerId?: string) =>
    request<{ token: string; customer: Customer }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ customerId }),
    }),

  register: (payload: { name: string; email: string; phone: string; password: string }) =>
    request<{ token: string; customer: Customer }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProfile: (payload: Partial<Customer>) =>
    request<{ customer: Customer }>('/api/account/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (oldPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/api/account/password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword, newPassword }),
    }),

  toggleFavorite: (foodId: number) =>
    request<{ favoriteFoodIds: number[]; added: boolean }>('/api/account/favorites', {
      method: 'POST',
      body: JSON.stringify({ foodId }),
    }),

  addAddress: (payload: {
    label: string;
    recipientName: string;
    phone: string;
    address: string;
    isDefault?: boolean;
  }) =>
    request<{ savedAddresses: Customer['savedAddresses']; customer: Customer }>(
      '/api/account/addresses',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  deleteAddress: (id: string) =>
    request<{ savedAddresses: Customer['savedAddresses'] }>(`/api/account/addresses/${id}`, {
      method: 'DELETE',
    }),

  submitReview: (payload: { foodId: number; rating: number; comment: string; orderId?: string }) =>
    request<{ review: ReviewItem; food: FoodItem }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: {
    name: string;
    phone: string;
    address: string;
    day: string;
    time: string;
    note: string;
    payment: string;
    items: unknown[];
    voucherCode?: string | null;
    paymentConfirmed?: boolean;
    groupOrderCode?: string;
  }) =>
    request<{
      order: Order;
      updatedPackage?: UserPackage;
      customer: Customer | null;
      foods: FoodItem[];
    }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmOrderPayment: (orderId: string, referenceCode: string) =>
    request<{ order: Order; customer: Customer | null }>(
      `/api/orders/${orderId}/confirm-payment`,
      {
        method: 'POST',
        body: JSON.stringify({ referenceCode }),
      }
    ),

  cancelOrder: (orderId: string) =>
    request<{ order: Order; updatedPackage?: UserPackage }>(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
    }),

  updateOrderStatus: (orderId: string, status: OrderStatus) =>
    request<{ order: Order }>(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  submitOrderSupport: (orderId: string, subject: string, message: string) =>
    request<{ ticket: { id: string } }>(`/api/orders/${orderId}/support`, {
      method: 'POST',
      body: JSON.stringify({ subject, message }),
    }),

  saveCalendar: (entries: CalendarEntry[]) =>
    request<{ calendar: CalendarEntry[] }>('/api/calendar', {
      method: 'PUT',
      body: JSON.stringify({ entries }),
    }),

  getLoyalty: () =>
    request<{
      points: number;
      tier: LoyaltyTier;
      lifetimeSpend: number;
      pointHistory: PointHistoryEntry[];
      personalVouchers: Voucher[];
    }>('/api/loyalty'),

  redeemLoyalty: (rewardId: string) =>
    request<{
      voucher: Voucher;
      customer: Customer;
      pointHistory: PointHistoryEntry[];
    }>('/api/loyalty/redeem', {
      method: 'POST',
      body: JSON.stringify({ rewardId }),
    }),

  buyPackage: (catalogId: string, paymentConfirmed: boolean) =>
    request<{ package: UserPackage; customer: Customer }>('/api/packages/buy', {
      method: 'POST',
      body: JSON.stringify({ catalogId, paymentConfirmed }),
    }),

  createGroupOrder: (payload: {
    title: string;
    hostName: string;
    deliveryDay: string;
    deliveryTime: string;
    deliveryAddress: string;
  }) =>
    request<{ room: GroupOrderRoom; participantId: string }>('/api/group-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getGroupOrder: (code: string) =>
    request<{ room: GroupOrderRoom }>(`/api/group-orders/${encodeURIComponent(code)}`),

  joinGroupOrder: (code: string, name: string, participantId?: string) =>
    request<{ room: GroupOrderRoom; participantId: string }>(
      `/api/group-orders/${encodeURIComponent(code)}/join`,
      {
        method: 'POST',
        body: JSON.stringify({ name, participantId }),
      }
    ),

  mutateGroupItem: (
    code: string,
    payload: {
      participantId: string;
      participantName: string;
      foodId?: number;
      qty?: number;
      customizations?: DishCustomizations;
      note?: string;
      removeItemId?: string;
    }
  ) =>
    request<{ room: GroupOrderRoom }>(`/api/group-orders/${encodeURIComponent(code)}/items`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmGroupOrder: (
    code: string,
    payload: { participantId: string; phone?: string; payment?: string }
  ) =>
    request<{ room: GroupOrderRoom; order: Order }>(
      `/api/group-orders/${encodeURIComponent(code)}/confirm`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  deleteNotification: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${id}`, { method: 'DELETE' }),

  verifyAdmin: (passcode: string) =>
    request<{ ok: boolean; needsClaim?: boolean }>('/api/admin/verify', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  claimAdminPasscode: (passcode: string) =>
    request<{ ok: boolean }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  addFood: (food: Omit<FoodItem, 'id'>) =>
    request<{ food: FoodItem }>('/api/foods', {
      method: 'POST',
      body: JSON.stringify(food),
    }),

  updateFood: (id: number, updated: Partial<FoodItem>) =>
    request<{ food: FoodItem }>(`/api/foods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    }),

  deleteFood: (id: number) =>
    request<{ ok: boolean }>(`/api/foods/${id}`, { method: 'DELETE' }),

  aiChat: (message: string, history: { role: 'user' | 'model'; text: string }[]) =>
    request<{
      reply: string;
      recommendedDishIds: number[];
      suggestedWeeklyPlan?: { dayIndex: number; foodId: number; reason: string }[];
      suggestedAction?: { label: string; page: PageId };
    }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),
};
