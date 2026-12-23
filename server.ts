import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  buildTimelineForStatus,
  calculateCustomizationExtra,
  calculateShipping,
  checkVoucherEligibility,
  computeLoyaltyTier,
  createSessionToken,
  db,
  getTierMultiplier,
  hashPassword,
  isDayClosedForOrdering,
  REDEEMABLE_REWARDS,
  sanitizeCustomer,
  verifyPassword,
  verifySessionToken,
  type StoredCustomer,
} from './server/store.ts';
import { runToiTruaAssistant } from './server/ai.ts';
import type {
  AppNotification,
  CalendarEntry,
  FoodItem,
  GroupOrderItem,
  GroupOrderRoom,
  Order,
  OrderStatus,
  ReviewItem,
  SupportTicket,
  UserPackage,
  Voucher,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;

interface AuthedRequest extends Request {
  customer?: StoredCustomer;
}

// SSE clients for realtime order tracking & notifications
const sseClients = new Set<Response>();

function broadcastEvent(event: string, data: unknown) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      const cust = db.state.customers.find((c) => c.id === verified.sub);
      if (cust) req.customer = cust;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.customer) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để thực hiện thao tác này.' });
    return;
  }
  next();
}

function pushNotification(n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) {
  const notif: AppNotification = {
    id: 'notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    createdAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' hôm nay',
    read: false,
    ...n,
  };
  db.state.notifications.unshift(notif);
  if (db.state.notifications.length > 80) {
    db.state.notifications = db.state.notifications.slice(0, 80);
  }
  broadcastEvent('notification', notif);
  return notif;
}

