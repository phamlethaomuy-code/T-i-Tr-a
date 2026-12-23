export type CategoryType =
  | 'Tất cả'
  | 'Cơm gà'
  | 'Cơm thịt'
  | 'Cơm bò'
  | 'Cơm cá'
  | 'Món chay'
  | 'Món nước'
  | 'Món khô'
  | 'Món thêm'
  | 'Healthy'
  | 'Ít calo'
  | 'Nhiều protein';

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
}

export interface FoodItem {
  id: number;
  name: string;
  cat: string;
  subCategory?: string;
  price: number;
  originalPrice?: number;
  emoji: string;
  desc: string;
  bg?: string;
  tag?: string;
  imageUrl?: string;
  gallery?: string[];
  isAvailable?: boolean;
  stock?: number;
  ingredients?: string[];
  nutrition?: NutritionInfo;
  dietTags?: string[];
  rating?: number;
  reviewCount?: number;
  popularity?: number;
}

export type RicePortion = 'Bình thường' | 'Ít cơm' | 'Thêm cơm';
export type SpiceLevel = 'Không cay' | 'Cay vừa' | 'Cay nhiều';

export interface DishCustomizations {
  ricePortion: RicePortion;
  toppings: string[];
  spiceLevel: SpiceLevel;
  noOnion: boolean;
  noChili: boolean;
  kitchenNote: string;
}

export interface CartItem extends FoodItem {
  cartItemKey?: string;
  qty: number;
  unitPrice?: number;
  deliveryDay?: string;
  deliveryTime?: string;
  customizations?: DishCustomizations;
}

export type OrderStatus =
  | 'Chờ xác nhận'
  | 'Đã xác nhận'
  | 'Đang chuẩn bị'
  | 'Đang đóng gói'
  | 'Đang giao'
  | 'Đã giao'
  | 'Đã hủy'
  | 'Giao thất bại';

export interface OrderTimelineStep {
  status: OrderStatus;
  label: string;
  description: string;
  timestamp: string;
  completed: boolean;
}

export interface Voucher {
  id: string;
  code: string;
  title: string;
  description: string;
  badge: string;
  discountType: 'first_order' | 'group_order' | 'wednesday' | 'loyalty_reward' | 'percent';
  percent: number;
  maxDiscount?: number;
  fixedAmount?: number;
  minQuantity?: number;
  minOrderTotal?: number;
  isActive?: boolean;
  ownerCustomerId?: string;
}

export interface Order {
  id: string;
  name: string;
  phone: string;
  address: string;
  day: string;
  time: string;
  note: string;
  payment: string;
  customerId: string | null;
  memberCode: string | null;
  packageId: string | null;
  packageCharge: number;
  packageQty: number;
  refundProcessed: boolean;
  items: CartItem[];
  subtotal: number;
  discount: number;
  voucherCode?: string | null;
  voucherDiscount?: number;
  foodTotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  payStatus: string;
  created: string;
  kitchenNote?: string;
  dishCompleted?: boolean;
  timeline?: OrderTimelineStep[];
  pointsEarned?: number;
  groupOrderCode?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  address: string;
  isDefault?: boolean;
}

export interface NotificationSettings {
  orderUpdates: boolean;
  lunchReminders: boolean;
  promotions: boolean;
}

export type LoyaltyTier = 'Member' | 'Silver' | 'Gold' | 'Platinum';

export interface PointHistoryEntry {
  id: string;
  date: string;
  points: number;
  type: 'earn' | 'redeem' | 'bonus';
  description: string;
  orderId?: string;
}

export interface Customer {
  id: string;
  memberCode: string;
  name: string;
  email: string;
  phone: string;
  password?: string;
  address: string;
  avatar?: string;
  role?: 'customer' | 'admin';
  createdAt?: string;
  birthday?: string;
  favoriteFoodIds?: number[];
  savedAddresses?: SavedAddress[];
  notificationSettings?: NotificationSettings;
  points?: number;
  lifetimeSpend?: number;
  tier?: LoyaltyTier;
}

export interface PackageCatalogItem {
  id: string;
  count: number;
  price: number;
  title: string;
  tag: string;
  desc: string;
  image: string;
  isActive?: boolean;
  features?: string[];
  popular?: boolean;
  originalPrice?: number;
}

export interface UserPackage {
  id: string;
  customerId: string;
  memberCode: string;
  title: string;
  count: number;
  used: number;
  price: number;
  balance: number;
  tag: string;
  datePurchased: string;
}

export interface ReviewItem {
  id: string;
  foodId: number;
  foodName: string;
  customerId: string;
  customerName: string;
  customerAvatar?: string;
  rating: number;
  comment: string;
  orderId?: string;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface CalendarEntry {
  id: string;
  day: string;
  foodId: number;
  qty: number;
  timeSlot: string;
  customizations?: DishCustomizations;
  paused?: boolean;
  status: 'planned' | 'ordered' | 'paused';
  orderId?: string;
}

export interface GroupOrderParticipant {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: string;
}

export interface GroupOrderItem {
  id: string;
  participantId: string;
  participantName: string;
  foodId: number;
  foodName: string;
  foodImage?: string;
  unitPrice: number;
  qty: number;
  customizations?: DishCustomizations;
  note?: string;
}

export interface GroupOrderRoom {
  code: string;
  title: string;
  hostCustomerId: string | null;
  hostParticipantId: string;
  hostName: string;
  deliveryDay: string;
  deliveryTime: string;
  deliveryAddress: string;
  status: 'open' | 'confirmed' | 'cancelled';
  orderId?: string;
  createdAt: string;
  participants: GroupOrderParticipant[];
  items: GroupOrderItem[];
}

export type NotificationCategory =
  | 'order_new'
  | 'order_status'
  | 'lunch_reminder'
  | 'voucher'
  | 'loyalty'
  | 'promotion'
  | 'system';

export interface AppNotification {
  id: string;
  customerId: string | null;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetPage?: PageId;
}

export interface SupportTicket {
  id: string;
  orderId: string;
  customerId: string | null;
  subject: string;
  message: string;
  createdAt: string;
  status: 'open' | 'resolved';
}

export type PageId =
  | 'home'
  | 'menu'
  | 'calendar'
  | 'orders'
  | 'member'
  | 'group'
  | 'account'
  | 'settings'
  | 'checkout'
  | 'admin';

export type Language = 'vi' | 'en';
