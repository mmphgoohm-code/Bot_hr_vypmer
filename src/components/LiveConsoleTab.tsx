import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Send, Users, Shield, UserX, Zap, Filter, RefreshCw, MessageSquare, Play, ArrowRight, Sparkles } from 'lucide-react';
import { BotLog, RoomPlayer } from '../types';

interface LiveConsoleTabProps {
  logs: BotLog[];
  players: RoomPlayer[];
  onSendMessage: (message: string) => void;
  onKickUser: (username: string) => void;
  onTeleportUser: (username: string) => void;
  onJailUser?: (username: string) => void;
  onUnjailUser?: (username: string) => void;
  onSendHeart?: (username: string) => void;
  botName: string;
  onBackToOverview?: () => void;
  onTestConnection?: () => void;
}

export const LiveConsoleTab: React.FC<LiveConsoleTabProps> = ({
  logs,
  players,
  onSendMessage,
  onKickUser,
  onTeleportUser,
  onJailUser,
  onUnjailUser,
  onSendHeart,
  botName,
  onBackToOverview,
  onTestConnection
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [chatInput, setChatInput] = useState<string>('');
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = filterType === 'all' ? logs : logs.filter(l => l.type === filterType);

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#181824] border border-[#27273b] p-4 rounded-2xl gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <span>السجل المباشر وغرفة العمليات ({botName})</span>
          </h2>
          <p className="text-xs text-gray-400">مراقبة حية للعمليات والغرفة وأوامر الشات المباشرة</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onTestConnection && (
            <button
              onClick={onTestConnection}
              className="bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 text-xs px-3 py-2 rounded-xl border border-purple-500/30 transition-all flex items-center gap-1.5"
              title="اختبار اتصال الرمز باللعبة"
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>فحص الاتصال ⚡</span>
            </button>
          )}

          {onBackToOverview && (
            <button
              onClick={onBackToOverview}
              className="bg-[#222234] hover:bg-[#2c2c44] text-gray-200 text-xs px-3.5 py-2 rounded-xl border border-[#34344e] transition-all flex items-center gap-1.5"
              title="الرجوع إلى لوحة البوتات"
            >
              <ArrowRight className="w-4 h-4 text-purple-400" />
              <span>رجوع للوحة البوتات</span>
            </button>
          )}

          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-300 ml-2">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="rounded border-gray-700 bg-gray-900 text-purple-600 w-3.5 h-3.5"
            />
            <span className="hidden sm:inline">التمرير التلقائي</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Logs Console & Chat Transmitter */}
        <div className="lg:col-span-2 space-y-4">
          {/* Logs Terminal Box */}
          <div className="bg-[#0e0e17] border border-[#26263a] rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[460px]">
            {/* Terminal Controls Bar */}
            <div className="bg-[#181824] border-b border-[#242436] px-4 py-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="font-mono text-gray-400 mr-2">live_stream_console.log</span>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 bg-[#11111a] p-1 rounded-lg border border-[#222234]">
                {['all', 'info', 'chat', 'join', 'leave', 'error'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`px-2 py-0.5 rounded text-[11px] capitalize transition-all ${
                      filterType === t
                        ? 'bg-purple-600 text-white font-semibold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {t === 'all' ? 'الكل' : t}
                  </button>
                ))}
              </div>
            </div>

            {/* Terminal Body */}
            <div ref={logContainerRef} className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-2 select-text">
              {filteredLogs.length === 0 ? (
                <div className="text-center text-gray-600 py-16">بانتظار وصول البيانات من البوت...</div>
              ) : (
                filteredLogs.map((log) => {
                  const dateStr = new Date(log.timestamp).toLocaleTimeString();
                  let badgeColor = 'bg-gray-800 text-gray-300';
                  if (log.type === 'info') badgeColor = 'bg-indigo-950 text-indigo-300 border-indigo-800';
                  if (log.type === 'chat') badgeColor = 'bg-purple-950 text-purple-300 border-purple-800';
                  if (log.type === 'join') badgeColor = 'bg-emerald-950 text-emerald-300 border-emerald-800';
                  if (log.type === 'leave') badgeColor = 'bg-amber-950 text-amber-300 border-amber-800';
                  if (log.type === 'error') badgeColor = 'bg-rose-950 text-rose-300 border-rose-800';

                  return (
                    <div key={log.id} className="flex items-start gap-2.5 leading-relaxed hover:bg-[#141422] p-1 rounded transition-all">
                      <span className="text-gray-600 shrink-0 text-[10px]">{dateStr}</span>
                      <span className={`px-1.5 py-0.2 rounded border text-[10px] uppercase font-bold shrink-0 ${badgeColor}`}>
                        {log.type}
                      </span>
                      {log.sender && (
                        <span className="text-purple-400 font-semibold shrink-0">[{log.sender}]:</span>
                      )}
                      <span style={log.color ? { color: log.color } : {}} className="text-gray-200 break-words">
                        {log.message}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Live Chat Transmitter Input */}
          <form onSubmit={handleSubmitChat} className="bg-[#181824] border border-[#26263a] p-3 rounded-2xl flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-purple-400 ml-1" />
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="ارسل شات مباشر أو أمر (/help, /dance 4, /teleport @user)..."
              className="flex-1 bg-[#11111a] border border-[#26263a] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
            />
            <button
              type="submit"
              className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-purple-600/30 flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> إرسال
            </button>
          </form>
        </div>

        {/* Right 1 Col: Online Room Players Monitor */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-xs text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              <span>أعضاء الغرفة المتواجدين حالياً</span>
            </h3>
            <div className="flex items-center gap-1.5">
              {onSendHeart && players.length > 0 && (
                <button
                  onClick={() => onSendHeart('all')}
                  title="إرسال قلوب بنفسجية لجميع المتواجدين في الغرفة"
                  className="bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 text-[10px] px-2 py-0.5 rounded-full border border-purple-500/30 transition-all flex items-center gap-1 font-bold"
                >
                  <span>💜 قلوب للكل</span>
                </button>
              )}
              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs px-2 py-0.5 rounded-full font-bold">
                {players.length} متواجد
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
            {players.length === 0 ? (
              <div className="text-center text-gray-500 py-8 text-xs">لا يوجد لاعبين في الغرفة حالياً.</div>
            ) : (
              players.map((p) => {
                let roleBadge = { text: 'عادي', color: 'bg-gray-800 text-gray-300 border-gray-700' };
                if (p.roleLevel === 4) roleBadge = { text: 'المالك 👑', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
                if (p.roleLevel === 3) roleBadge = { text: 'أدمن 🛡️', color: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
                if (p.roleLevel === 2) roleBadge = { text: 'VIP ✨', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' };

                return (
                  <div key={p.id} className="bg-[#11111a] border border-[#232336] p-3 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        <span className="font-bold text-xs text-white">@{p.username}</span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${roleBadge.color}`}>
                        {roleBadge.text}
                      </span>
                    </div>

                    {/* Quick Player Actions */}
                    <div className="grid grid-cols-5 gap-1 pt-1 border-t border-[#1e1e2d]">
                      <button
                        onClick={() => onSendHeart && onSendHeart(p.username)}
                        title="إرسال قلب بنفسجي (أمر: قلب @اسم أو h @اسم)"
                        className="bg-purple-600/20 hover:bg-purple-600/35 text-purple-300 text-[10px] py-1 rounded-lg border border-purple-500/30 transition-all flex items-center justify-center gap-0.5 font-bold"
                      >
                        💜 قلب
                      </button>
                      <button
                        onClick={() => onTeleportUser(p.username)}
                        title="نقل اللاعب"
                        className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-[10px] py-1 rounded-lg border border-indigo-500/20 transition-all flex items-center justify-center gap-0.5"
                      >
                        <Zap className="w-2.5 h-2.5" /> نقل
                      </button>
                      <button
                        onClick={() => onJailUser && onJailUser(p.username)}
                        title="سجن في السماء ومنع الحركة"
                        className="bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[10px] py-1 rounded-lg border border-rose-500/30 transition-all flex items-center justify-center gap-0.5"
                      >
                        ⛓️ سجن
                      </button>
                      <button
                        onClick={() => onUnjailUser && onUnjailUser(p.username)}
                        title="تحرير وإعادة للموقع السابق"
                        className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[10px] py-1 rounded-lg border border-emerald-500/30 transition-all flex items-center justify-center gap-0.5"
                      >
                        🕊️ تحرير
                      </button>
                      <button
                        onClick={() => onKickUser(p.username)}
                        title="طرد فوري من الغرفة"
                        className="bg-gray-800 hover:bg-rose-600/30 text-gray-400 hover:text-rose-300 text-[10px] py-1 rounded-lg border border-gray-700 hover:border-rose-500/30 transition-all flex items-center justify-center gap-0.5"
                      >
                        <UserX className="w-2.5 h-2.5" /> طرد
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