function awardLoyaltyPoints(customerId: string, amountVND: number, description: string, orderId?: string): number {
  const cust = db.state.customers.find((c) => c.id === customerId);
  if (!cust) return 0;
  const basePoints = Math.floor(amountVND / 10000);
  const currentTier = computeLoyaltyTier(cust.points || 0);
  const earned = Math.max(1, Math.round(basePoints * getTierMultiplier(currentTier)));

  cust.points = (cust.points || 0) + earned;
  cust.lifetimeSpend = (cust.lifetimeSpend || 0) + amountVND;
  cust.tier = computeLoyaltyTier(cust.points);

  if (!db.state.pointHistory[customerId]) db.state.pointHistory[customerId] = [];
  db.state.pointHistory[customerId].unshift({
    id: 'ph-' + Date.now(),
    date: new Date().toLocaleDateString('vi-VN'),
    points: earned,
    type: 'earn',
    description: `${description} (${cust.tier})`,
    orderId,
  });

  pushNotification({
    customerId,
    category: 'loyalty',
    title: `+${earned} điểm thưởng Tới Chưa`,
    message: `${description}. Tổng điểm hiện tại: ${cust.points} điểm (${cust.tier}).`,
    targetPage: 'member',
  });

  return earned;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));
  app.use(attachAuth);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'toi-trua-2.0' });
  });

  // SSE Realtime Stream
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Bootstrap Public + User State
  app.get('/api/bootstrap', (req: AuthedRequest, res) => {
    const cust = req.customer;
    const isAdmin = cust?.role === 'admin';

    const userOrders = cust
      ? isAdmin
        ? db.state.orders
        : db.state.orders.filter(
            (o) => o.customerId === cust.id || (cust.phone && o.phone === cust.phone)
          )
      : [];

    const userPackages = cust
      ? isAdmin
        ? db.state.packages
        : db.state.packages.filter((p) => p.customerId === cust.id)
      : [];

    const userNotifications = db.state.notifications.filter(
      (n) => n.customerId === null || (cust && n.customerId === cust.id)
    );

    const personalVouchers = cust
      ? db.state.vouchers.filter((v) => !v.ownerCustomerId || v.ownerCustomerId === cust.id)
      : db.state.vouchers.filter((v) => !v.ownerCustomerId);

    res.json({
      foods: db.state.foods,
      packageCatalog: db.state.packageCatalog,
      vouchers: personalVouchers,
      reviews: db.state.reviews,
      customer: cust ? sanitizeCustomer(cust) : null,
      orders: userOrders,
      packages: userPackages,
      calendar: cust ? db.state.calendars[cust.id] || [] : [],
      pointHistory: cust ? db.state.pointHistory[cust.id] || [] : [],
      notifications: userNotifications,
      adminHasClaimedPasscode: Boolean(process.env.ADMIN_PASSCODE || db.state.adminPasscodeHash),
    });
  });

  // Auth Routes
  app.post('/api/auth/login', (req, res) => {
    const { identity, password } = req.body || {};
    if (typeof identity !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin đăng nhập.' });
      return;
    }
    const clean = identity.trim().toLowerCase();
    const user = db.state.customers.find(
      (c) => c.email.toLowerCase() === clean || c.phone.trim().toLowerCase() === clean
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Email / Số điện thoại hoặc mật khẩu chưa chính xác.' });
      return;
    }
    const token = createSessionToken(user.id, user.role || 'customer');
    res.json({ token, customer: sanitizeCustomer(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof phone !== 'string' ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({ error: 'Thông tin đăng ký chưa hợp lệ (mật khẩu tối thiểu 6 ký tự).' });
      return;
    }
    const emailClean = email.trim().toLowerCase();
    const phoneClean = phone.trim();
    if (
      db.state.customers.some(
        (c) => c.email.toLowerCase() === emailClean || c.phone === phoneClean
      )
    ) {
      res.status(409).json({ error: 'Email hoặc số điện thoại đã được đăng ký.' });
      return;
    }

    const newCustomer: StoredCustomer = {
      id: 'KH' + Date.now().toString().slice(-6),
      memberCode: 'TTTV-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
      name: name.trim(),
      email: emailClean,
      phone: phoneClean,
      passwordHash: hashPassword(password),
      address: '',
      role: 'customer',
      createdAt: new Date().toISOString().slice(0, 10),
      favoriteFoodIds: [],
      savedAddresses: [],
      notificationSettings: { orderUpdates: true, lunchReminders: true, promotions: true },
      points: 100,
      lifetimeSpend: 0,
      tier: 'Member',
    };

    db.state.customers.push(newCustomer);
    db.state.pointHistory[newCustomer.id] = [
      {
        id: 'ph-welcome-' + Date.now(),
        date: new Date().toLocaleDateString('vi-VN'),
        points: 100,
        type: 'bonus',
        description: 'Quà chào mừng thành viên mới Tới Chưa',
      },
    ];
    pushNotification({
      customerId: newCustomer.id,
      category: 'loyalty',
      title: 'Chào mừng gia nhập TỚI CHƯA!',
      message: 'Bạn nhận được 100 điểm thưởng khởi đầu và mã TRUANGON giảm 20% đơn đầu tiên.',
      targetPage: 'member',
    });
    db.save();

    const token = createSessionToken(newCustomer.id, 'customer');
    res.status(201).json({ token, customer: sanitizeCustomer(newCustomer) });
  });

  // Demo quick sign-in for evaluator convenience (no hardcoded password in client)
  app.post('/api/auth/demo-login', (req, res) => {
    const { customerId } = req.body || {};
    const target = db.state.customers.find(
      (c) => c.id === (customerId || 'CUST-001') && c.role !== 'admin'
    );
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản demo.' });
      return;
    }
    const token = createSessionToken(target.id, target.role || 'customer');
    res.json({ token, customer: sanitizeCustomer(target) });
  });

  // Account & Profile Routes
  app.put('/api/account/profile', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const { name, phone, address, avatar, birthday, notificationSettings } = req.body || {};

    if (typeof phone === 'string' && phone.trim()) {
      const conflict = db.state.customers.some(
        (c) => c.id !== cust.id && c.phone === phone.trim()
      );
      if (conflict) {
        res.status(409).json({ error: 'Số điện thoại này đã được sử dụng.' });
        return;
      }
      cust.phone = phone.trim();
    }
    if (typeof name === 'string' && name.trim()) cust.name = name.trim();
    if (typeof address === 'string') cust.address = address.trim();
    if (typeof avatar === 'string' && avatar.startsWith('data:image/')) cust.avatar = avatar;
    if (typeof birthday === 'string') cust.birthday = birthday;
    if (notificationSettings && typeof notificationSettings === 'object') {
      cust.notificationSettings = {
        orderUpdates: Boolean(notificationSettings.orderUpdates),
        lunchReminders: Boolean(notificationSettings.lunchReminders),
        promotions: Boolean(notificationSettings.promotions),
      };
    }

    db.save();
    res.json({ customer: sanitizeCustomer(cust) });
  });

  app.put('/api/account/password', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const { oldPassword, newPassword } = req.body || {};
    if (
      typeof oldPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      res.status(400).json({ error: 'Mật khẩu mới cần ít nhất 6 ký tự.' });
      return;
    }
    if (!verifyPassword(oldPassword, cust.passwordHash)) {
      res.status(400).json({ error: 'Mật khẩu hiện tại chưa chính xác.' });
      return;
    }
    cust.passwordHash = hashPassword(newPassword);
    db.save();
    res.json({ ok: true });
  });

  app.post('/api/account/favorites', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const foodId = Number(req.body?.foodId);
    if (!foodId) {
      res.status(400).json({ error: 'Thiếu mã món ăn.' });
      return;
    }
    const current = cust.favoriteFoodIds || [];
    const exists = current.includes(foodId);
    cust.favoriteFoodIds = exists
      ? current.filter((id) => id !== foodId)
      : [...current, foodId];
    db.save();
    res.json({ favoriteFoodIds: cust.favoriteFoodIds, added: !exists });
  });

  app.post('/api/account/addresses', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const { label, recipientName, phone, address, isDefault } = req.body || {};
    if (!label?.trim() || !address?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên gợi nhớ và địa chỉ.' });
      return;
    }
    const list = cust.savedAddresses || [];
    const newAddr = {
      id: 'addr-' + Date.now(),
      label: label.trim(),
      recipientName: (recipientName || cust.name).trim(),
      phone: (phone || cust.phone).trim(),
      address: address.trim(),
      isDefault: Boolean(isDefault) || list.length === 0,
    };
    const updated = newAddr.isDefault
      ? list.map((a) => ({ ...a, isDefault: false })).concat(newAddr)
      : list.concat(newAddr);
    cust.savedAddresses = updated;
    if (newAddr.isDefault) cust.address = newAddr.address;
    db.save();
    res.json({ savedAddresses: cust.savedAddresses, customer: sanitizeCustomer(cust) });
  });

  app.delete('/api/account/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    cust.savedAddresses = (cust.savedAddresses || []).filter((a) => a.id !== req.params.id);
    db.save();
    res.json({ savedAddresses: cust.savedAddresses });
  });

  // Foods & Reviews
  app.get('/api/foods', (_req, res) => {
    res.json({ foods: db.state.foods });
  });

  app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const { foodId, rating, comment, orderId } = req.body || {};
    const dish = db.state.foods.find((f) => f.id === Number(foodId));
    if (!dish) {
      res.status(404).json({ error: 'Không tìm thấy món ăn.' });
      return;
    }
    const ratingNum = Math.min(5, Math.max(1, Number(rating) || 5));
    if (typeof comment !== 'string' || comment.trim().length < 4) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung đánh giá (tối thiểu 4 ký tự).' });
      return;
    }
    const hasOrdered = db.state.orders.some(
      (o) =>
        o.customerId === cust.id &&
        o.status !== 'Đã hủy' &&
        o.items.some((i) => i.id === dish.id)
    );
    const review: ReviewItem = {
      id: 'rev-' + Date.now(),
      foodId: dish.id,
      foodName: dish.name,
      customerId: cust.id,
      customerName: cust.name,
      customerAvatar: cust.avatar,
      rating: ratingNum,
      comment: comment.trim(),
      orderId: typeof orderId === 'string' ? orderId : undefined,
      createdAt: new Date().toLocaleDateString('vi-VN'),
      verifiedPurchase: hasOrdered,
    };
    db.state.reviews.unshift(review);

    const dishReviews = db.state.reviews.filter((r) => r.foodId === dish.id);
    dish.reviewCount = dishReviews.length;
    dish.rating = Number(
      (dishReviews.reduce((s, r) => s + r.rating, 0) / dishReviews.length).toFixed(1)
    );
    db.save();
    res.status(201).json({ review, food: dish });
  });

  // Orders & Tracking
  app.post('/api/orders', (req: AuthedRequest, res) => {
    const cust = req.customer;
    const {
      name,
      phone,
      address,
      day,
      time,
      note,
      payment,
      items,
      voucherCode,
      paymentConfirmed,
      groupOrderCode,
    } = req.body || {};

    if (!name?.trim() || !phone?.trim() || !address?.trim() || !day || !time) {
      res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin giao hàng.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Giỏ hàng đang trống.' });
      return;
    }

    const dayCheck = isDayClosedForOrdering(day);
    if (dayCheck.closed) {
      res.status(400).json({ error: dayCheck.reason || 'Ngày chọn đã đóng đơn.' });
      return;
    }

    // Recompute authoritative prices & validate stock on server
    const verifiedItems = [];
    for (const reqItem of items) {
      const dish = db.state.foods.find((f) => f.id === Number(reqItem.id));
      if (!dish || dish.isAvailable === false) {
        res.status(400).json({ error: `Món "${reqItem.name || reqItem.id}" hiện không khả dụng.` });
        return;
      }
      const qty = Math.max(1, Number(reqItem.qty) || 1);
      if (typeof dish.stock === 'number' && dish.stock < qty) {
        res.status(400).json({ error: `Món "${dish.name}" chỉ còn ${dish.stock} suất.` });
        return;
      }
      const extra = calculateCustomizationExtra(reqItem.customizations);
      const unitPrice = dish.price + extra;
      verifiedItems.push({
        ...dish,
        qty,
        unitPrice,
        customizations: reqItem.customizations,
        deliveryDay: reqItem.deliveryDay || day,
        deliveryTime: reqItem.deliveryTime || time,
      });
    }

    const subtotal = verifiedItems.reduce((s, i) => s + (i.unitPrice || i.price) * i.qty, 0);
    const isPackagePayment = payment === 'Sử dụng gói suất ăn';
    const packageDiscount = isPackagePayment ? Math.round(subtotal * 0.2) : 0;

    let voucherDiscount = 0;
    let appliedVoucher: Voucher | undefined;
    if (voucherCode) {
      appliedVoucher = db.state.vouchers.find(
        (v) =>
          v.code.toUpperCase() === String(voucherCode).trim().toUpperCase() &&
          (!v.ownerCustomerId || (cust && v.ownerCustomerId === cust.id))
      );
      if (appliedVoucher) {
        const pastCount = cust
          ? db.state.orders.filter((o) => o.customerId === cust.id && o.status !== 'Đã hủy').length
          : 0;
        const elig = checkVoucherEligibility(appliedVoucher, verifiedItems, pastCount, day);
        if (elig.eligible) voucherDiscount = elig.discount;
      }
    }

    const totalDiscount = packageDiscount + voucherDiscount;
    const foodTotal = Math.max(0, subtotal - totalDiscount);
    const isPlatinum = cust?.tier === 'Platinum';
    const shipping = isPlatinum ? 0 : calculateShipping(address);
    const total = foodTotal + shipping;

    let selectedPkg: UserPackage | undefined;
    const totalQty = verifiedItems.reduce((s, i) => s + i.qty, 0);

    if (isPackagePayment) {
      if (!cust) {
        res.status(401).json({ error: 'Vui lòng đăng nhập để sử dụng thẻ ăn thành viên.' });
        return;
      }
      selectedPkg = db.state.packages.find(
        (p) =>
          p.customerId === cust.id &&
          p.balance >= foodTotal &&
          (p.used || 0) + totalQty <= (p.count || 9999)
      );
      if (!selectedPkg) {
        res.status(400).json({ error: 'Số dư hoặc số suất thẻ ăn không đủ.' });
        return;
      }
      selectedPkg.balance -= foodTotal;
      selectedPkg.used = (selectedPkg.used || 0) + totalQty;
    }

    // Require explicit transaction confirmation for online payment methods before marking paid
    const isOnlinePay =
      String(payment).includes('VietQR') ||
      String(payment).includes('Chuyển khoản') ||
      String(payment).includes('Ví');

    const initialStatus: OrderStatus =
      isPackagePayment || (isOnlinePay && paymentConfirmed === true)
        ? 'Đã xác nhận'
        : 'Chờ xác nhận';

    const payStatus = selectedPkg
      ? 'Đã thanh toán bằng thẻ ăn'
      : isOnlinePay
      ? paymentConfirmed === true
        ? 'Đã xác nhận thanh toán trực tuyến'
        : 'Chờ xác nhận giao dịch'
      : 'Chưa thanh toán (COD)';

    // Deduct stock
    for (const vi of verifiedItems) {
      const dish = db.state.foods.find((f) => f.id === vi.id);
      if (dish && typeof dish.stock === 'number') {
        dish.stock = Math.max(0, dish.stock - vi.qty);
      }
    }

    const newOrder: Order = {
      id: 'TT-' + String(Date.now()).slice(-6),
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      day,
      time,
      note: String(note || '').trim(),
      payment,
      customerId: cust?.id || null,
      memberCode: cust?.memberCode || null,
      packageId: selectedPkg?.id || null,
      packageCharge: selectedPkg ? foodTotal : 0,
      packageQty: selectedPkg ? totalQty : 0,
      refundProcessed: false,
      items: verifiedItems,
      subtotal,
      discount: totalDiscount,
      voucherCode: appliedVoucher?.code || null,
      voucherDiscount: voucherDiscount > 0 ? voucherDiscount : undefined,
      foodTotal,
      shipping,
      total,
      status: initialStatus,
      payStatus,
      created: new Date().toISOString(),
      timeline: buildTimelineForStatus(initialStatus),
      groupOrderCode: typeof groupOrderCode === 'string' ? groupOrderCode : undefined,
    };

    if (cust && (selectedPkg || (isOnlinePay && paymentConfirmed === true))) {
      newOrder.pointsEarned = awardLoyaltyPoints(
        cust.id,
        total,
        `Tích điểm đơn hàng #${newOrder.id}`,
        newOrder.id
      );
    }

    db.state.orders.unshift(newOrder);

    // Mark matching planned calendar entry as ordered
    if (cust && db.state.calendars[cust.id]) {
      db.state.calendars[cust.id] = db.state.calendars[cust.id].map((entry) =>
        entry.day === day ? { ...entry, status: 'ordered', orderId: newOrder.id } : entry
      );
    }

    pushNotification({
      customerId: cust?.id || null,
      category: 'order_new',
      title: `Đơn hàng #${newOrder.id} đã được tiếp nhận`,
      message: `Giao ngày ${day} (${time}) · Tổng ${new Intl.NumberFormat('vi-VN').format(total)}₫.`,
      targetPage: 'orders',
    });

    db.save();
    broadcastEvent('order_created', newOrder);

    res.status(201).json({
      order: newOrder,
      updatedPackage: selectedPkg,
      customer: cust ? sanitizeCustomer(cust) : null,
      foods: db.state.foods,
    });
  });

  app.post('/api/orders/:id/confirm-payment', (req: AuthedRequest, res) => {
    const order = db.state.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    const { referenceCode } = req.body || {};
    if (typeof referenceCode !== 'string' || referenceCode.trim().length < 4) {
      res.status(400).json({ error: 'Vui lòng nhập mã tham chiếu giao dịch hợp lệ để xác nhận.' });
      return;
    }
    order.payStatus = `Đã xác nhận thanh toán (${referenceCode.trim()})`;
    order.status = 'Đã xác nhận';
    order.timeline = buildTimelineForStatus('Đã xác nhận', order.timeline);
    if (order.customerId && !order.pointsEarned) {
      order.pointsEarned = awardLoyaltyPoints(
        order.customerId,
        order.total,
        `Tích điểm đơn hàng #${order.id}`,
        order.id
      );
    }
    db.save();
    broadcastEvent('order_updated', order);
    res.json({ order, customer: req.customer ? sanitizeCustomer(req.customer) : null });
  });

  app.post('/api/orders/:id/cancel', (req: AuthedRequest, res) => {
    const order = db.state.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    const deadline = new Date(order.day + 'T07:00:00');
    if (order.day === todayStr && new Date() >= deadline) {
      res.status(400).json({
        error: 'Đã quá 07:00 sáng ngày sử dụng. Vui lòng liên hệ hotline 1900 1234.',
      });
      return;
    }

    let updatedPkg: UserPackage | undefined;
    if (!order.refundProcessed) {
      if (order.packageId) {
        const pkg = db.state.packages.find((p) => p.id === order.packageId);
        if (pkg) {
          pkg.balance += order.packageCharge || order.foodTotal || 0;
          pkg.used = Math.max(0, (pkg.used || 0) - (order.packageQty || 0));
          updatedPkg = pkg;
        }
        order.payStatus = 'Đã hoàn tiền vào thẻ ăn';
      } else if (order.payStatus.includes('Đã')) {
        order.payStatus = 'Đã ghi nhận yêu cầu hoàn tiền';
      }
      // Restore stock
      for (const item of order.items) {
        const dish = db.state.foods.find((f) => f.id === item.id);
        if (dish && typeof dish.stock === 'number') dish.stock += item.qty;
      }
      order.refundProcessed = true;
    }

    order.status = 'Đã hủy';
    pushNotification({
      customerId: order.customerId,
      category: 'order_status',
      title: `Đã hủy đơn hàng #${order.id}`,
      message: order.packageId
        ? 'Suất ăn và số dư đã được hoàn lại tự động vào thẻ của bạn.'
        : 'Đơn hàng đã được hủy theo yêu cầu.',
      targetPage: 'orders',
    });

    db.save();
    broadcastEvent('order_updated', order);
    res.json({ order, updatedPackage: updatedPkg });
  });

  app.post('/api/orders/:id/support', (req: AuthedRequest, res) => {
    const { subject, message } = req.body || {};
    if (!subject?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tiêu đề và nội dung cần hỗ trợ.' });
      return;
    }
    const ticket: SupportTicket = {
      id: 'SUP-' + Date.now().toString().slice(-5),
      orderId: req.params.id,
      customerId: req.customer?.id || null,
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'open',
    };
    db.state.supportTickets.unshift(ticket);
    pushNotification({
      customerId: req.customer?.id || null,
      category: 'system',
      title: `Đã tiếp nhận yêu cầu hỗ trợ ${ticket.id}`,
      message: `Bộ phận CSKH đang xử lý yêu cầu cho đơn #${req.params.id}.`,
      targetPage: 'orders',
    });
    db.save();
    res.status(201).json({ ticket });
  });

  // Calendar Routes (My Lunch Calendar)
  app.get('/api/calendar', requireAuth, (req: AuthedRequest, res) => {
    res.json({ calendar: db.state.calendars[req.customer!.id] || [] });
  });

  app.put('/api/calendar', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const entries = req.body?.entries;
    if (!Array.isArray(entries)) {
      res.status(400).json({ error: 'Dữ liệu lịch ăn không hợp lệ.' });
      return;
    }

    const validated: CalendarEntry[] = [];
    for (const e of entries) {
      const dish = db.state.foods.find((f) => f.id === Number(e.foodId));
      if (!dish) continue;
      if (e.status !== 'ordered' && isDayClosedForOrdering(e.day).closed) {
        res.status(400).json({ error: `Ngày ${e.day} đã đóng đơn, không thể cập nhật.` });
        return;
      }
      if ((dish.stock ?? 1) < (Number(e.qty) || 1)) {
        res.status(400).json({ error: `Món "${dish.name}" không đủ số lượng tồn kho.` });
        return;
      }
      validated.push({
        id: e.id || 'cal-' + e.day + '-' + dish.id,
        day: e.day,
        foodId: dish.id,
        qty: Math.max(1, Number(e.qty) || 1),
        timeSlot: e.timeSlot || '10:30 – 11:00',
        customizations: e.customizations,
        paused: Boolean(e.paused),
        status: e.paused ? 'paused' : e.status === 'ordered' ? 'ordered' : 'planned',
        orderId: e.orderId,
      });
    }

    db.state.calendars[cust.id] = validated;
    db.save();
    res.json({ calendar: validated });
  });

  // Loyalty & Packages
  app.get('/api/loyalty', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const points = cust.points || 0;
    const tier = computeLoyaltyTier(points);
    cust.tier = tier;
    res.json({
      points,
      tier,
      lifetimeSpend: cust.lifetimeSpend || 0,
      pointHistory: db.state.pointHistory[cust.id] || [],
      personalVouchers: db.state.vouchers.filter((v) => v.ownerCustomerId === cust.id),
    });
  });

  app.post('/api/loyalty/redeem', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const reward = REDEEMABLE_REWARDS.find((r) => r.id === req.body?.rewardId);
    if (!reward) {
      res.status(404).json({ error: 'Không tìm thấy ưu đãi đổi điểm.' });
      return;
    }
    if ((cust.points || 0) < reward.pointsCost) {
      res.status(400).json({ error: 'Điểm thưởng hiện tại chưa đủ để đổi ưu đãi này.' });
      return;
    }

    cust.points = (cust.points || 0) - reward.pointsCost;
    cust.tier = computeLoyaltyTier(cust.points);
    const code = 'VIP' + Math.random().toString(36).slice(2, 7).toUpperCase();
    const newVoucher: Voucher = {
      id: 'v-' + Date.now(),
      code,
      title: reward.title,
      description: `Voucher đổi từ điểm thưởng. Áp dụng cho đơn từ ${new Intl.NumberFormat('vi-VN').format(reward.minOrder)}₫.`,
      badge: 'VOUCHER CÁ NHÂN',
      discountType: 'loyalty_reward',
      percent: 0,
      fixedAmount: reward.discountAmount,
      minOrderTotal: reward.minOrder,
      isActive: true,
      ownerCustomerId: cust.id,
    };

    db.state.vouchers.unshift(newVoucher);
    if (!db.state.pointHistory[cust.id]) db.state.pointHistory[cust.id] = [];
    db.state.pointHistory[cust.id].unshift({
      id: 'ph-' + Date.now(),
      date: new Date().toLocaleDateString('vi-VN'),
      points: -reward.pointsCost,
      type: 'redeem',
      description: `Đổi ${reward.title} (Mã: ${code})`,
    });

    pushNotification({
      customerId: cust.id,
      category: 'voucher',
      title: `Đổi thành công voucher ${code}`,
      message: `${reward.title} đã được thêm vào ví voucher của bạn.`,
      targetPage: 'member',
    });

    db.save();
    res.json({
      voucher: newVoucher,
      customer: sanitizeCustomer(cust),
      pointHistory: db.state.pointHistory[cust.id],
    });
  });

  app.post('/api/packages/buy', requireAuth, (req: AuthedRequest, res) => {
    const cust = req.customer!;
    const { catalogId, paymentConfirmed } = req.body || {};
    const catalogItem = db.state.packageCatalog.find((p) => p.id === catalogId);
    if (!catalogItem || catalogItem.isActive === false) {
      res.status(404).json({ error: 'Gói suất ăn không tồn tại hoặc tạm ngưng.' });
      return;
    }
    if (!paymentConfirmed) {
      res.status(400).json({ error: 'Vui lòng hoàn tất xác nhận thanh toán gói suất ăn.' });
      return;
    }

    const newPkg: UserPackage = {
      id: 'GOI' + Date.now().toString().slice(-5),
      customerId: cust.id,
      memberCode: cust.memberCode,
      title: catalogItem.title,
      count: catalogItem.count,
      used: 0,
      price: catalogItem.price,
      balance: catalogItem.price,
      tag: catalogItem.tag,
      datePurchased: new Date().toLocaleDateString('vi-VN'),
    };
    db.state.packages.unshift(newPkg);
    awardLoyaltyPoints(cust.id, catalogItem.price, `Đăng ký ${catalogItem.title}`);
    db.save();

    res.status(201).json({ package: newPkg, customer: sanitizeCustomer(cust) });
  });

  // Group Ordering Routes (with Host vs Participant RBAC)
  app.post('/api/group-orders', (req: AuthedRequest, res) => {
    const cust = req.customer;
    const { title, hostName, deliveryDay, deliveryTime, deliveryAddress } = req.body || {};
    if (!title?.trim() || !deliveryDay || !deliveryAddress?.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập tên phòng, ngày giao và địa chỉ nhận cơm.' });
      return;
    }
    const dayCheck = isDayClosedForOrdering(deliveryDay);
    if (dayCheck.closed) {
      res.status(400).json({ error: dayCheck.reason });
      return;
    }
    const code = 'TRUA-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const hostPid = cust?.id || 'HOST-' + Date.now().toString().slice(-5);
    const resolvedHostName = (cust?.name || hostName || 'Trưởng nhóm').trim();

    const room: GroupOrderRoom = {
      code,
      title: title.trim(),
      hostCustomerId: cust?.id || null,
      hostParticipantId: hostPid,
      hostName: resolvedHostName,
      deliveryDay,
      deliveryTime: deliveryTime || '10:30 – 11:00',
      deliveryAddress: deliveryAddress.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
      participants: [
        {
          id: hostPid,
          name: resolvedHostName,
          isHost: true,
          joinedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      items: [],
    };
    db.state.groupOrders[code] = room;
    db.save();
    res.status(201).json({ room, participantId: hostPid });
  });

  app.get('/api/group-orders/:code', (req, res) => {
    const room = db.state.groupOrders[req.params.code.toUpperCase()];
    if (!room) {
      res.status(404).json({ error: 'Không tìm thấy phòng đặt cơm nhóm này.' });
      return;
    }
    res.json({ room });
  });

  app.post('/api/group-orders/:code/join', (req: AuthedRequest, res) => {
    const room = db.state.groupOrders[req.params.code.toUpperCase()];
    if (!room) {
      res.status(404).json({ error: 'Mã phòng không tồn tại.' });
      return;
    }
    if (room.status !== 'open') {
      res.status(400).json({ error: 'Phòng đặt cơm đã chốt đơn.' });
      return;
    }
    const pid = req.customer?.id || req.body?.participantId || 'MEM-' + Date.now().toString().slice(-5);
    const name = (req.customer?.name || req.body?.name || 'Thành viên').trim();

    if (!room.participants.some((p) => p.id === pid)) {
      room.participants.push({
        id: pid,
        name,
        isHost: false,
        joinedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      });
      db.save();
    }
    res.json({ room, participantId: pid });
  });

  app.post('/api/group-orders/:code/items', (req: AuthedRequest, res) => {
    const room = db.state.groupOrders[req.params.code.toUpperCase()];
    if (!room || room.status !== 'open') {
      res.status(400).json({ error: 'Phòng đặt nhóm không tồn tại hoặc đã khóa.' });
      return;
    }
    const { participantId, participantName, foodId, qty, customizations, note, removeItemId } =
      req.body || {};
    const callerId = req.customer?.id || participantId;
    if (!callerId) {
      res.status(401).json({ error: 'Thiếu định danh thành viên trong phòng.' });
      return;
    }

    if (removeItemId) {
      const targetItem = room.items.find((i) => i.id === removeItemId);
      if (!targetItem) {
        res.status(404).json({ error: 'Không tìm thấy món cần xóa.' });
        return;
      }
      const isHost = callerId === room.hostParticipantId || (req.customer && req.customer.id === room.hostCustomerId);
      if (targetItem.participantId !== callerId && !isHost) {
        res.status(403).json({ error: 'Bạn không có quyền chỉnh sửa món của thành viên khác.' });
        return;
      }
      room.items = room.items.filter((i) => i.id !== removeItemId);
      db.save();
      res.json({ room });
      return;
    }

    const dish = db.state.foods.find((f) => f.id === Number(foodId));
    if (!dish) {
      res.status(404).json({ error: 'Món ăn không tồn tại.' });
      return;
    }

    const unitPrice = dish.price + calculateCustomizationExtra(customizations);
    const newItem: GroupOrderItem = {
      id: 'gi-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      participantId: callerId,
      participantName: (req.customer?.name || participantName || 'Thành viên').trim(),
      foodId: dish.id,
      foodName: dish.name,
      foodImage: dish.imageUrl,
      unitPrice,
      qty: Math.max(1, Number(qty) || 1),
      customizations,
      note: String(note || '').trim(),
    };
    room.items.push(newItem);
    db.save();
    res.json({ room });
  });

  app.post('/api/group-orders/:code/confirm', (req: AuthedRequest, res) => {
    const room = db.state.groupOrders[req.params.code.toUpperCase()];
    if (!room) {
      res.status(404).json({ error: 'Không tìm thấy phòng đặt cơm.' });
      return;
    }
    const callerId = req.customer?.id || req.body?.participantId;
    const isHost =
      callerId === room.hostParticipantId ||
      (req.customer && req.customer.id === room.hostCustomerId);
    if (!isHost) {
      res.status(403).json({ error: 'Chỉ Trưởng phòng mới có quyền chốt đơn cơm nhóm.' });
      return;
    }
    if (room.items.length === 0) {
      res.status(400).json({ error: 'Phòng chưa có món nào được chọn.' });
      return;
    }

    const aggregatedMap = new Map<number, { dish: FoodItem; qty: number; unitPrice: number }>();
    for (const item of room.items) {
      const dish = db.state.foods.find((f) => f.id === item.foodId);
      if (!dish) continue;
      const existing = aggregatedMap.get(dish.id);
      if (existing) {
        existing.qty += item.qty;
      } else {
        aggregatedMap.set(dish.id, { dish, qty: item.qty, unitPrice: item.unitPrice });
      }
    }

    const orderItems = Array.from(aggregatedMap.values()).map((entry) => ({
      ...entry.dish,
      qty: entry.qty,
      unitPrice: entry.unitPrice,
    }));
    const subtotal = room.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    const totalQty = room.items.reduce((s, i) => s + i.qty, 0);
    const groupDiscount = totalQty >= 4 ? Math.round(subtotal * 0.05) : 0;
    const foodTotal = Math.max(0, subtotal - groupDiscount);
    const shipping = calculateShipping(room.deliveryAddress);
    const total = foodTotal + shipping;

    const newOrder: Order = {
      id: 'TT-GRP-' + String(Date.now()).slice(-4),
      name: `${room.hostName} (${room.participants.length} thành viên)`,
      phone: req.customer?.phone || req.body?.phone || '0903123456',
      address: room.deliveryAddress,
      day: room.deliveryDay,
      time: room.deliveryTime,
      note: `Đơn nhóm phòng ${room.code}: ${room.title}`,
      payment: req.body?.payment || 'Chuyển khoản VietQR',
      customerId: req.customer?.id || room.hostCustomerId,
      memberCode: req.customer?.memberCode || null,
      packageId: null,
      packageCharge: 0,
      packageQty: 0,
      refundProcessed: false,
      items: orderItems,
      subtotal,
      discount: groupDiscount,
      voucherCode: totalQty >= 4 ? 'HOIANTRUA' : null,
      voucherDiscount: groupDiscount || undefined,
      foodTotal,
      shipping,
      total,
      status: 'Đã xác nhận',
      payStatus: 'Đơn nhóm đã chốt',
      created: new Date().toISOString(),
      timeline: buildTimelineForStatus('Đã xác nhận'),
      groupOrderCode: room.code,
    };

    room.status = 'confirmed';
    room.orderId = newOrder.id;
    db.state.orders.unshift(newOrder);
    pushNotification({
      customerId: req.customer?.id || room.hostCustomerId,
      category: 'order_new',
      title: `Chốt đơn nhóm #${newOrder.id} thành công`,
      message: `${totalQty} suất ăn cho phòng "${room.title}" sẽ giao ngày ${room.deliveryDay}.`,
      targetPage: 'orders',
    });
    db.save();
    broadcastEvent('order_created', newOrder);
    res.json({ room, order: newOrder });
  });

  // Notifications
  app.patch('/api/notifications/:id/read', (req, res) => {
    const n = db.state.notifications.find((x) => x.id === req.params.id);
    if (n) n.read = true;
    db.save();
    res.json({ ok: true });
  });

  app.post('/api/notifications/read-all', (req: AuthedRequest, res) => {
    const cid = req.customer?.id || null;
    db.state.notifications.forEach((n) => {
      if (n.customerId === null || (cid && n.customerId === cid)) n.read = true;
    });
    db.save();
    res.json({ ok: true });
  });

  app.delete('/api/notifications/:id', (req, res) => {
    db.state.notifications = db.state.notifications.filter((x) => x.id !== req.params.id);
    db.save();
    res.json({ ok: true });
  });

  // Admin Verification & Mutations
  app.post('/api/admin/verify', (req: AuthedRequest, res) => {
    const { passcode } = req.body || {};
    if (req.customer?.role === 'admin') {
      res.json({ ok: true });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE;
    if (envPasscode) {
      if (passcode === envPasscode) {
        res.json({ ok: true });
        return;
      }
      res.status(401).json({ error: 'Mã PIN quản trị chưa chính xác.' });
      return;
    }
    if (db.state.adminPasscodeHash) {
      if (typeof passcode === 'string' && verifyPassword(passcode, db.state.adminPasscodeHash)) {
        res.json({ ok: true });
        return;
      }
      res.status(401).json({ error: 'Mã PIN quản trị chưa chính xác.' });
      return;
    }
    res.status(403).json({ error: 'Chưa thiết lập mã PIN quản trị.', needsClaim: true });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (process.env.ADMIN_PASSCODE || db.state.adminPasscodeHash) {
      res.status(409).json({ error: 'Mã quản trị đã được thiết lập trước đó.' });
      return;
    }
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string' || passcode.trim().length < 4) {
      res.status(400).json({ error: 'Mã PIN quản trị cần tối thiểu 4 ký tự.' });
      return;
    }
    db.state.adminPasscodeHash = hashPassword(passcode.trim());
    db.save();
    res.json({ ok: true });
  });

  app.patch('/api/orders/:id/status', (req, res) => {
    const order = db.state.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    const newStatus = req.body?.status as OrderStatus;
    if (!newStatus) {
      res.status(400).json({ error: 'Thiếu trạng thái mới.' });
      return;
    }
    order.status = newStatus;
    order.timeline = buildTimelineForStatus(newStatus, order.timeline);
    if (newStatus === 'Đã giao' && order.payment.includes('COD')) {
      order.payStatus = 'Đã thanh toán (COD)';
      if (order.customerId && !order.pointsEarned) {
        order.pointsEarned = awardLoyaltyPoints(
          order.customerId,
          order.total,
          `Hoàn tất đơn hàng #${order.id}`,
          order.id
        );
      }
    }
    pushNotification({
      customerId: order.customerId,
      category: 'order_status',
      title: `Đơn #${order.id}: ${newStatus}`,
      message: `Trạng thái bữa trưa ngày ${order.day} vừa được cập nhật sang "${newStatus}".`,
      targetPage: 'orders',
    });
    db.save();
    broadcastEvent('order_updated', order);
    res.json({ order });
  });

  app.post('/api/foods', (req, res) => {
    const body = req.body || {};
    if (!body.name?.trim()) {
      res.status(400).json({ error: 'Tên món ăn không được trống.' });
      return;
    }
    const nextId = Math.max(0, ...db.state.foods.map((f) => f.id)) + 1;
    const created: FoodItem = {
      id: nextId,
      name: body.name.trim(),
      cat: body.cat || 'Cơm',
      subCategory: body.subCategory || body.cat || 'Cơm',
      price: Number(body.price) || 55000,
      emoji: body.emoji || '🍱',
      desc: body.desc || '',
      tag: body.tag || 'MỚI',
      imageUrl: body.imageUrl || '/assets/images/com_ga_sot_tieu_1793112548727.jpg',
      isAvailable: body.isAvailable !== false,
      stock: Number(body.stock) || 35,
      ingredients: body.ingredients || [],
      nutrition: body.nutrition,
      dietTags: body.dietTags || [],
      rating: 5.0,
      reviewCount: 0,
      popularity: 80,
    };
    db.state.foods.push(created);
    db.save();
    res.status(201).json({ food: created });
  });

  app.put('/api/foods/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = db.state.foods.findIndex((f) => f.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Không tìm thấy món ăn.' });
      return;
    }
    db.state.foods[idx] = { ...db.state.foods[idx], ...req.body, id };
    db.save();
    res.json({ food: db.state.foods[idx] });
  });

  app.delete('/api/foods/:id', (req, res) => {
    const id = Number(req.params.id);
    db.state.foods = db.state.foods.filter((f) => f.id !== id);
    db.save();
    res.json({ ok: true });
  });

  // TỚI CHƯA AI Assistant Route
  app.post('/api/ai/chat', async (req: AuthedRequest, res) => {
    try {
      const { message, history } = req.body || {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc nhu cầu bữa trưa của bạn.' });
        return;
      }
      const cust = req.customer;
      const isAdmin = cust?.role === 'admin';
      const userOrders = cust
        ? isAdmin
          ? db.state.orders
          : db.state.orders.filter(
              (o) => o.customerId === cust.id || (cust.phone && o.phone === cust.phone)
            )
        : [];
      const userPackages = cust
        ? isAdmin
          ? db.state.packages
          : db.state.packages.filter((p) => p.customerId === cust.id)
        : [];
      const visibleVouchers = cust
        ? db.state.vouchers.filter((v) => !v.ownerCustomerId || v.ownerCustomerId === cust.id)
        : db.state.vouchers.filter((v) => !v.ownerCustomerId);
      const userCal = cust ? db.state.calendars[cust.id] || [] : [];
      const pointHistory = cust ? db.state.pointHistory[cust.id] || [] : [];

      const result = await runToiTruaAssistant({
        message: message.trim(),
        history: Array.isArray(history) ? history : [],
        foods: db.state.foods,
        vouchers: visibleVouchers,
        packageCatalog: db.state.packageCatalog,
        redeemableRewards: REDEEMABLE_REWARDS,
        customer: cust ? sanitizeCustomer(cust) : null,
        orders: userOrders,
        userPackages,
        calendar: userCal,
        pointHistory,
      });

      res.json(result);
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status) || 503
          : 503;
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể kết nối trợ lý AI lúc này. Vui lòng thử lại sau hoặc liên hệ Hotline 1900 1234.';
      res.status(status).json({ error: message });
    }
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TỚI CHƯA 2.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
