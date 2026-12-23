import React, { useState } from 'react';
import {
  Box,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CookingPot,
  HelpCircle,
  MapPin,
  Package,
  RotateCcw,
  Star,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import type { Order, OrderStatus, PageId, ReviewItem } from '../types';
import { formatVND } from '../data/initialData';
import { api } from '../services/api';

interface OrdersViewProps {
  orders: Order[];
  onCancelOrder: (orderId: string) => void;
  onReorder: (order: Order) => void;
  onReviewSubmitted: (review: ReviewItem) => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}

const TRACKING_STAGES: {
  status: OrderStatus;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    status: 'Chờ xác nhận',
    label: 'Đơn hàng đã tiếp nhận',
    desc: 'Hệ thống đã ghi nhận yêu cầu',
    icon: ClipboardCheck,
  },
  {
    status: 'Đang chuẩn bị',
    label: 'Đang chuẩn bị món',
    desc: 'Bếp đang chế biến nóng hổi',
    icon: CookingPot,
  },
  {
    status: 'Đang đóng gói',
    label: 'Đang đóng gói',
    desc: 'Niêm phong hộp giữ nhiệt sạch sẽ',
    icon: Box,
  },
  {
    status: 'Đang giao',
    label: 'Đang giao hàng',
    desc: 'Tài xế đang trên đường giao cơm',
    icon: Truck,
  },
  {
    status: 'Đã giao',
    label: 'Đã giao thành công',
    desc: 'Hoàn tất giao bữa trưa',
    icon: CheckCircle2,
  },
];

