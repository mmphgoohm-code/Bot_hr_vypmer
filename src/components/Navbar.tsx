import React from 'react';
import { Bot, Plus, Play, Square, RefreshCw, Zap, Users, Terminal, Sparkles, Activity, Server } from 'lucide-react';
import { Bot as BotType } from '../types';

interface NavbarProps {
  bots: BotType[];
  selectedBot: BotType | null;
  onSelectBot: (bot: BotType) => void;
  onOpenAddModal: () => void;
  onOpenHostingModal: () => void;
  onStartBot: (id: string) => void;
  onStopBot: (id: string) => void;
  onRestartBot: (id: string) => void;
  onlinePlayersCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  bots,
  selectedBot,
  onSelectBot,
  onOpenAddModal,
  onOpenHostingModal,
  onStartBot,
  onStopBot,
  onRestartBot,
  onlinePlayersCount
}) => {
  const activeBotsCount = bots.filter(b => b.status === 'running').length;

  return (
    <header className="sticky top-0 z-40 bg-[#0f0f17]/90 backdrop-blur-md border-b border-[#222235] px-4 py-3 shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20 text-white font-bold text-lg">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white tracking-wide">هايـرايـز بوت</h1>
                <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> v2.5
                </span>
              </div>
              <p className="text-xs text-gray-400">نظام إدارة وبناء البوتات المتقدم في الوقت الفعلي</p>
            </div>
          </div>

          <button
            onClick={onOpenAddModal}
            className="md:hidden bg-purple-600 hover:bg-purple-700 text-white p-2 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-purple-600/30"
          >
            <Plus className="w-4 h-4" /> إضافة
          </button>
        </div>

        {/* Global Live Stats & Active Bot Selector */}
        <div className="flex items-center flex-wrap gap-3 w-full md:w-auto justify-center md:justify-end">
          {/* Active Counters */}
          <div className="flex items-center gap-2 bg-[#181824] border border-[#262638] px-3 py-1.5 rounded-xl text-xs text-gray-300">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              {activeBotsCount} / {bots.length} بوت شغال
            </span>
            <span className="text-gray-600">|</span>
            <span className="flex items-center gap-1 text-indigo-400">
              <Users className="w-3.5 h-3.5" /> {onlinePlayersCount} لاعب بالغرفة
            </span>
          </div>

          {/* Bot Selector Dropdown */}
          {bots.length > 0 && (
            <div className="flex items-center gap-2 bg-[#181824] border border-[#262638] px-2.5 py-1 rounded-xl">
              <span className="text-xs text-gray-400 hidden sm:inline">البوت المحدد:</span>
              <select
                value={selectedBot?.id || ''}
                onChange={(e) => {
                  const b = bots.find(x => x.id === e.target.value);
                  if (b) onSelectBot(b);
                }}
                className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer py-1"
              >
                {bots.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#181824] text-white">
                    {b.name} ({b.status === 'running' ? '🟢 متصل' : b.status === 'reconnecting' ? '🟡 جاري الاتصال' : '🔴 متوقف'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Selected Bot Quick Controls */}
          {selectedBot && (
            <div className="flex items-center gap-1 bg-[#181824] p-1 rounded-xl border border-[#262638]">
              {selectedBot.status !== 'stopped' ? (
                <button
                  onClick={() => onStopBot(selectedBot.id)}
                  title="إيقاف البوت وخروجه من الغرفة فوراً"
                  className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-all text-xs flex items-center gap-1 font-semibold border border-rose-500/30"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">إيقاف</span>
                </button>
              ) : (
                <button
                  onClick={() => onStartBot(selectedBot.id)}
                  title="تشغيل البوت ودخوله للغرفة"
                  className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-all text-xs flex items-center gap-1 font-semibold border border-emerald-500/30"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">تشغيل</span>
                </button>
              )}

              <button
                onClick={() => onRestartBot(selectedBot.id)}
                title="إعادة تشغيل البوت"
                className="p-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-lg transition-all text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 24/7 External Server Keepalive Guide Button */}
          <button
            onClick={onOpenHostingModal}
            className="bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 px-3 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Server className="w-3.5 h-3.5 text-indigo-400" />
            <span>ربط سيرفر 24/7</span>
          </button>

          {/* Add Bot Action Button */}
          <button
            onClick={onOpenAddModal}
            className="hidden md:flex bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-3.5 py-2 rounded-xl font-medium text-xs items-center gap-1.5 transition-all shadow-md shadow-purple-600/20 hover:shadow-purple-600/40"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة بوت جديد</span>
          </button>
        </div>
      </div>
    </header>
  );
};
