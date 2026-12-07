import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquareLock,
  Send,
  User,
  Bot as BotIcon,
  Clock,
  Search,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Plus,
  CornerDownLeft,
  CheckCheck,
  Sparkles,
  Users,
  ShieldCheck,
  ChevronLeft,
  ExternalLink,
  MessageCircle,
  Mail
} from 'lucide-react';
import { Bot, BotConversation, BotPrivateMessage, RoomPlayer } from '../types';

interface BotDmsGuideTabProps {
  bots: Bot[];
  selectedBotId: string;
  onSelectBotId: (id: string) => void;
  roomPlayers: RoomPlayer[];
  onStartBot: (bot: Bot) => Promise<void>;
}

export const BotDmsGuideTab: React.FC<BotDmsGuideTabProps> = ({
  bots,
  selectedBotId,
  onSelectBotId,
  roomPlayers,
  onStartBot
}) => {
  const [conversations, setConversations] = useState<BotConversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendSuccessToast, setSendSuccessToast] = useState<string | null>(null);
  const [sendErrorToast, setSendErrorToast] = useState<string | null>(null);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [newChatInput, setNewChatInput] = useState('');
  const [newChatTargetPlayer, setNewChatTargetPlayer] = useState<RoomPlayer | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sendChannel, setSendChannel] = useState<'inbox' | 'room'>('inbox');

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const prevMessagesCountRef = useRef<number>(0);

  const currentBot = bots.find(b => b.id === selectedBotId) || bots[0];

  // Quick reply ready-made templates
  const quickReplies = [
    'أهلاً بك! كيف يمكنني مساعدتك اليوم؟ 👋',
    'شكراً لتواصلك، طلبك قيد المتابعة وسيتم تنفيذه ✨',
    'اكتب !اوامر في شات الغرفة لعرض كافة الأوامر المتاحة 📜',
    'أنا بوت الغرفة التلقائي، أهلاً وسهلاً بك في روماتنا 🌸',
    'تم تسجيل استفسارك بنجاح وسيتواصل معك المشرف قريباً 🛡️',
    'يرجى الالتزام بقوانين الغرفة لتجنب الطرد أو الإنذار ⚠️'
  ];

  // Fetch DMs for the currently selected bot
  const fetchConversations = async (botId: string) => {
    if (!botId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/bots/${botId}/dms`);
      const data = await res.json();
      if (data.conversations && Array.isArray(data.conversations)) {
        setConversations(data.conversations);
        // If no user selected yet and conversations exist, select the first one
        if (!selectedUserId && data.conversations.length > 0) {
          setSelectedUserId(data.conversations[0].userId);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch bot DMs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentBot?.id) {
      fetchConversations(currentBot.id);
    }
  }, [currentBot?.id]);

  // Listen for SSE updates on active bot's stream
  useEffect(() => {
    if (!currentBot?.id) return;
    let sse: EventSource | null = null;
    try {
      sse = new EventSource(`/api/bots/${currentBot.id}/stream`);

      sse.addEventListener('init_dms', (e: MessageEvent) => {
        try {
          const list = JSON.parse(e.data);
          if (Array.isArray(list)) {
            setConversations(list);
            if (!selectedUserId && list.length > 0) {
              setSelectedUserId(list[0].userId);
            }
          }
        } catch (err) {}
      });

      sse.addEventListener('dms_updated', (e: MessageEvent) => {
        try {
          const list = JSON.parse(e.data);
          if (Array.isArray(list)) {
            setConversations(list);
          }
        } catch (err) {}
      });

      sse.addEventListener('private_message', (e: MessageEvent) => {
        try {
          const newMsg: BotPrivateMessage = JSON.parse(e.data);
          setConversations(prev => {
            const copy = [...prev];
            const targetKey = newMsg.userId;
            const index = copy.findIndex(c => c.userId === targetKey || c.username.toLowerCase() === newMsg.username.toLowerCase());
            if (index !== -1) {
              const existing = copy[index];
              const updatedMessages = [...existing.messages];
              if (!updatedMessages.some(m => m.id === newMsg.id)) {
                updatedMessages.push(newMsg);
              }
              copy[index] = {
                ...existing,
                lastMessage: newMsg.text,
                lastTimestamp: newMsg.timestamp,
                lastDirection: newMsg.direction,
                messages: updatedMessages
              };
            } else {
              // Create new conversation entry
              copy.unshift({
                userId: newMsg.userId,
                username: newMsg.username,
                conversationId: newMsg.conversationId,
                lastMessage: newMsg.text,
                lastTimestamp: newMsg.timestamp,
                lastDirection: newMsg.direction,
                unreadCount: 0,
                messages: [newMsg],
                inRoom: roomPlayers.some(p => p.username.toLowerCase() === newMsg.username.toLowerCase() || String(p.id) === String(newMsg.userId))
              });
            }
            return copy.sort((a, b) => b.lastTimestamp - a.lastTimestamp);
          });
        } catch (err) {}
      });
    } catch (err) {}

    return () => {
      if (sse) sse.close();
    };
  }, [currentBot?.id, roomPlayers]);

  // Selected conversation object
  const activeConversation = conversations.find(
    c => c.userId === selectedUserId || c.username.toLowerCase() === (selectedUserId || '').toLowerCase()
  );

  // Scroll strictly inside the message container WITHOUT forcing page / window scroll
  const scrollToMessagesBottom = (smooth = false) => {
    const el = messagesContainerRef.current;
    if (!el) return;
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  };

  // When switching selected user/conversation, scroll container directly to bottom without page jumping
  useEffect(() => {
    if (selectedUserId) {
      setTimeout(() => {
        scrollToMessagesBottom(false);
      }, 30);
    }
  }, [selectedUserId]);

  // When new messages arrive: only auto-scroll if user is already near bottom (no forced scroll)
  useEffect(() => {
    const currentCount = activeConversation?.messages?.length || 0;
    if (currentCount > prevMessagesCountRef.current) {
      const el = messagesContainerRef.current;
      if (el) {
        const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
        if (isNearBottom) {
          scrollToMessagesBottom(true);
        }
      }
      prevMessagesCountRef.current = currentCount;
    }
  }, [activeConversation?.messages]);

  // Send Reply Handler
  const handleSendReply = async () => {
    if (!currentBot) return;
    if (!replyText.trim()) return;
    if (!activeConversation && !newChatTargetPlayer) return;

    if (currentBot.status !== 'running') {
      setSendErrorToast(`⚠️ البوت @${currentBot.username} متوقف حالياً. يرجى تشغيل البوت أولاً ليتمكن من الاتصال بالغرفة وإرسال الرسائل!`);
      setTimeout(() => setSendErrorToast(null), 6000);
      return;
    }

    const targetUserId = activeConversation?.userId || newChatTargetPlayer?.id || null;
    const targetUsername = activeConversation?.username || newChatTargetPlayer?.username || null;
    const convId = activeConversation?.conversationId || null;

    setIsSending(true);
    setSendErrorToast(null);
    setSendSuccessToast(null);

    try {
      const res = await fetch(`/api/bots/${currentBot.id}/dms/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUserId,
          username: targetUsername,
          conversationId: convId,
          message: replyText.trim(),
          type: sendChannel
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل إرسال الرد بالخاص');
      }

      setReplyText('');
      setSendSuccessToast(
        sendChannel === 'room'
          ? `تم إرسال الرسالة في شات الغرفة مع إشارة للاعب @${targetUsername || targetUserId} بنجاح! 📢`
          : `تم إرسال الرسالة إلى بريد وخاص اللاعب @${targetUsername || targetUserId} بنجاح! ✉️`
      );
      setTimeout(() => setSendSuccessToast(null), 4500);

      // Re-fetch to ensure sync and smoothly scroll messages container
      fetchConversations(currentBot.id);
      setTimeout(() => scrollToMessagesBottom(true), 60);

      if (isNewChatModalOpen) {
        setIsNewChatModalOpen(false);
        setNewChatTargetPlayer(null);
        setNewChatInput('');
        if (targetUserId) setSelectedUserId(targetUserId);
      }
    } catch (err: any) {
      setSendErrorToast(err?.message || 'حدث خطأ أثناء محاولة إرسال الرد');
      setTimeout(() => setSendErrorToast(null), 5000);
    } finally {
      setIsSending(false);
      textareaRef.current?.focus({ preventScroll: true });
    }
  };

  // Handle Enter key for sending
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  // Delete / Clear conversation
  const handleDeleteConversation = async (userId: string) => {
    if (!currentBot) return;
    if (!confirm('هل أنت متأكد من مسح هذه المحادثة الخاصة؟')) return;
    try {
      await fetch(`/api/bots/${currentBot.id}/dms/${userId}`, { method: 'DELETE' });
      setConversations(prev => prev.filter(c => c.userId !== userId));
      if (selectedUserId === userId) {
        const remaining = conversations.filter(c => c.userId !== userId);
        setSelectedUserId(remaining.length > 0 ? remaining[0].userId : null);
      }
    } catch (err) {
      console.warn('Failed to delete conversation:', err);
    }
  };

  // Filter conversations by search
  const filteredConversations = conversations.filter(c => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.username.toLowerCase().includes(q) ||
      (c.userId && c.userId.toLowerCase().includes(q)) ||
      c.lastMessage.toLowerCase().includes(q)
    );
  });

  // Time formatter
  const formatTimeAgo = (timestamp: number) => {
    if (!timestamp) return '';
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return 'الآن';
    if (diffSec < 3600) return `منذ ${Math.floor(diffSec / 60)} د`;
    if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} س`;
    return new Date(timestamp).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
  };

  // Copy ID Helper
  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-[#141420] border border-[#27273a] rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0 shadow-inner">
              <MessageSquareLock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-wide">دليل رد بوتات بالخاص 💬</h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 font-medium">
                  رسائل الخاص والمحادثات
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                استعراض فوري لجميع اللاعبين الذين تواصلوا مع البوت في الخاص، مع إمكانية كتابة ردود خاصة من الموقع ليرسلها البوت فورياً للاعب في اللعبة.
              </p>
            </div>
          </div>

          {/* Quick Refresh Button */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              onClick={() => currentBot && fetchConversations(currentBot.id)}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-[#1c1c2e] hover:bg-[#25253e] border border-[#2e2e48] text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
              title="تحديث المحادثات"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
              <span>تحديث</span>
            </button>
            <button
              onClick={() => setIsNewChatModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-purple-600/25"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>رسالة جديدة للاعب</span>
            </button>
          </div>
        </div>

        {/* Bot Selector Bar */}
        <div className="mt-5 pt-5 border-t border-[#222235]">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <span className="text-xs font-bold text-gray-300 flex items-center gap-2">
              <BotIcon className="w-3.5 h-3.5 text-purple-400" />
              <span>اختر البوت لإدارة رسائل الخاص:</span>
            </span>
            <span className="text-[11px] text-gray-400">
              عدد البوتات المتاحة: <strong className="text-white">{bots.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {bots.map((b) => {
              const isSelected = b.id === currentBot?.id;
              const isRunning = b.status === 'running';
              return (
                <button
                  key={b.id}
                  onClick={() => onSelectBotId(b.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    isSelected
                      ? 'bg-purple-600/20 border-purple-500 text-white shadow-md shadow-purple-900/30'
                      : 'bg-[#181828] hover:bg-[#1f1f33] border-[#292940] text-gray-300 hover:text-white'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'
                    }`}
                  />
                  <span>{b.botRealName || b.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-gray-400">
                    {b.roomName || 'غرفة'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bot Stopped Warning if applicable */}
      {currentBot && currentBot.status !== 'running' && (
        <div className="bg-amber-950/40 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-xs">
              <span className="font-bold">تنبيه: البوت ({currentBot.botRealName || currentBot.name}) متوقف حالياً.</span>
              <p className="text-amber-300/80 mt-0.5">
                يمكنك معاينة الرسائل السابقة، ولكن لإرسال رد جديد بالخاص للاعب في Highrise يجب تشغيل البوت أولاً.
              </p>
            </div>
          </div>
          <button
            onClick={() => onStartBot(currentBot)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-xl transition-all shadow-md shadow-amber-500/20 shrink-0 flex items-center gap-1.5"
          >
            <span>تشغيل البوت الآن ▶️</span>
          </button>
        </div>
      )}

      {/* Notifications Toast */}
      {sendSuccessToast && (
        <div className="bg-emerald-950/80 border border-emerald-500/40 rounded-xl p-3.5 text-xs text-emerald-200 flex items-center gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
          <CheckCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{sendSuccessToast}</span>
        </div>
      )}
      {sendErrorToast && (
        <div className="bg-rose-950/80 border border-rose-500/40 rounded-xl p-3.5 text-xs text-rose-200 flex items-center gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{sendErrorToast}</span>
        </div>
      )}

      {/* Main Two-Column View: Senders List & Conversation Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Senders / Contacts Sidebar (4 cols on lg) */}
        <div className="lg:col-span-4 bg-[#141420] border border-[#27273a] rounded-2xl p-4 flex flex-col h-[650px] shadow-lg">
          {/* Senders Header & Search */}
          <div className="space-y-3 pb-3 border-b border-[#242438]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white">المرسلون في الخاص</h3>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1e1e30] text-purple-300 font-semibold border border-[#2f2f48]">
                {conversations.length} مرسل
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث باسم اللاعب أو الرسالة..."
                className="w-full bg-[#0d0d15] border border-[#27273a] rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-[11px]"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Senders List */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pt-3 pr-1 scrollbar-thin">
            {filteredConversations.length === 0 ? (
              <div className="text-center py-12 px-4 text-gray-400 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#1c1c2e] border border-[#2e2e48] flex items-center justify-center mx-auto text-gray-500">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-300">لا توجد رسائل خاصة حتى الآن</p>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                    عندما يرسل أي لاعب رسالة خاصة للبوت في اللعبة ستظهر محادثته هنا فورياً.
                  </p>
                </div>
                <button
                  onClick={() => setIsNewChatModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-bold transition-colors"
                >
                  + إرسال رسالة للاعب الآن
                </button>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = c.userId === selectedUserId || c.username.toLowerCase() === (selectedUserId || '').toLowerCase();
                const isPlayerInRoom = roomPlayers.some(
                  p => p.username.toLowerCase() === c.username.toLowerCase() || (c.userId && String(p.id) === String(c.userId))
                );

                return (
                  <div
                    key={c.userId || c.username}
                    onClick={() => setSelectedUserId(c.userId)}
                    className={`group p-3 rounded-xl cursor-pointer transition-all border text-right relative ${
                      isSelected
                        ? 'bg-purple-600/15 border-purple-500/60 shadow-md shadow-purple-950/20'
                        : 'bg-[#181828] hover:bg-[#1e1e32] border-[#25253c] hover:border-[#353554]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white text-xs font-bold uppercase shadow-inner">
                            {c.username.substring(0, 2) || 'لاعب'}
                          </div>
                          {isPlayerInRoom && (
                            <span
                              className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#141420]"
                              title="متواجد في الغرفة الآن"
                            />
                          )}
                        </div>

                        {/* Name & ID */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate max-w-[120px]">
                              @{c.username}
                            </span>
                            {isPlayerInRoom ? (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/20">
                                بالغرفة
                              </span>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-gray-500/15 text-gray-400 font-semibold">
                                خارجها
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-gray-400 block truncate">
                            ID: {c.userId ? `${c.userId.substring(0, 8)}...` : 'غير مسجل'}
                          </span>
                        </div>
                      </div>

                      {/* Timestamp */}
                      <span className="text-[10px] text-gray-400 shrink-0 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {formatTimeAgo(c.lastTimestamp)}
                      </span>
                    </div>

                    {/* Last message preview */}
                    <div className="mt-2 text-[11px] text-gray-300 truncate flex items-center gap-1.5">
                      <span className="text-purple-400 text-[10px]">
                        {c.lastDirection === 'out' ? 'أنت:' : 'اللاعب:'}
                      </span>
                      <span className="truncate">{c.lastMessage || 'رسالة جديدة'}</span>
                    </div>

                    {/* Message Count Chip */}
                    <div className="mt-2 flex items-center justify-between text-[10px] text-gray-500 border-t border-[#222235] pt-1.5">
                      <span className="flex items-center gap-1 text-purple-400">
                        <MessageSquareLock className="w-3 h-3" />
                        {c.messages.length} {c.messages.length === 1 ? 'رسالة' : 'رسائل'}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteConversation(c.userId);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-rose-400 transition-opacity p-1"
                        title="مسح المحادثة"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Info bar at bottom of sidebar */}
          <div className="mt-3 pt-3 border-t border-[#242438] text-[11px] text-gray-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>متواجد بالغرفة ({roomPlayers.length})</span>
            </span>
            <span className="text-purple-400 font-semibold">{currentBot?.botRealName || currentBot?.name}</span>
          </div>
        </div>

        {/* Right Column: Conversation Stream & Reply Composer (8 cols on lg) */}
        <div className="lg:col-span-8 bg-[#141420] border border-[#27273a] rounded-2xl flex flex-col h-[650px] shadow-lg overflow-hidden">
          {activeConversation ? (
            <>
              {/* Active Conversation Header */}
              <div className="p-4 bg-[#181828] border-b border-[#27273a] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-inner shrink-0">
                    {activeConversation.username.substring(0, 2) || 'لاعب'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white text-sm truncate">
                        @{activeConversation.username}
                      </h3>
                      {roomPlayers.some(
                        p => p.username.toLowerCase() === activeConversation.username.toLowerCase() || (activeConversation.userId && String(p.id) === String(activeConversation.userId))
                      ) ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 font-bold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          متواجد في الغرفة الآن
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-500/15 text-gray-400 font-medium">
                          خارج الغرفة
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-400">
                      <span>ID: {activeConversation.userId || 'غير معروف'}</span>
                      {activeConversation.userId && (
                        <button
                          onClick={() => handleCopyId(activeConversation.userId)}
                          className="hover:text-purple-400 transition-colors"
                          title="نسخ المعرّف"
                        >
                          {copiedId === activeConversation.userId ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteConversation(activeConversation.userId)}
                    className="p-2 rounded-xl bg-[#1c1c2e] hover:bg-rose-950/40 text-gray-400 hover:text-rose-300 border border-[#2e2e48] hover:border-rose-500/30 transition-all text-xs flex items-center gap-1.5"
                    title="مسح المحادثة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">مسح المحادثة</span>
                  </button>
                </div>
              </div>

              {/* Messages History View */}
              <div ref={messagesContainerRef} className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#0f0f18] scrollbar-thin">
                {activeConversation.messages.map((m) => {
                  const isOut = m.direction === 'out';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isOut ? 'items-end' : 'items-start'}`}
                    >
                      {/* Sender Tag */}
                      <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-gray-400">
                        {isOut ? (
                          <>
                            <span className="text-purple-300 font-semibold flex items-center gap-1">
                              <BotIcon className="w-3 h-3" />
                              رد البوت من لوحة التحكم بالموقع
                            </span>
                            <span>•</span>
                            <span className="text-[10px]">{formatTimeAgo(m.timestamp)}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-amber-300 font-semibold flex items-center gap-1">
                              <User className="w-3 h-3" />
                              اللاعب @{m.username} (رسالة خاصة)
                            </span>
                            <span>•</span>
                            <span className="text-[10px]">{formatTimeAgo(m.timestamp)}</span>
                          </>
                        )}
                      </div>

                      {/* Message Bubble */}
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed break-words shadow-md transition-all ${
                          isOut
                            ? 'bg-purple-900/30 border border-purple-500/40 text-purple-100 rounded-tl-none'
                            : 'bg-[#1b1b2a] border border-[#2d2d48] text-gray-200 rounded-tr-none'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <div
                          className={`mt-1.5 flex items-center gap-1.5 text-[10px] ${
                            isOut ? 'text-purple-300/70 justify-end' : 'text-gray-400'
                          }`}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          <span>
                            {new Date(m.timestamp).toLocaleTimeString('ar-EG', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          {isOut && (
                            <span className="flex items-center gap-0.5 text-purple-300 font-medium">
                              <CheckCheck className="w-3 h-3 text-purple-400" />
                              تم الإرسال بالخاص
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Reply Suggestions Bar */}
              <div className="px-4 py-2.5 bg-[#141422] border-t border-[#222235] flex items-center gap-2 overflow-x-auto scrollbar-none">
                <span className="text-[11px] text-gray-400 shrink-0 flex items-center gap-1 font-bold">
                  <Sparkles className="w-3 h-3 text-purple-400" />
                  ردود سريعة:
                </span>
                {quickReplies.map((qr, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setReplyText(qr);
                      textareaRef.current?.focus({ preventScroll: true });
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-[#1c1c2e] hover:bg-purple-600/20 text-gray-300 hover:text-purple-200 border border-[#2d2d44] hover:border-purple-500/30 whitespace-nowrap transition-colors"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              {/* Reply Composer Area */}
              <div className="p-3 sm:p-4 bg-[#181828] border-t border-[#27273a] space-y-2">
                {currentBot.status !== 'running' && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-200 gap-2">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      البوت <strong>@{currentBot.username}</strong> متوقف حالياً. لإرسال الرسائل في اللعبة، شغّل البوت:
                    </span>
                    {onStartBot && (
                      <button
                        onClick={() => onStartBot(currentBot)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] transition-colors shrink-0"
                      >
                        تشغيل البوت الآن ▶
                      </button>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] text-gray-400 px-1">
                  <div className="flex items-center gap-2">
                    <span>إرسال عبر:</span>
                    <button
                      onClick={() => setSendChannel('inbox')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                        sendChannel === 'inbox'
                          ? 'bg-purple-600/30 text-purple-300 border-purple-500 shadow-sm'
                          : 'bg-[#12121e] text-gray-400 border-[#27273a]'
                      }`}
                    >
                      <Mail className="w-3 h-3 text-purple-400" />
                      <span>محادثة خاص (Inbox DMs ✉️)</span>
                    </button>
                    <button
                      onClick={() => setSendChannel('room')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                        sendChannel === 'room'
                          ? 'bg-purple-600/30 text-purple-300 border-purple-500 shadow-sm'
                          : 'bg-[#12121e] text-gray-400 border-[#27273a]'
                      }`}
                    >
                      <MessageCircle className="w-3 h-3 text-purple-400" />
                      <span>شات الغرفة (@منشن علني 📢)</span>
                    </button>
                  </div>
                  <span className="text-gray-500">اضغط Enter للإرسال المباشر</span>
                </div>

                <div className="flex items-end gap-2.5">
                  <textarea
                    ref={textareaRef}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      sendChannel === 'room'
                        ? `اكتب الرد هنا... سيرسله البوت كإشارة للاعب @${activeConversation.username} في شات الغرفة`
                        : `اكتب الرد هنا... سيرسله البوت كرسالة خاصة إلى بريد @${activeConversation.username}`
                    }
                    rows={2}
                    className="flex-1 bg-[#0f0f18] border border-[#2a2a42] rounded-xl p-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none transition-colors"
                  />

                  <button
                    onClick={handleSendReply}
                    disabled={isSending || !replyText.trim() || currentBot.status !== 'running'}
                    className="h-full min-h-[60px] px-5 bg-purple-600 hover:bg-purple-500 disabled:bg-[#252538] disabled:text-gray-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-purple-600/25 flex flex-col items-center justify-center gap-1 shrink-0"
                    title={currentBot.status !== 'running' ? 'البوت متوقف - قم بتشغيل البوت للإرسال' : 'إرسال الرد'}
                  >
                    {isSending ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>إرسال الرد</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-400 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[#1c1c2e] border border-[#2e2e48] flex items-center justify-center text-purple-400 shadow-inner">
                <MessageSquareLock className="w-8 h-8" />
              </div>
              <div className="max-w-sm">
                <h3 className="text-base font-bold text-white">اختر مرسلاً من القائمة</h3>
                <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                  حدد أي لاعب من القائمة على اليمين لقراءة محادثته وكتابة رد خاص يرسله البوت إليه مباشرة داخل لعبة Highrise.
                </p>
              </div>

              {/* Quick Action to start with in-room player */}
              {roomPlayers.length > 0 && (
                <div className="w-full max-w-md pt-4 border-t border-[#222235]">
                  <span className="text-xs font-bold text-gray-300 block mb-2">
                    أو ابدأ محادثة خاصة مع أحد المتواجدين في الغرفة الآن:
                  </span>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {roomPlayers.slice(0, 5).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setNewChatTargetPlayer(p);
                          setIsNewChatModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#181828] hover:bg-purple-600/20 border border-[#2c2c44] hover:border-purple-500/40 text-xs text-purple-300 font-semibold transition-colors flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>@{p.username}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: New Chat with Player */}
      {isNewChatModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141422] border border-[#2d2d46] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#252538] pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <MessageSquareLock className="w-4 h-4 text-purple-400" />
                <span>إرسال رسالة جديدة للاعب</span>
              </h3>
              <button
                onClick={() => {
                  setIsNewChatModalOpen(false);
                  setNewChatTargetPlayer(null);
                }}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Target player selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-300">
                اسم المستخدم أو معرّف اللاعب المستهدف:
              </label>
              {newChatTargetPlayer ? (
                <div className="flex items-center justify-between p-2.5 bg-[#1b1b2d] border border-purple-500/40 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="font-bold text-white">@{newChatTargetPlayer.username}</span>
                    <span className="text-[10px] text-gray-400">({newChatTargetPlayer.id})</span>
                  </div>
                  <button
                    onClick={() => setNewChatTargetPlayer(null)}
                    className="text-xs text-rose-400 hover:text-rose-300"
                  >
                    تغيير
                  </button>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={newChatInput}
                    onChange={(e) => setNewChatInput(e.target.value)}
                    placeholder="مثال: XZRZo_oBANX"
                    className="w-full bg-[#0d0d15] border border-[#292940] rounded-xl p-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />

                  {/* Room players quick pick */}
                  {roomPlayers.length > 0 && (
                    <div className="mt-2">
                      <span className="text-[11px] text-gray-400 block mb-1">
                        أو اختر من المتواجدين في الغرفة الآن:
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {roomPlayers.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setNewChatTargetPlayer(p)}
                            className="px-2.5 py-1 rounded-lg bg-[#1b1b2d] hover:bg-purple-600/25 border border-[#2a2a40] text-[11px] text-purple-300 transition-colors flex items-center gap-1"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>@{p.username}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Message input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-300">نص الرسالة:</label>
                <div className="flex items-center gap-1 text-[10px]">
                  <span>القناة:</span>
                  <button
                    type="button"
                    onClick={() => setSendChannel('inbox')}
                    className={`px-2 py-0.5 rounded font-bold border transition-colors ${
                      sendChannel === 'inbox'
                        ? 'bg-purple-600/30 text-purple-300 border-purple-500'
                        : 'bg-[#10101a] text-gray-400 border-[#2a2a3e]'
                    }`}
                  >
                    الخاص (Inbox ✉️)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendChannel('room')}
                    className={`px-2 py-0.5 rounded font-bold border transition-colors ${
                      sendChannel === 'room'
                        ? 'bg-purple-600/30 text-purple-300 border-purple-500'
                        : 'bg-[#10101a] text-gray-400 border-[#2a2a3e]'
                    }`}
                  >
                    الغرفة (@منشن 📢)
                  </button>
                </div>
              </div>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="اكتب ما تريد أن يرسله البوت للاعب..."
                rows={3}
                className="w-full bg-[#0d0d15] border border-[#292940] rounded-xl p-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#252538]">
              <button
                onClick={() => {
                  setIsNewChatModalOpen(false);
                  setNewChatTargetPlayer(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#1c1c2e] hover:bg-[#25253e] text-gray-300 text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                onClick={async () => {
                  const targetUser = newChatTargetPlayer ? newChatTargetPlayer.username : newChatInput.trim().replace(/^@/, '');
                  const targetUserId = newChatTargetPlayer ? newChatTargetPlayer.id : null;
                  if (!targetUser) return;
                  if (!replyText.trim()) return;

                  setIsSending(true);
                  try {
                    const res = await fetch(`/api/bots/${currentBot.id}/dms/send`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        userId: targetUserId,
                        username: targetUser,
                        message: replyText.trim(),
                        type: sendChannel
                      })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                      throw new Error(data.error || 'فشل إرسال الرسالة');
                    }
                    setReplyText('');
                    setIsNewChatModalOpen(false);
                    setNewChatTargetPlayer(null);
                    setNewChatInput('');
                    setSendSuccessToast(
                      sendChannel === 'room'
                        ? `تم إرسال الرسالة في شات الغرفة مع إشارة للاعب @${targetUser} بنجاح! 📢`
                        : `تم إرسال الرسالة إلى بريد وخاص اللاعب @${targetUser} بنجاح! ✉️`
                    );
                    setTimeout(() => setSendSuccessToast(null), 4000);
                    fetchConversations(currentBot.id);
                    if (targetUserId) setSelectedUserId(targetUserId);
                  } catch (err: any) {
                    setSendErrorToast(err?.message || 'فشل الإرسال');
                    setTimeout(() => setSendErrorToast(null), 4000);
                  } finally {
                    setIsSending(false);
                  }
                }}
                disabled={isSending || (!newChatTargetPlayer && !newChatInput.trim()) || !replyText.trim()}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-purple-600/25"
              >
                {isSending ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>إرسال الرسالة الآن 🚀</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