function getStageIndex(status: OrderStatus): number {
  switch (status) {
    case 'Chờ xác nhận':
    case 'Đã xác nhận':
      return 0;
    case 'Đang chuẩn bị':
      return 1;
    case 'Đang đóng gói':
      return 2;
    case 'Đang giao':
      return 3;
    case 'Đã giao':
      return 4;
    default:
      return -1;
  }
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  onCancelOrder,
  onReorder,
  onReviewSubmitted,
  onNavigate,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [supportOrder, setSupportOrder] = useState<Order | null>(null);
  const [supportSubject, setSupportSubject] = useState('Hỗ trợ thời gian giao hàng');
  const [supportMessage, setSupportMessage] = useState('');

  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewFoodId, setReviewFoodId] = useState<number>(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'active') return !['Đã giao', 'Đã hủy', 'Giao thất bại'].includes(o.status);
    if (filter === 'completed') return o.status === 'Đã giao';
    if (filter === 'cancelled') return o.status === 'Đã hủy';
    return true;
  });

  const handleSendSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportOrder) return;
    try {
      const res = await api.submitOrderSupport(supportOrder.id, supportSubject, supportMessage);
      onToast(`Đã gửi yêu cầu hỗ trợ ${res.ticket.id} cho đơn #${supportOrder.id}`);
      setSupportOrder(null);
      setSupportMessage('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể gửi yêu cầu hỗ trợ');
    }
  };

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    try {
      const res = await api.submitReview({
        foodId: reviewFoodId || reviewOrder.items[0]?.id,
        rating: reviewRating,
        comment: reviewComment,
        orderId: reviewOrder.id,
      });
      onReviewSubmitted(res.review);
      onToast('Cảm ơn bạn đã đánh giá món ăn!');
      setReviewOrder(null);
      setReviewComment('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Vui lòng đăng nhập để đánh giá món ăn');
    }
  };

  return (
    <div className="space-y-7">
      <div className="rounded-[22px] bg-gradient-to-br from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-md">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5B041] mb-1">
            Order Tracking
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FFF8EE]">
            Theo dõi & Lịch sử đơn hàng
          </h1>
          <p className="text-sm text-[#F5DDD0] mt-1">
            Cập nhật trạng thái chuẩn bị, đóng gói và giao cơm theo thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#340907]/90 border border-[#F5B041]/35 text-xs font-medium self-start sm:self-auto">
          {[
            { id: 'all' as const, label: `Tất cả (${orders.length})` },
            { id: 'active' as const, label: 'Đang xử lý' },
            { id: 'completed' as const, label: 'Đã giao' },
            { id: 'cancelled' as const, label: 'Đã hủy' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#F5B041] text-[#241914] font-semibold'
                  : 'text-[#F5DDD0] hover:text-[#FFF8EE]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-[20px] p-12 border border-[#E3D5C8] text-center space-y-3">
          <Package className="w-10 h-10 text-[#6E1A14] mx-auto" />
          <h3 className="font-editorial text-xl font-semibold text-[#241914]">
            Chưa có đơn hàng nào
          </h3>
          <p className="text-xs text-[#695951]">
            Chọn món ăn yêu thích trong thực đơn để đặt bữa trưa đầu tiên.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="px-5 py-2.5 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-xs font-semibold cursor-pointer"
          >
            Khám phá thực đơn
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const isCancelled = order.status === 'Đã hủy' || order.status === 'Giao thất bại';
            const stageIdx = getStageIndex(order.status);

            return (
              <article
                key={order.id}
                className="bg-[#FFFDF9] rounded-[20px] border border-[#E3D5C8] p-5 sm:p-7 space-y-5 shadow-xs"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8DDD4] pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-base font-semibold text-[#6E1A14]">#{order.id}</span>
                    <span aria-hidden="true" className="text-[#695951]">·</span>
                    <span className="text-[#695951]">{order.payStatus}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                        isCancelled ? 'text-[#C84B24]' : 'text-[#6E1A14]'
                      }`}
                    >
                      {isCancelled ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-[#C84B24]" />}
                      <span>{order.status}</span>
                    </span>
                  </div>
                </div>

                {/* 5-Stage Tracking Timeline */}
                {!isCancelled && (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {TRACKING_STAGES.map((st, idx) => {
                      const Icon = st.icon;
                      const completed = idx <= stageIdx;
                      const current = idx === stageIdx;
                      const serverStep = order.timeline?.find((t) => t.status === st.status);
                      return (
                        <div
                          key={st.status}
                          className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                            current
                              ? 'border-[#F5B041] bg-[#FFF6EB] ring-1 ring-[#F5B041]/50'
                              : completed
                              ? 'border-[#E3D5C8] bg-[#FDF9F5]'
                              : 'border-[#E8DDD4] bg-[#FFFDF9]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <Icon className={`w-4 h-4 ${completed ? 'text-[#6E1A14]' : 'text-[#695951]'}`} />
                            <span className="text-[10px] text-[#695951] tabular-nums">
                              {completed ? serverStep?.timestamp || 'Đã xong' : 'Chờ'}
                            </span>
                          </div>
                          <div className={`font-semibold ${completed ? 'text-[#241914]' : 'text-[#695951]'}`}>{st.label}</div>
                          <div className="text-[11px] text-[#695951] leading-snug">{st.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
                  <div className="space-y-1">
                    <div className="text-[#695951] flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-[#6E1A14]" />
                      <span>Thời gian giao</span>
                    </div>
                    <div className="font-semibold text-[#241914] tabular-nums">{order.day}</div>
                    <div className="text-[#695951] tabular-nums">Khung giờ: {order.time}</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[#695951] flex items-center gap-1.5 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#6E1A14]" />
                      <span>Người nhận</span>
                    </div>
                    <div className="font-semibold text-[#241914]">
                      {order.name} · {order.phone}
                    </div>
                    <div className="text-[#695951] line-clamp-2">{order.address}</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[#695951] font-medium">Tổng thanh toán</div>
                    <div className="text-base font-semibold text-[#C84B24] tabular-nums">
                      {formatVND(order.total)}
                    </div>
                    <div className="text-[#695951]">{order.payment}</div>
                  </div>
                </div>

                {/* Items */}
                <div className="p-4 rounded-xl bg-[#FDF9F5] border border-[#E3D5C8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-center justify-between bg-[#FFFDF9] px-3 py-2 rounded-lg border border-[#E3D5C8]"
                    >
                      <span className="font-medium text-[#241914] truncate">{item.name}</span>
                      <span className="font-semibold text-[#C84B24] ml-2 tabular-nums">× {item.qty}</span>
                    </div>
                  ))}
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8DDD4]">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      className="px-3.5 py-2 rounded-xl border border-[#6E1A14] text-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Đặt lại đơn này</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupportOrder(order)}
                      className="px-3.5 py-2 rounded-xl border border-[#E3D5C8] text-[#241914] hover:border-[#6E1A14] hover:bg-[#FFF6EB] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Yêu cầu hỗ trợ</span>
                    </button>
                    {order.status === 'Đã giao' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewOrder(order);
                          setReviewFoodId(order.items[0]?.id || 0);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#F5B041] hover:bg-[#E5A030] text-[#241914] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>Đánh giá món</span>
                      </button>
                    )}
                  </div>

                  {!isCancelled && order.status !== 'Đã giao' && (
                    <button
                      type="button"
                      onClick={() => onCancelOrder(order.id)}
                      className="px-3.5 py-2 rounded-xl border border-[#E3D5C8] text-[#C84B24] hover:bg-[#FFF6EB] text-xs font-medium cursor-pointer"
                    >
                      Hủy đơn (trước 07:00)
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Support Modal */}
      {supportOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#241914]/65 flex items-center justify-center p-4"
          onClick={() => setSupportOrder(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSendSupport}
            className="bg-[#FFFDF9] rounded-[20px] p-6 max-w-md w-full border border-[#E3D5C8] space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#241914]">
                Hỗ trợ đơn #{supportOrder.id}
              </h3>
              <button
                type="button"
                onClick={() => setSupportOrder(null)}
                className="p-1 text-[#695951] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#241914] mb-1">Vấn đề cần hỗ trợ</label>
              <select
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
              >
                <option>Hỗ trợ thời gian giao hàng</option>
                <option>Thay đổi địa chỉ nhận cơm</option>
                <option>Kiểm tra thanh toán / hoàn tiền</option>
                <option>Góp ý chất lượng món ăn</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#241914] mb-1">Chi tiết yêu cầu *</label>
              <textarea
                required
                rows={3}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Nhập nội dung cần bộ phận CSKH hỗ trợ..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-sm font-semibold cursor-pointer"
            >
              Gửi yêu cầu hỗ trợ
            </button>
          </form>
        </div>
      )}

      {/* Post-Delivery Review Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#241914]/65 flex items-center justify-center p-4"
          onClick={() => setReviewOrder(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSendReview}
            className="bg-[#FFFDF9] rounded-[20px] p-6 max-w-md w-full border border-[#E3D5C8] space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#241914]">
                Đánh giá bữa trưa #{reviewOrder.id}
              </h3>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="p-1 text-[#695951] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#241914] mb-1">Chọn món muốn đánh giá</label>
              <select
                value={reviewFoodId}
                onChange={(e) => setReviewFoodId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
              >
                {reviewOrder.items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#241914] mb-1.5">Số sao</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setReviewRating(s)}
                    className="p-2 rounded-lg border border-[#E3D5C8] bg-[#FDF9F5] cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        s <= reviewRating ? 'fill-[#F5B041] text-[#F5B041]' : 'text-[#695951]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#241914] mb-1">Nhận xét thực tế *</label>
              <textarea
                required
                minLength={4}
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Hương vị món ăn, độ nóng và thời gian giao hàng..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white text-sm text-[#241914] outline-none focus:border-[#6E1A14]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-sm font-semibold cursor-pointer"
            >
              Gửi đánh giá
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
