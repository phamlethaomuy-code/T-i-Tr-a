import React, { useState, useRef, useEffect } from 'react';
import type { FoodItem, PageId } from '../types';
import { formatVND } from '../data/initialData';
import { resolveDishImage } from '../data/assets';
import { api } from '../services/api';
import {
  ArrowRight,
  Calendar,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

interface AiAssistantWidgetProps {
  foods: FoodItem[];
  onAddToCart: (food: FoodItem) => void;
  onOpenDetail: (food: FoodItem) => void;
  onApplySuggestedPlan: (plan: { dayIndex: number; foodId: number; reason: string }[]) => void;
  onNavigate: (page: PageId) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  recommendedDishIds?: number[];
  suggestedWeeklyPlan?: { dayIndex: number; foodId: number; reason: string }[];
  suggestedAction?: { label: string; page: PageId };
  isError?: boolean;
  retryPrompt?: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Xin chào! Mình là Trợ lý TỚI CHƯA. Mình có thể gợi ý món ngon theo ngân sách, hướng dẫn đặt hàng từng bước, kiểm tra mã giảm giá, gói suất ăn, chính sách giao/hủy hoặc tra cứu đơn hàng của bạn. Bạn cần hỗ trợ gì hôm nay?',
};

const QUICK_PROMPTS = [
  'Gợi ý món trưa dưới 55k',
  'Hướng dẫn đặt cơm từng bước',
  'Mã giảm giá & gói suất ăn hiện có',
  'Chính sách giao hàng & hủy đơn',
  'Kiểm tra đơn hàng của tôi',
  'Lên lịch ăn tuần Thứ 2 – Thứ 6',
];

export const AiAssistantWidget: React.FC<AiAssistantWidgetProps> = ({
  foods,
  onAddToCart,
  onOpenDetail,
  onApplySuggestedPlan,
  onNavigate,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  const handleResetChat = () => {
    if (loading) return;
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  };

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: 'u-' + Date.now(),
      role: 'user',
      text: clean,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .slice(-11, -1)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await api.aiChat(clean, apiHistory);
      setMessages((prev) => [
        ...prev,
        {
          id: 'm-' + Date.now(),
          role: 'model',
          text: res.reply,
          recommendedDishIds: res.recommendedDishIds,
          suggestedWeeklyPlan: res.suggestedWeeklyPlan,
          suggestedAction: res.suggestedAction,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : 'Trợ lý AI hiện chưa kết nối được. Vui lòng thử lại sau hoặc liên hệ Hotline 1900 1234.',
          isError: true,
          retryPrompt: clean,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#6E1A14] via-[#5A1410] to-[#3E0C09] hover:from-[#5A1410] hover:to-[#3E0C09] text-[#FFF8EE] shadow-[0_14px_34px_rgba(62,12,9,0.34)] border border-[#F5B041]/55 flex items-center gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <Sparkles className="w-4 h-4 text-[#F5B041]" />
          <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
            Trợ lý Tới Chưa
          </span>
        </button>
      )}

      {/* Chat Drawer / Panel */}
      {open && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-50 bg-[#FFFDF9] rounded-[20px] border border-[#E3D5C8] shadow-[0_24px_60px_rgba(62,12,9,0.28)] flex flex-col max-h-[82vh] h-[600px] overflow-hidden">
          {/* Header */}
          <div className="shrink-0 px-5 py-4 bg-gradient-to-r from-[#6E1A14] via-[#5A1410] to-[#3E0C09] bg-culinary-dots text-[#FFF8EE] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#340907]/90 border border-[#F5B041]/45 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-[#F5B041]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#FFF8EE]">TỚI CHƯA AI</div>
                <div className="text-[11px] text-[#F5DDD0]">
                  Tư vấn thực đơn, đặt món & hỗ trợ đơn hàng
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                disabled={loading || messages.length <= 1}
                aria-label="Bắt đầu cuộc trò chuyện mới"
                title="Cuộc trò chuyện mới"
                className="w-8 h-8 rounded-lg hover:bg-[#5A1410] disabled:opacity-40 flex items-center justify-center text-[#F5DDD0] hover:text-[#FFF8EE] cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng trợ lý AI"
                className="w-8 h-8 rounded-lg hover:bg-[#5A1410] flex items-center justify-center text-[#F5DDD0] hover:text-[#FFF8EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Prompts */}
          <div className="shrink-0 px-4 py-2.5 bg-[#FFF6EB] border-b border-[#E3D5C8] flex gap-1.5 overflow-x-auto scrollbar-none">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#E3D5C8] hover:border-[#6E1A14] disabled:opacity-60 text-[11px] font-medium text-[#241914] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FDF9F5]">
            {messages.map((msg) => {
              const recommendedDishes = (msg.recommendedDishIds || [])
                .map((id) => foods.find((f) => f.id === id))
                .filter((f): f is FoodItem => Boolean(f));

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  } space-y-2`}
                >
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#6E1A14] text-[#FFF8EE]'
                        : msg.isError
                        ? 'bg-[#FFF6EB] text-[#6E1A14] border border-[#C84B24]'
                        : 'bg-[#FFFDF9] text-[#241914] border border-[#E3D5C8] shadow-xs'
                    }`}
                  >
                    {msg.text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                      part.startsWith('**') && part.endsWith('**') ? (
                        <strong key={idx} className="font-semibold">
                          {part.slice(2, -2)}
                        </strong>
                      ) : (
                        <React.Fragment key={idx}>{part}</React.Fragment>
                      )
                    )}
                  </div>

                  {/* Retry button on error */}
                  {msg.isError && msg.retryPrompt && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(msg.retryPrompt!)}
                      className="px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#6E1A14] text-[#6E1A14] hover:bg-[#FFF6EB] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Thử lại câu hỏi</span>
                    </button>
                  )}

                  {/* Interactive Dish Recommendations */}
                  {recommendedDishes.length > 0 && (
                    <div className="w-full space-y-2">
                      {recommendedDishes.map((dish) => (
                        <div
                          key={dish.id}
                          className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E3D5C8] flex items-center gap-2.5 shadow-xs"
                        >
                          <img
                            src={resolveDishImage(dish.id, dish.imageUrl)}
                            alt={dish.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover shrink-0 bg-[#FFF6EB] border border-[#E3D5C8]"
                          />
                          <button
                            type="button"
                            onClick={() => onOpenDetail(dish)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[#241914] truncate hover:text-[#6E1A14]">
                              {dish.name}
                            </div>
                            <div className="text-[11px] text-[#C84B24] font-semibold tabular-nums">
                              {formatVND(dish.price)}{' '}
                              {dish.nutrition?.calories ? (
                                <span className="text-[#695951] font-normal">
                                  · {dish.nutrition.calories} kcal
                                </span>
                              ) : null}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddToCart(dish)}
                            aria-label={`Thêm ${dish.name}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FFF8EE] text-[11px] font-medium shrink-0 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Thêm</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Apply Weekly Plan CTA */}
                  {msg.suggestedWeeklyPlan && msg.suggestedWeeklyPlan.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplySuggestedPlan(msg.suggestedWeeklyPlan!);
                        setOpen(false);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#6E1A14] hover:bg-[#5A1410] text-[#FFF8EE] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#F5B041]" />
                      <span>Áp dụng thực đơn tuần này vào Lịch ăn</span>
                    </button>
                  )}

                  {/* Contextual Quick Navigation CTA */}
                  {msg.suggestedAction && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(msg.suggestedAction!.page);
                        setOpen(false);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#6E1A14] text-[#6E1A14] hover:bg-[#6E1A14] hover:text-[#FFF8EE] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>{msg.suggestedAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="px-3.5 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#E3D5C8] text-xs text-[#695951] flex items-center gap-2">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6E1A14] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6E1A14] animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6E1A14] animate-bounce [animation-delay:240ms]" />
                  </span>
                  <span>Đang kiểm tra dữ liệu và trả lời bạn...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="shrink-0 p-3 bg-[#FFFDF9] border-t border-[#E3D5C8] flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi về món ăn, đặt hàng, mã giảm giá, đơn hàng..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E3D5C8] bg-[#FDF9F5] focus:bg-white focus:border-[#6E1A14] text-xs text-[#241914] outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="w-9 h-9 rounded-xl bg-[#C84B24] hover:bg-[#AD3E1B] disabled:bg-[#E3D5C8] disabled:text-[#695951] text-[#FFF8EE] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
