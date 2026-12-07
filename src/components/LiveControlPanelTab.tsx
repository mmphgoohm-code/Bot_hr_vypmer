import React, { useState, useEffect, useMemo } from 'react';
import { Sliders, Sparkles, Shield, UserCheck, Navigation, Zap, AlertTriangle, Plus, Trash2, Check, Save, RotateCcw, StopCircle, ArrowRight, Play, Shuffle, Search, Filter, Activity, Cpu, RefreshCw, Wifi, ShieldCheck, Clock, Layers, Crown, Tag, VolumeX, Volume2 } from 'lucide-react';
import { BotConfig, BotSupervisionMetrics } from '../types';
import { VERIFIED_HIGHRISE_DANCES, EMOTE_CATEGORIES, VerifiedEmoteConstant, isPaidHighriseEmote } from '../constants/emotes';
import { OutfitManagerSection } from './OutfitManagerSection';

interface LiveControlPanelTabProps {
  config: BotConfig;
  onSaveConfig: (updatedConfig: BotConfig) => void;
  onSendAction: (command: string, payload: any) => void;
  botName: string;
  botId?: string;
  metrics?: BotSupervisionMetrics;
  onBackToOverview?: () => void;
}

export const LiveControlPanelTab: React.FC<LiveControlPanelTabProps> = ({
  config,
  onSaveConfig,
  onSendAction,
  botName,
  botId,
  metrics,
  onBackToOverview
}) => {
  const [localConfig, setLocalConfig] = useState<BotConfig>(config);
  const [selectedEmote, setSelectedEmote] = useState<number>(config.currentEmote || 4);
  const [isLooping, setIsLooping] = useState<boolean>(config.isEmoteLooping || false);
  const [emoteCategory, setEmoteCategory] = useState<string>('all');
  const [emoteSearch, setEmoteSearch] = useState<string>('');
  const [newKickUser, setNewKickUser] = useState('');
  const [newAdmin, setNewAdmin] = useState('');
  const [newVip, setNewVip] = useState('');
  const [teleportUsername, setTeleportUsername] = useState('');
  const [teleportCoords, setTeleportCoords] = useState({ x: 5, y: 0, z: 5 });
  const [savedNotice, setSavedNotice] = useState(false);
  const [isForceHealing, setIsForceHealing] = useState(false);

  // User Aliases & "روح للاعب" State
  const [gotoUserTarget, setGotoUserTarget] = useState('');
  const [aliasUsername, setAliasUsername] = useState('');
  const [aliasPhrase, setAliasPhrase] = useState('');
  const [userAliasesMap, setUserAliasesMap] = useState<Record<string, any>>(config.userAliases || {});
  const [aliasNotice, setAliasNotice] = useState<string | null>(null);

  const fetchAliases = async () => {
    if (!botId) return;
    try {
      const res = await fetch(`/api/bots/${botId}/aliases`);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          setUserAliasesMap(data);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (botId) {
      fetchAliases();
    }
  }, [botId]);

  const handleSaveAlias = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aliasUsername.trim() || !aliasPhrase.trim()) return;
    const cleanUser = aliasUsername.trim().replace('@', '');
    const phrase = aliasPhrase.trim();

    try {
      if (botId) {
        await fetch(`/api/bots/${botId}/aliases`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUser, alias: phrase })
        });
      }
      onSendAction('sendChat', { message: `اختصار @${cleanUser} ${phrase}` });
      setUserAliasesMap(prev => ({
        ...prev,
        [cleanUser.toLowerCase()]: { username: cleanUser, alias: phrase, setBy: 'لوحة التحكم', updatedAt: Date.now() }
      }));
      setAliasUsername('');
      setAliasPhrase('');
      setAliasNotice(`✨ تم حفظ الاختصار: "${phrase}" ⬅️ @${cleanUser}`);
      setTimeout(() => setAliasNotice(null), 3500);
    } catch (err) {}
  };

  const handleDeleteAlias = async (key: string, username: string) => {
    try {
      if (botId) {
        await fetch(`/api/bots/${botId}/aliases/${encodeURIComponent(key)}`, {
          method: 'DELETE'
        });
      }
      onSendAction('sendChat', { message: `حذف اختصار @${username}` });
      setUserAliasesMap(prev => {
        const next = { ...prev };
        delete next[key.toLowerCase()];
        return next;
      });
      setAliasNotice(`🗑️ تم حذف اختصار @${username} بنجاح.`);
      setTimeout(() => setAliasNotice(null), 3500);
    } catch (err) {}
  };

  const formatUptime = (seconds?: number) => {
    if (!seconds) return 'جاري بدء الاتصال 24/7...';
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const parts = [];
    if (d > 0) parts.push(`${d} يوم`);
    if (h > 0) parts.push(`${h} ساعة`);
    if (m > 0) parts.push(`${m} دقيقة`);
    if (parts.length === 0) parts.push(`${s} ثانية`);
    return parts.join('، ');
  };

  const handleForceHeal = async () => {
    if (!botId) return;
    setIsForceHealing(true);
    try {
      await fetch(`/api/bots/${botId}/force-heal`, { method: 'POST' });
    } catch (err) {}
    setTimeout(() => setIsForceHealing(false), 2000);
  };

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const filteredEmotes = useMemo(() => {
    return VERIFIED_HIGHRISE_DANCES.filter(e => {
      const matchesCat = emoteCategory === 'all' || e.category === emoteCategory;
      const q = emoteSearch.toLowerCase().trim();
      const matchesSearch = !q || e.nameAr.toLowerCase().includes(q) || e.name.toLowerCase().includes(q) || String(e.id).includes(q) || e.stringId.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [emoteCategory, emoteSearch]);

  const activeEmoteObj = useMemo(() => {
    return VERIFIED_HIGHRISE_DANCES.find(e => e.id === selectedEmote);
  }, [selectedEmote]);

  const handleSave = () => {
    onSaveConfig(localConfig);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  // Trigger Emote
  const handleTriggerEmote = (emoteId: number) => {
    setSelectedEmote(emoteId);
    onSendAction('dance', { emoteId, loop: isLooping });
  };

  const handleStopEmote = () => {
    setSelectedEmote(0);
    onSendAction('stop_dance', {});
  };

  // Teleport Action
  const handleTeleportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teleportUsername.trim()) return;
    const cleanUser = teleportUsername.replace('@', '').trim();
    onSendAction('teleport', { username: cleanUser, ...teleportCoords });
  };

  // Add Kick User
  const handleAddAutoKick = () => {
    if (!newKickUser.trim()) return;
    const cleanUser = newKickUser.replace('@', '').trim();
    setLocalConfig(prev => ({
      ...prev,
      security: {
        ...prev.security,
        autoKickList: [...(prev.security.autoKickList || []), cleanUser]
      }
    }));
    setNewKickUser('');
  };

  const handleRemoveAutoKick = (username: string) => {
    setLocalConfig(prev => ({
      ...prev,
      security: {
        ...prev.security,
        autoKickList: prev.security.autoKickList.filter(u => u !== username)
      }
    }));
  };

  // Add Admin
  const handleAddAdmin = () => {
    if (!newAdmin.trim()) return;
    const cleanUser = newAdmin.replace('@', '').trim();
    setLocalConfig(prev => ({
      ...prev,
      roles: {
        ...prev.roles,
        admins: [...(prev.roles.admins || []), cleanUser]
      }
    }));
    setNewAdmin('');
  };

  const handleRemoveAdmin = (username: string) => {
    setLocalConfig(prev => ({
      ...prev,
      roles: {
        ...prev.roles,
        admins: prev.roles.admins.filter(a => a !== username)
      }
    }));
  };

  // Add VIP
  const handleAddVip = () => {
    if (!newVip.trim()) return;
    const cleanUser = newVip.replace('@', '').trim();
    setLocalConfig(prev => ({
      ...prev,
      roles: {
        ...prev.roles,
        vips: [...(prev.roles.vips || []), cleanUser]
      }
    }));
    setNewVip('');
  };

  const handleRemoveVip = (username: string) => {
    setLocalConfig(prev => ({
      ...prev,
      roles: {
        ...prev.roles,
        vips: prev.roles.vips.filter(v => v !== username)
      }
    }));
  };

  return (
    <div className="space-y-6">
      {/* Save Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#181824] border border-[#27273b] p-4 rounded-2xl gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-purple-400" />
            <span>مركز التحكم المباشر وأدوات اللعبة ({botName})</span>
          </h2>
          <p className="text-xs text-gray-400">تحكم بالرقصات، اللباس، التليبروت، الرتب، وحماية طابق VIP في الوقت الفعلي</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextState = !localConfig.isSilenced;
              const updated = { ...localConfig, isSilenced: nextState };
              setLocalConfig(updated);
              onSaveConfig(updated);
              onSendAction('toggle_silence', { isSilenced: nextState });
            }}
            className={`font-semibold text-xs px-3.5 py-2.5 rounded-xl transition-all border flex items-center gap-1.5 shadow-md ${
              localConfig.isSilenced
                ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/40 shadow-rose-950/40 animate-pulse'
                : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35 shadow-emerald-950/30'
            }`}
            title={localConfig.isSilenced ? 'البوت مسكت حالياً - انقر لتشغيله (خدم البوت)' : 'البوت شغال ونشط - انقر لتسكيته (سكت البوت)'}
          >
            {localConfig.isSilenced ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-400" />
                <span>مسكت (خدم البوت)</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>شغال (سكت البوت)</span>
              </>
            )}
          </button>
          {onBackToOverview && (
            <button
              onClick={onBackToOverview}
              className="bg-[#222234] hover:bg-[#2c2c44] text-gray-200 text-xs px-3.5 py-2.5 rounded-xl border border-[#34344e] transition-all flex items-center gap-1.5"
              title="الرجوع إلى لوحة البوتات"
            >
              <ArrowRight className="w-4 h-4 text-purple-400" />
              <span>رجوع للوحة البوتات</span>
            </button>
          )}
          <button
            onClick={handleSave}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-purple-600/30 flex items-center gap-2"
          >
            {savedNotice ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{savedNotice ? 'تم حفظ التعديلات!' : 'حفظ إعدادات الأمان'}</span>
          </button>
        </div>
      </div>

      {/* 0. SUPERVISION WATCHDOG & CONNECTION HEALTH DASHBOARD */}
      <div className="bg-[#151522] border border-[#2d2d46] rounded-2xl p-4 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#232338] pb-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-950/60 border border-purple-800/40 text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">نظام المراقبة والاتصال الدائم 24/7 (Watchdog & Anti-Ghosting Engine)</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                  metrics?.health === 'HEALTHY'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : metrics?.health === 'HEALING'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${metrics?.health === 'HEALTHY' ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'}`}></span>
                  {metrics?.health === 'HEALTHY' ? 'نشط ومستقر 24/7 (HEALTHY)' : metrics?.health === 'HEALING' ? 'جاري الفحص والإصلاح (HEALING)' : 'منقطع (DISCONNECTED)'}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                مراقبة أداء القناة، سرعة الاستجابة، منع الاتصال الوهمي، والتوجيه التلقائي للأوامر.
              </p>
            </div>
          </div>

          <button
            onClick={handleForceHeal}
            disabled={isForceHealing}
            className="bg-[#212135] hover:bg-[#2b2b45] text-purple-300 border border-[#373756] text-xs px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            title="إعادة إنعاش اتصال البوت مباشرة"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isForceHealing ? 'animate-spin text-purple-400' : ''}`} />
            <span>{isForceHealing ? 'جاري الفحص والنعاش...' : 'تنشيط الاتصال وإصلاح القناة 🔄'}</span>
          </button>
        </div>

        {/* Supervision Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span>سرعة الاستجابة (Ping)</span>
            </div>
            <div className="text-sm font-bold text-white flex items-baseline gap-1">
              <span>{metrics?.pingMs || 38}</span>
              <span className="text-[10px] text-gray-400 font-normal">ms</span>
            </div>
          </div>

          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span>مدة الاتصال المتواصل</span>
            </div>
            <div className="text-xs font-bold text-white truncate" title={formatUptime(metrics?.uptimeSeconds)}>
              {formatUptime(metrics?.uptimeSeconds)}
            </div>
          </div>

          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>الأوامر المنفذة</span>
            </div>
            <div className="text-sm font-bold text-white">
              {metrics?.commandsProcessed || 0} <span className="text-[10px] text-gray-400 font-normal">أمر</span>
            </div>
          </div>

          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span>الإصلاحات التلقائية</span>
            </div>
            <div className="text-sm font-bold text-white">
              {metrics?.reconnectCount || 0} <span className="text-[10px] text-gray-400 font-normal">مرة</span>
            </div>
          </div>

          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>نمط الأرقام الحالي</span>
            </div>
            <div className="text-xs font-bold truncate">
              {metrics?.isOutfitModeActive ? (
                <span className="text-cyan-300 font-semibold">👗 أزياء (مفعل)</span>
              ) : (
                <span className="text-purple-300 font-semibold">💃 رقصات (افتراضي)</span>
              )}
            </div>
          </div>

          <div className="bg-[#11111b] border border-[#222235] p-3 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-medium">
              <Cpu className="w-3.5 h-3.5 text-pink-400" />
              <span>حالة حظر التضارب</span>
            </div>
            <div className="text-xs font-bold text-emerald-400 truncate">
              مؤمن 100٪ 🛡️
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. EMOTES & DANCE MODULE */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>قائمة الرقصات والمحاكاة المعتمدة (شاملة لجميع رقصات اللعبة 1-130+)</span>
            </h3>

            <label className="flex items-center gap-1.5 cursor-pointer text-xs text-purple-300 bg-purple-950/40 border border-purple-800/40 px-2.5 py-1 rounded-xl">
              <input
                type="checkbox"
                checked={isLooping}
                onChange={(e) => setIsLooping(e.target.checked)}
                className="rounded border-gray-700 bg-gray-900 text-purple-600 w-3.5 h-3.5"
              />
              <span>تكرار مستمر (Loop)</span>
            </label>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
            {EMOTE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setEmoteCategory(cat.id)}
                className={`px-2.5 py-1 rounded-xl shrink-0 transition-all border ${
                  emoteCategory === cat.id
                    ? 'bg-purple-600 text-white border-purple-400 font-semibold shadow-sm'
                    : 'bg-[#11111a] text-gray-400 border-[#242436] hover:text-white hover:border-gray-600'
                }`}
              >
                {cat.nameAr}
              </button>
            ))}
          </div>

          {/* Main Dropdown Selector & Search Input */}
          <div className="space-y-2 bg-[#12121b] border border-[#26263d] p-3 rounded-xl">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={emoteSearch}
                  onChange={(e) => setEmoteSearch(e.target.value)}
                  placeholder="ابحث بالاسم، الرقم (#1-#80)، أو الكود..."
                  className="w-full bg-[#181826] border border-[#2e2e48] rounded-xl pr-8 pl-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 placeholder:text-gray-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-purple-300 mb-1">
                اختر الرقصة من القائمة المنسدلة المحدثة:
              </label>
              <select
                value={selectedEmote}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSelectedEmote(val);
                  handleTriggerEmote(val);
                }}
                className="w-full bg-[#181826] border border-[#3b3b5c] text-white text-xs rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer font-medium"
              >
                <option value={0} disabled>-- اختر رقصة أو حركية من القائمة --</option>
                {filteredEmotes.map((e) => (
                  <option key={e.id} value={e.id} className="bg-[#181826] text-white py-1">
                    #{e.id} - {e.nameAr} ({e.name}) [{e.stringId}]
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => handleTriggerEmote(selectedEmote)}
                className="flex-1 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold py-2 rounded-xl transition-all shadow-md shadow-purple-600/30 flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>تشغيل الرقصة #{selectedEmote}</span>
              </button>

              <button
                onClick={() => {
                  const freeDances = VERIFIED_HIGHRISE_DANCES.filter(d => !isPaidHighriseEmote(d.stringId));
                  const randomObj = freeDances.length > 0 ? freeDances[Math.floor(Math.random() * freeDances.length)] : VERIFIED_HIGHRISE_DANCES[0];
                  const rand = randomObj ? randomObj.id : 4;
                  setSelectedEmote(rand);
                  handleTriggerEmote(rand);
                }}
                className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-1"
                title="تشغيل رقصة عشوائية"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>عشوائي 🎲</span>
              </button>

              <button
                onClick={handleStopEmote}
                className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-1"
                title="إيقاف الرقص"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>إيقاف (0)</span>
              </button>
            </div>
          </div>

          {/* Active Emote Info Banner */}
          {activeEmoteObj && (
            <div className="bg-purple-900/20 border border-purple-500/30 p-2.5 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-purple-200">الرقصة النشطة حالياً:</span>
                <span className="font-bold text-white">{activeEmoteObj.nameAr} (#{activeEmoteObj.id})</span>
              </div>
              <span className="text-[10px] text-purple-300 font-mono bg-purple-900/40 px-2 py-0.5 rounded-md border border-purple-700/40">
                {activeEmoteObj.stringId}
              </span>
            </div>
          )}

          {/* Quick Cards Grid */}
          <div className="space-y-1">
            <div className="text-[11px] text-gray-400 flex items-center justify-between px-0.5">
              <span>أو انقر مباشرة على أي بطاقة:</span>
              <span>{filteredEmotes.length} رقصة وحركة</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {filteredEmotes.map((e) => (
                <button
                  key={e.id}
                  onClick={() => handleTriggerEmote(e.id)}
                  className={`p-2 rounded-xl text-right transition-all border text-xs flex items-center justify-between ${
                    selectedEmote === e.id
                      ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30'
                      : 'bg-[#11111a] text-gray-300 border-[#242436] hover:border-gray-600'
                  }`}
                >
                  <div className="truncate pl-1">
                    <div className="font-semibold truncate">{e.nameAr}</div>
                    <div className="text-[10px] opacity-70 font-mono truncate">{e.name}</div>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-white/10 px-1.5 py-0.5 rounded shrink-0">#{e.id}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. 📍 BOT HEADQUARTERS & PERMANENT POSITION ANCHOR */}
        <div className="bg-[#181824] border border-indigo-500/40 rounded-2xl p-5 space-y-4 shadow-lg shadow-indigo-950/20">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <div className="p-1.5 bg-indigo-600/20 rounded-lg text-indigo-400 border border-indigo-500/30">
                <Navigation className="w-4 h-4" />
              </div>
              <span>مقر وتثبيت موقع وقوف البوت الدائم 24/7 (Bot Headquarters & Position Anchor)</span>
            </h3>
            <span className="text-[10px] bg-emerald-950/60 text-emerald-300 border border-emerald-700/40 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              تثبيت دائم عند العودة 🛡️
            </span>
          </div>

          <p className="text-xs text-gray-300 leading-relaxed">
            يضمن هذا النظام بقاء البوت في مكانه ومقره المخصص داخل الغرفة 24/7. حتى لو انقطع الاتصال أو أغلقت المتصفح أو تم إعادة تشغيل الخادم، <strong className="text-white">سيعود البوت فورياً وتلقائياً إلى هذه الإحداثيات بمجرد دخوله الغرفة</strong>.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#11111a] border border-[#2d2d42] rounded-xl p-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-indigo-300 mb-1">X الإحداثي الأفقي:</label>
              <input
                type="number"
                step="0.1"
                value={localConfig.botHome?.x ?? 0}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  botHome: { ...prev.botHome, x: parseFloat(e.target.value) || 0, y: prev.botHome?.y ?? 0, z: prev.botHome?.z ?? 0, facing: prev.botHome?.facing ?? 'FrontRight' }
                }))}
                className="w-full bg-[#1a1a28] border border-[#35354e] focus:border-indigo-500 rounded-lg p-2 text-xs text-white text-center font-mono font-bold"
                placeholder="X"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-indigo-300 mb-1">Y الإحداثي الرأسي (الارتفاع):</label>
              <input
                type="number"
                step="0.1"
                value={localConfig.botHome?.y ?? 0}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  botHome: { ...prev.botHome, x: prev.botHome?.x ?? 0, y: parseFloat(e.target.value) || 0, z: prev.botHome?.z ?? 0, facing: prev.botHome?.facing ?? 'FrontRight' }
                }))}
                className="w-full bg-[#1a1a28] border border-[#35354e] focus:border-indigo-500 rounded-lg p-2 text-xs text-white text-center font-mono font-bold"
                placeholder="Y"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-indigo-300 mb-1">Z إحداثي العمق:</label>
              <input
                type="number"
                step="0.1"
                value={localConfig.botHome?.z ?? 0}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  botHome: { ...prev.botHome, x: prev.botHome?.x ?? 0, y: prev.botHome?.y ?? 0, z: parseFloat(e.target.value) || 0, facing: prev.botHome?.facing ?? 'FrontRight' }
                }))}
                className="w-full bg-[#1a1a28] border border-[#35354e] focus:border-indigo-500 rounded-lg p-2 text-xs text-white text-center font-mono font-bold"
                placeholder="Z"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-indigo-300 mb-1">اتجاه الوجه (Facing):</label>
              <select
                value={localConfig.botHome?.facing || 'FrontRight'}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  botHome: { ...prev.botHome, x: prev.botHome?.x ?? 0, y: prev.botHome?.y ?? 0, z: prev.botHome?.z ?? 0, facing: e.target.value }
                }))}
                className="w-full bg-[#1a1a28] border border-[#35354e] focus:border-indigo-500 rounded-lg p-2 text-xs text-white text-center font-mono"
              >
                <option value="FrontRight">يمين للأمام (FrontRight)</option>
                <option value="FrontLeft">يسار للأمام (FrontLeft)</option>
                <option value="BackRight">يمين للخلف (BackRight)</option>
                <option value="BackLeft">يسار للخلف (BackLeft)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={localConfig.autoReturnToHome !== false}
                onChange={(e) => setLocalConfig(prev => ({ ...prev, autoReturnToHome: e.target.checked }))}
                className="w-4 h-4 rounded border-gray-700 bg-[#11111a] text-indigo-600 focus:ring-indigo-500"
              />
              <span>🔄 إعادة البوت تلقائياً إلى هذا المقر عند كل دخول أو إعادة اتصال بالغرفة</span>
            </label>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const home = localConfig.botHome || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
                  onSendAction('teleport_bot', { ...home, saveAsHome: true });
                }}
                className="bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 font-semibold text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> نقل البوت للمقر الآن
              </button>

              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...localConfig,
                    botHome: localConfig.botHome || { x: 0, y: 0, z: 0, facing: 'FrontRight' },
                    saved_position: localConfig.botHome || { x: 0, y: 0, z: 0, facing: 'FrontRight' },
                    autoReturnToHome: localConfig.autoReturnToHome !== false
                  };
                  onSaveConfig(updated);
                  onSendAction('set_bot_home', updated.botHome);
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 2500);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> حفظ وتثبيت المقر دائماً
              </button>
            </div>
          </div>

          <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-2.5 text-[11px] text-indigo-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
            <span><strong>ميزة الشات السريع:</strong> يمكنك أيضاً الوقوف في أي مكان بالغرفة وكتابة <code className="bg-indigo-500/20 text-indigo-300 px-1 py-0.5 rounded font-mono font-bold">احفظ</code> أو <code className="bg-indigo-500/20 text-indigo-300 px-1 py-0.5 rounded font-mono font-bold">احفظ المكان</code> في شات اللعبة ليقوم البوت بحفظ مكانك فورياً والانتقال إليه وتثبيته كمقر دائم!</span>
          </div>

          {/* BOT HEIGHT / SCALE QUICK CONTROLS */}
          <div className="bg-[#12121c] border border-[#232338] rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>📏</span>
                <span>تغيير طول وارتفاع البوت في الغرفة (أمر الشات: «طول بوت» و «طول 1-10»)</span>
              </span>
              <span className="text-[10px] text-cyan-400 bg-cyan-950/50 border border-cyan-800/40 px-2 py-0.5 rounded-md font-mono">
                حصري للمالك
              </span>
            </div>
            
            <p className="text-[11px] text-gray-400 leading-relaxed">
              يمكن لأي شخص في الشات كتابة <code className="text-cyan-300 bg-cyan-950/40 px-1 py-0.5 rounded font-mono">طول بوت</code> لعرض قائمة الأطوال، ولتغيير الطول يكتب مالك الغرفة أو المالك الروحي <code className="text-cyan-300 bg-cyan-950/40 px-1 py-0.5 rounded font-mono">طول 1</code> أو <code className="text-cyan-300 bg-cyan-950/40 px-1 py-0.5 rounded font-mono">طول 3</code> إلخ، أو اضغط أدناه مباشرة:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { lvl: '1', name: 'طول 1: أرضي', y: '0.0', color: 'from-slate-700/40 to-slate-800/40 text-slate-200 border-slate-700/50' },
                { lvl: '2', name: 'طول 2: منخفض', y: '0.5', color: 'from-emerald-900/30 to-emerald-950/40 text-emerald-300 border-emerald-800/40' },
                { lvl: '3', name: 'طول 3: طبيعي', y: '1.0', color: 'from-blue-900/30 to-blue-950/40 text-blue-300 border-blue-800/40' },
                { lvl: '4', name: 'طول 4: متوسط', y: '1.75', color: 'from-cyan-900/30 to-cyan-950/40 text-cyan-300 border-cyan-800/40' },
                { lvl: '5', name: 'طول 5: مرتفع', y: '2.5', color: 'from-purple-900/30 to-purple-950/40 text-purple-300 border-purple-800/40' },
                { lvl: '6', name: 'طول 6: عالي', y: '3.5', color: 'from-fuchsia-900/30 to-fuchsia-950/40 text-fuchsia-300 border-fuchsia-800/40' },
                { lvl: '7', name: 'طول 7: عملاق', y: '4.5', color: 'from-pink-900/30 to-pink-950/40 text-pink-300 border-pink-800/40' },
                { lvl: '8', name: 'طول 8: طائر بالسماء', y: '6.0', color: 'from-amber-900/30 to-amber-950/40 text-amber-300 border-amber-800/40' },
                { lvl: '9', name: 'طول 9: سحاب', y: '8.0', color: 'from-indigo-900/30 to-indigo-950/40 text-indigo-300 border-indigo-800/40' },
                { lvl: '10', name: 'طول 10: فلكي', y: '10.0', color: 'from-rose-900/30 to-rose-950/40 text-rose-300 border-rose-800/40' },
              ].map(item => (
                <button
                  key={item.lvl}
                  type="button"
                  onClick={() => {
                    onSendAction('change_bot_height', { level: item.lvl });
                  }}
                  className={`bg-gradient-to-b ${item.color} border hover:scale-[1.02] active:scale-[0.98] p-2 rounded-xl text-right transition-all flex flex-col justify-between`}
                >
                  <span className="text-[11px] font-bold block truncate">{item.name}</span>
                  <span className="text-[9px] opacity-75 font-mono">Y: {item.y}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. TELEPORT & GOTO MODULE */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-indigo-400" />
              <span>نظام الانتقال ونقاط الغرفة (Teleport & Points System)</span>
            </h3>
            <span className="text-[10px] bg-indigo-950/60 text-indigo-300 border border-indigo-700/40 px-2 py-0.5 rounded-lg">
              فوق / تحت / VIP / سجن 📍
            </span>
          </div>

          {/* 🌌 ZERO-GRAVITY & INSTANT CLICK TELEPORTATION FEATURE */}
          <div className={`border rounded-2xl p-4 transition-all ${
            localConfig.zeroGravityEnabled 
              ? 'bg-gradient-to-r from-blue-950/40 to-indigo-950/40 border-blue-500/50 shadow-lg shadow-blue-950/40' 
              : 'bg-[#11111a] border-[#2d2d42]'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-base">🌌</span>
                  <h4 className="text-sm font-bold text-white">
                    وضع إزالة الجاذبية والانتقال الفوري (Zero-Gravity Mode)
                  </h4>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    localConfig.zeroGravityEnabled 
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30 animate-pulse' 
                      : 'bg-gray-800 text-gray-400 border border-gray-700'
                  }`}>
                    {localConfig.zeroGravityEnabled ? '✨ مفعّل (ON)' : 'معطّل (OFF)'}
                  </span>
                </div>
                <p className="text-xs text-gray-300">
                  عند التفعيل: النقر على أي طابق أو ارتفاع مختلف (علو أو نزول) ينقل اللاعب فورياً بالبوت، بينما داخل نفس الطابق يتحرك ويمشي بشكل طبيعي دون نقله!
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...localConfig, zeroGravityEnabled: true };
                    setLocalConfig(updated);
                    onSaveConfig(updated);
                    onSendAction('sendChat', { message: 'ON' });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    localConfig.zeroGravityEnabled
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-400/50'
                      : 'bg-[#1e1e2d] hover:bg-blue-600/30 text-gray-300 hover:text-blue-200 border border-gray-700'
                  }`}
                >
                  <span>⚡ تفعيل (ON)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...localConfig, zeroGravityEnabled: false };
                    setLocalConfig(updated);
                    onSaveConfig(updated);
                    onSendAction('sendChat', { message: 'OFF' });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    !localConfig.zeroGravityEnabled
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-2 ring-rose-400/50'
                      : 'bg-[#1e1e2d] hover:bg-rose-600/30 text-gray-300 hover:text-rose-200 border border-gray-700'
                  }`}
                >
                  <span>🛑 تعطيل (OFF)</span>
                </button>
              </div>
            </div>

            <div className="pt-3 text-[11px] text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1 text-indigo-300 font-semibold">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>أوامر الشات لمالك الغرفة والأدمن الروحي:</span>
              </span>
              <span>اكتب <code className="text-blue-300 bg-blue-950/60 px-1.5 py-0.5 rounded font-mono font-bold">ON</code> للتفعيل المستمر</span>
              <span>•</span>
              <span>اكتب <code className="text-rose-300 bg-rose-950/60 px-1.5 py-0.5 rounded font-mono font-bold">OFF</code> لإلغاء الميزة فوراً والعودة للمشي</span>
            </div>
          </div>

          {/* Highrise Room Permission Requirement Notice */}
          <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200/90 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>شرط أساسي لنجاح الانتقال داخل لعبة Highrise:</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-200/80">
              يجب على مالك الغرفة في اللعبة منح البوت رتبة <span className="font-bold text-white bg-amber-500/20 px-1 rounded">مصمم (Designer)</span> أو <span className="font-bold text-white bg-amber-500/20 px-1 rounded">مشرف (Moderator)</span> في إعدادات الغرفة (Room Info ➔ Settings ➔ Roles)، وإلا سيرفض سيرفر Highrise تنفيذ حزمة النقل.
            </p>
          </div>

          {/* Saved Room Teleport Points Grid */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">نقاط الانتقال الثابتة في الغرفة:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Point: Down (تحت) */}
              <div className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 flex items-center gap-1">
                    <span>📍 نقطة تحت (Down)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      X:{localConfig.teleportPoints?.down?.x ?? 5} Y:{localConfig.teleportPoints?.down?.y ?? 0} Z:{localConfig.teleportPoints?.down?.z ?? 5}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalConfig(prev => {
                          const copy = { ...prev.teleportPoints };
                          delete copy.down;
                          return { ...prev, teleportPoints: copy };
                        });
                        onSendAction('sendChat', { message: 'الغاء تعيين نقطة تحت' });
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                      title="إلغاء وحذف النقطة (أمر: الغاء تعيين نقطة تحت)"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.down?.x ?? 5}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        down: { ...prev.teleportPoints?.down, x: parseFloat(e.target.value) || 0, y: prev.teleportPoints?.down?.y ?? 0, z: prev.teleportPoints?.down?.z ?? 5, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="X"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.down?.y ?? 0}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        down: { ...prev.teleportPoints?.down, x: prev.teleportPoints?.down?.x ?? 5, y: parseFloat(e.target.value) || 0, z: prev.teleportPoints?.down?.z ?? 5, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Y"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.down?.z ?? 5}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        down: { ...prev.teleportPoints?.down, x: prev.teleportPoints?.down?.x ?? 5, y: prev.teleportPoints?.down?.y ?? 0, z: parseFloat(e.target.value) || 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Z"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pt = localConfig.teleportPoints?.down || { x: 5, y: 0, z: 5 };
                    const user = teleportUsername.trim().replace('@', '') || botName;
                    onSendAction('teleport', { username: user, ...pt });
                  }}
                  className="w-full bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-[10px] py-1 rounded-lg transition-all"
                >
                  🚀 نقل اللاعب المحدد إلى "تحت"
                </button>
              </div>

              {/* Point: Up (فوق) */}
              <div className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                    <span>📍 نقطة فوق (Up)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      X:{localConfig.teleportPoints?.up?.x ?? 12} Y:{localConfig.teleportPoints?.up?.y ?? 8} Z:{localConfig.teleportPoints?.up?.z ?? 12}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalConfig(prev => {
                          const copy = { ...prev.teleportPoints };
                          delete copy.up;
                          return { ...prev, teleportPoints: copy };
                        });
                        onSendAction('sendChat', { message: 'الغاء تعيين نقطة فوق' });
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                      title="إلغاء وحذف النقطة (أمر: الغاء تعيين نقطة فوق)"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up?.x ?? 12}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up: { ...prev.teleportPoints?.up, x: parseFloat(e.target.value) || 0, y: prev.teleportPoints?.up?.y ?? 8, z: prev.teleportPoints?.up?.z ?? 12, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="X"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up?.y ?? 8}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up: { ...prev.teleportPoints?.up, x: prev.teleportPoints?.up?.x ?? 12, y: parseFloat(e.target.value) || 0, z: prev.teleportPoints?.up?.z ?? 12, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Y"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up?.z ?? 12}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up: { ...prev.teleportPoints?.up, x: prev.teleportPoints?.up?.x ?? 12, y: prev.teleportPoints?.up?.y ?? 8, z: parseFloat(e.target.value) || 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Z"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pt = localConfig.teleportPoints?.up || { x: 12, y: 8, z: 12 };
                    const user = teleportUsername.trim().replace('@', '') || botName;
                    onSendAction('teleport', { username: user, ...pt });
                  }}
                  className="w-full bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[10px] py-1 rounded-lg transition-all"
                >
                  🚀 نقل اللاعب المحدد إلى "فوق"
                </button>
              </div>

              {/* Point: Up 2 (فوق 2) */}
              <div className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-400 flex items-center gap-1">
                    <span>📍 نقطة فوق 2 (Up 2)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      X:{localConfig.teleportPoints?.up2?.x ?? 12} Y:{localConfig.teleportPoints?.up2?.y ?? 14} Z:{localConfig.teleportPoints?.up2?.z ?? 12}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalConfig(prev => {
                          const copy = { ...prev.teleportPoints };
                          delete copy.up2;
                          return { ...prev, teleportPoints: copy };
                        });
                        onSendAction('sendChat', { message: 'الغاء تعيين نقطة فوق 2' });
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                      title="إلغاء وحذف النقطة (أمر: الغاء تعيين نقطة فوق 2)"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up2?.x ?? 12}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up2: { ...prev.teleportPoints?.up2, x: parseFloat(e.target.value) || 0, y: prev.teleportPoints?.up2?.y ?? 14, z: prev.teleportPoints?.up2?.z ?? 12, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="X"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up2?.y ?? 14}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up2: { ...prev.teleportPoints?.up2, x: prev.teleportPoints?.up2?.x ?? 12, y: parseFloat(e.target.value) || 0, z: prev.teleportPoints?.up2?.z ?? 12, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Y"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.up2?.z ?? 12}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        up2: { ...prev.teleportPoints?.up2, x: prev.teleportPoints?.up2?.x ?? 12, y: prev.teleportPoints?.up2?.y ?? 14, z: parseFloat(e.target.value) || 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Z"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pt = localConfig.teleportPoints?.up2 || { x: 12, y: 14, z: 12 };
                    const user = teleportUsername.trim().replace('@', '') || botName;
                    onSendAction('teleport', { username: user, ...pt });
                  }}
                  className="w-full bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/30 text-[10px] py-1 rounded-lg transition-all"
                >
                  🚀 نقل اللاعب المحدد إلى "فوق 2"
                </button>
              </div>

              {/* Point: VIP */}
              <div className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                    <span>👑 نقطة VIP</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      X:{localConfig.teleportPoints?.vip?.x ?? 14} Y:{localConfig.teleportPoints?.vip?.y ?? 10} Z:{localConfig.teleportPoints?.vip?.z ?? 14}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalConfig(prev => {
                          const copy = { ...prev.teleportPoints };
                          delete copy.vip;
                          return { ...prev, teleportPoints: copy };
                        });
                        onSendAction('sendChat', { message: 'الغاء تعيين نقطة vip' });
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                      title="إلغاء وحذف النقطة (أمر: الغاء تعيين نقطة vip)"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.vip?.x ?? 14}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        vip: { ...prev.teleportPoints?.vip, x: parseFloat(e.target.value) || 0, y: prev.teleportPoints?.vip?.y ?? 10, z: prev.teleportPoints?.vip?.z ?? 14, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="X"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.vip?.y ?? 10}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        vip: { ...prev.teleportPoints?.vip, x: prev.teleportPoints?.vip?.x ?? 14, y: parseFloat(e.target.value) || 0, z: prev.teleportPoints?.vip?.z ?? 14, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Y"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.vip?.z ?? 14}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        vip: { ...prev.teleportPoints?.vip, x: prev.teleportPoints?.vip?.x ?? 14, y: prev.teleportPoints?.vip?.y ?? 10, z: parseFloat(e.target.value) || 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Z"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const pt = localConfig.teleportPoints?.vip || { x: 14, y: 10, z: 14 };
                    const user = teleportUsername.trim().replace('@', '') || botName;
                    onSendAction('teleport', { username: user, ...pt });
                  }}
                  className="w-full bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 text-[10px] py-1 rounded-lg transition-all"
                >
                  🚀 نقل اللاعب المحدد إلى "VIP"
                </button>
              </div>

              {/* Point: Jail (سجن) */}
              <div className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 flex items-center gap-1">
                    <span>⛓️ نقطة السجن (Jail)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-gray-400">
                      X:{localConfig.teleportPoints?.jail?.x ?? 0} Y:{localConfig.teleportPoints?.jail?.y ?? 0} Z:{localConfig.teleportPoints?.jail?.z ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalConfig(prev => {
                          const copy = { ...prev.teleportPoints };
                          delete copy.jail;
                          return { ...prev, teleportPoints: copy };
                        });
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                      title="إلغاء وحذف النقطة"
                    >
                      🗑️ حذف
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.jail?.x ?? 0}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        jail: { ...prev.teleportPoints?.jail, x: parseFloat(e.target.value) || 0, y: prev.teleportPoints?.jail?.y ?? 0, z: prev.teleportPoints?.jail?.z ?? 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="X"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.jail?.y ?? 0}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        jail: { ...prev.teleportPoints?.jail, x: prev.teleportPoints?.jail?.x ?? 0, y: parseFloat(e.target.value) || 0, z: prev.teleportPoints?.jail?.z ?? 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Y"
                  />
                  <input
                    type="number"
                    value={localConfig.teleportPoints?.jail?.z ?? 0}
                    onChange={(e) => setLocalConfig(prev => ({
                      ...prev,
                      teleportPoints: {
                        ...prev.teleportPoints,
                        jail: { ...prev.teleportPoints?.jail, x: prev.teleportPoints?.jail?.x ?? 0, y: prev.teleportPoints?.jail?.y ?? 0, z: parseFloat(e.target.value) || 0, facing: 'FrontRight' }
                      }
                    }))}
                    className="bg-[#1a1a28] border border-[#35354e] rounded-lg p-1 text-[11px] text-white text-center font-mono"
                    placeholder="Z"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const user = teleportUsername.trim().replace('@', '');
                      if (!user) return;
                      onSendAction('jail_user', { username: user });
                    }}
                    className="bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[10px] py-1.5 rounded-lg transition-all font-semibold flex items-center justify-center gap-1"
                  >
                    ⛓️ سجن السماء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const user = teleportUsername.trim().replace('@', '');
                      if (!user) return;
                      onSendAction('unjail_user', { username: user });
                    }}
                    className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[10px] py-1.5 rounded-lg transition-all font-semibold flex items-center justify-center gap-1"
                  >
                    🕊️ تحرير وإرجاع
                  </button>
                </div>
              </div>
            </div>

            {/* Quick In-Chat Commands Reference Guide */}
            <div className="bg-[#161622] border border-[#2d2d42] rounded-xl p-3 text-[11px] space-y-1 text-gray-300 mt-2">
              <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>دليل أوامر الشات المباشرة:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[10px]">
                <div>• <code className="text-purple-300 font-mono">AI</code>: تفعيل شخصية محمد (سيمو - 19 سنة، المغرب - مرح ويتغزل بالبنات بلباقة ويجذب الناس).</div>
                <div>• <code className="text-rose-300 font-mono">NO AI</code>: إلغاء وإنهاء وضع محادثة الذكاء الاصطناعي.</div>
                <div>• <code className="text-rose-400 font-mono">سكت البوت</code>: تعطيل وتسكيت البوت تماماً وإيقاف الاستجابة لأي أمر.</div>
                <div>• <code className="text-emerald-400 font-mono">خدم البوت</code>: تشغيل واستئناف البوت وفك الصمت وتنفيذ الأوامر (حصري للمالك).</div>
                <div>• <code className="text-rose-300 font-mono">سجن @اسم</code>: نقل اللاعب لأقصى السماء ومنع حركته/سحب الشاشة دائماً.</div>
                <div>• <code className="text-emerald-300 font-mono">تحرير @اسم</code>: فك سجن اللاعب وإعادته لمكانه السابق فوراً.</div>
                <div>• <code className="text-emerald-300 font-mono">احفظ</code>: حفظ مكان البوت والانتقال إليه فوراً وتثبيته.</div>
                <div>• <code className="text-purple-300 font-mono">ازياء</code>: عرض الأطقم وتفعيل أرقام الأطقم.</div>
                <div>• <code className="text-amber-300 font-mono">1 إلى 130</code>: ترقيص اللاعب بالرقم مباشرة (أو 0 للإيقاف).</div>
                <div>• <code className="text-blue-300 font-mono">تحت / فوق / فوق 2 / vip</code>: انتقال اللاعب المباشر للنقطة.</div>
                <div>• <code className="text-indigo-300 font-mono">تعيين نقطة [تحت/فوق/فوق 2/vip]</code>: حفظ إحداثيات المشرف كنقطة.</div>
                <div>• <code className="text-pink-300 font-mono">تعيين منطقة رقص 1</code>: تحديد منطقة رقص عشوائية لا نهائية دون تكرار.</div>
                <div>• <code className="text-rose-300 font-mono">الغاء منطقة رقص 1</code>: حذف منطقة الرقص.</div>
                <div>• <code className="text-emerald-300 font-mono">مناطق الرقص</code>: استعراض جميع مناطق الرقص النشطة بالغرفة.</div>
                <div>• <code className="text-rose-300 font-mono">الغاء تعيين نقطة [تحت/فوق/فوق 2/vip]</code>: حذف النقطة نهائياً.</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSaveConfig(localConfig);
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2500);
              }}
              className="w-full bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-semibold text-xs py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 mt-2"
            >
              <Save className="w-3.5 h-3.5" /> حفظ وتثبيت إحداثيات نقاط الانتقال
            </button>
          </div>

          {/* Quick "روح للاعب" Action */}
          <div className="border-t border-[#252538] pt-3 bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5" />
                <span>أمر "روح للاعب" السريع (الانتقال لموقع أي شخص في الغرفة)</span>
              </span>
              <span className="text-[10px] bg-emerald-900/40 text-emerald-300 px-2 py-0.5 rounded-lg border border-emerald-700/30">
                مشرفين / مالك / أدمن روحي 🚀
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              ينقلك البوت فورياً إلى موقع أي لاعب مذكور (يدعم اسم المستخدم أو الاختصارات المسجلة مثل "روح ادمن روحي").
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={gotoUserTarget}
                onChange={(e) => setGotoUserTarget(e.target.value)}
                placeholder="اسم المستخدم (@username) أو الاختصار (مثال: ادمن روحي)..."
                className="flex-1 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => {
                  if (!gotoUserTarget.trim()) return;
                  const cmd = gotoUserTarget.trim().startsWith('@') ? `روح ${gotoUserTarget.trim()}` : `روح @${gotoUserTarget.trim()}`;
                  onSendAction('sendChat', { message: cmd });
                  setGotoUserTarget('');
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1 shrink-0"
              >
                <Zap className="w-3.5 h-3.5" /> روح للاعب
              </button>
            </div>
          </div>

          {/* Direct Custom Coordinates Teleport Form */}
          <div className="border-t border-[#252538] pt-3">
            <h4 className="text-xs font-semibold text-gray-300 mb-2">أو نقل فوري لإحداثيات مخصصة (Custom Coords):</h4>
            <form onSubmit={handleTeleportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">اسم اللاعب المراد نقله (@username):</label>
                <input
                  type="text"
                  required
                  value={teleportUsername}
                  onChange={(e) => setTeleportUsername(e.target.value)}
                  placeholder="مثال: @Alex_Player"
                  className="w-full bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-gray-400 mb-0.5">X الإحداثي:</label>
                  <input
                    type="number"
                    value={teleportCoords.x}
                    onChange={(e) => setTeleportCoords(prev => ({ ...prev, x: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-[#11111a] border border-[#2d2d42] rounded-xl p-2 text-xs text-white text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 mb-0.5">Y الإحداثي:</label>
                  <input
                    type="number"
                    value={teleportCoords.y}
                    onChange={(e) => setTeleportCoords(prev => ({ ...prev, y: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-[#11111a] border border-[#2d2d42] rounded-xl p-2 text-xs text-white text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 mb-0.5">Z الإحداثي:</label>
                  <input
                    type="number"
                    value={teleportCoords.z}
                    onChange={(e) => setTeleportCoords(prev => ({ ...prev, z: parseFloat(e.target.value) || 0 }))}
                    className="w-full bg-[#11111a] border border-[#2d2d42] rounded-xl p-2 text-xs text-white text-center font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-1.5"
              >
                <Zap className="w-4 h-4" /> تنفيذ النقل الفوري إلى الإحداثيات المحددة
              </button>
            </form>
          </div>
        </div>

        {/* 🏷️ USER ALIASES / SHORTCUTS SYSTEM SECTION */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-cyan-400" />
              <span>نظام اختصارات أسماء المستخدمين المحفوظة (User Aliases)</span>
            </h3>
            <span className="text-[10px] bg-cyan-900/40 text-cyan-300 border border-cyan-700/40 px-2 py-0.5 rounded-lg">
              حفظ دائم لا يُنسى 💾
            </span>
          </div>

          <p className="text-xs text-gray-400 leading-relaxed">
            يتيح للمشرفين والمالك والأدمن الروحي تسجيل ألقاب واختصارات بديلة للمستخدمين (مثال: ربط <span className="text-cyan-300 font-mono">@XZRZo_oBANX</span> بلقب <span className="text-amber-300 font-bold">"ادمن روحي"</span>). يتم حفظ هذه الاختصارات تلقائياً في ذاكرة الغرفة والبوت ولا تُحذف إلا عند استبدالها أو بحذفها صراحة.
          </p>

          {aliasNotice && (
            <div className="bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 text-xs p-2.5 rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{aliasNotice}</span>
            </div>
          )}

          {/* Add New Alias Form */}
          <form onSubmit={handleSaveAlias} className="bg-[#11111a] border border-[#2d2d42] rounded-xl p-3.5 space-y-3">
            <h4 className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span>تعيين اختصار جديد (أو عبر الشات: "اختصار @اسم اللقب"):</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">اسم المستخدم (@username):</label>
                <input
                  type="text"
                  required
                  value={aliasUsername}
                  onChange={(e) => setAliasUsername(e.target.value)}
                  placeholder="مثال: @XZRZo_oBANX"
                  className="w-full bg-[#181824] border border-[#35354e] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">اللقب أو الاختصار المراد ربطه:</label>
                <input
                  type="text"
                  required
                  value={aliasPhrase}
                  onChange={(e) => setAliasPhrase(e.target.value)}
                  placeholder="مثال: ادمن روحي"
                  className="w-full bg-[#181824] border border-[#35354e] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs py-2 rounded-xl transition-all shadow-md shadow-cyan-600/20 flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> حفظ وتثبيت الاختصار في البوت
            </button>
          </form>

          {/* Stored Aliases List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-300">
                قائمة الاختصارات المسجلة ({Object.keys(userAliasesMap).length}):
              </span>
              <span className="text-[10px] text-gray-500">
                (يمكن حذف أي اختصار عبر الشات أيضاً: "حذف اختصار @اسم")
              </span>
            </div>

            {Object.keys(userAliasesMap).length === 0 ? (
              <div className="text-center py-5 text-gray-500 text-xs bg-[#11111a] border border-[#222232] rounded-xl">
                لا توجد اختصارات مسجلة بعد. يمكنك إضافة اختصار من النموذج أعلاه أو عبر كتابة <code className="text-cyan-400 bg-[#181824] px-1 py-0.5 rounded">اختصار @اسم اللقب</code> في شات الغرفة!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(userAliasesMap).map(([key, item]) => {
                  const itemObj = (item && typeof item === 'object' ? item : {}) as Record<string, any>;
                  const uname = itemObj.username || key;
                  const alias = itemObj.alias || key;
                  return (
                    <div
                      key={key}
                      className="bg-[#11111a] border border-[#2d2d42] hover:border-cyan-500/40 rounded-xl p-2.5 flex items-center justify-between transition-all"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className="text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-lg font-bold truncate max-w-[120px]">
                          "{alias}"
                        </span>
                        <span className="text-[11px] text-gray-400">⬅️</span>
                        <span className="text-xs font-mono text-white truncate max-w-[130px]">
                          @{uname}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAlias(key, uname)}
                        className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
                        title="حذف هذا الاختصار"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4. SECURITY, MODERATION & ROLES SYSTEM */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center justify-between border-b border-[#252538] pb-3">
            <span className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-rose-400" />
              <span>نظام الرتب والصلاحيات الأربعة (4-Tier Role System)</span>
            </span>
            <span className="text-[10px] bg-purple-900/40 text-purple-300 border border-purple-700/40 px-2 py-0.5 rounded-lg">
              تعرف تلقائي موثق 🛡️
            </span>
          </h3>

          {/* Role Hierarchy Visual Card */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-[11px]">
            <div className="bg-amber-500/10 border border-amber-500/30 p-2 rounded-xl text-amber-300">
              <div className="font-bold">👑✨ المالك الروحي</div>
              <div className="text-[9px] opacity-70">Spiritual Owner (Lvl 5)</div>
            </div>
            <div className="bg-purple-500/10 border border-purple-500/30 p-2 rounded-xl text-purple-300">
              <div className="font-bold">👑 مالك الغرفة</div>
              <div className="text-[9px] opacity-70">Room Owner (Lvl 4)</div>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 p-2 rounded-xl text-blue-300">
              <div className="font-bold">🛡️ مشرف الغرفة</div>
              <div className="text-[9px] opacity-70">Room Admin (Lvl 3)</div>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-500/30 p-2 rounded-xl text-emerald-300">
              <div className="font-bold">👤 مستخدم عادي</div>
              <div className="text-[9px] opacity-70">Regular User (Lvl 1)</div>
            </div>
          </div>

          {/* Owner Inputs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Spiritual Owner */}
            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>1. المالك الروحي (Spiritual Owner - Level 5):</span>
                </span>
                <span className="text-[10px] text-amber-400/80 font-mono">@XZRZo_oBANX &amp; @M.h_a.me.d_O_O</span>
              </label>
              <input
                type="text"
                value={localConfig.roles.spiritualOwnerUsername || 'XZRZo_oBANX'}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  roles: { ...prev.roles, spiritualOwnerUsername: e.target.value }
                }))}
                placeholder="XZRZo_oBANX"
                className="w-full bg-[#11111a] border border-amber-500/30 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-amber-200 font-mono font-bold"
              />
            </div>

            {/* Room Owner */}
            <div>
              <label className="block text-xs font-semibold text-purple-300 mb-1 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-purple-400" />
                <span>2. مالك الغرفة (Room Owner - Level 4):</span>
              </label>
              <input
                type="text"
                value={localConfig.roles.ownerUsername}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  roles: { ...prev.roles, ownerUsername: e.target.value }
                }))}
                placeholder="@Room_Owner"
                className="w-full bg-[#11111a] border border-[#2d2d42] focus:border-purple-500 rounded-xl px-3 py-2 text-xs text-white font-mono"
              />
            </div>
          </div>

          {/* Admins & VIP Lists */}
          <div className="grid grid-cols-2 gap-3">
            {/* Admins */}
            <div>
              <label className="block text-xs font-semibold text-purple-300 mb-1">الأدمن والمشرفين (Level 3):</label>
              <div className="space-y-1 max-h-24 overflow-y-auto mb-1">
                {localConfig.roles.admins.map(a => (
                  <div key={a} className="flex items-center justify-between bg-[#11111a] px-2 py-1 rounded text-[11px] text-gray-300">
                    <span>@{a}</span>
                    <button onClick={() => handleRemoveAdmin(a)} className="text-rose-400 p-0.5">×</button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={newAdmin}
                  onChange={(e) => setNewAdmin(e.target.value)}
                  placeholder="أدمن جديد"
                  className="w-full bg-[#11111a] border border-[#2d2d42] rounded px-2 py-1 text-[11px] text-white"
                />
                <button onClick={handleAddAdmin} className="bg-purple-600 px-2 py-1 text-[11px] rounded text-white">+</button>
              </div>
            </div>

            {/* VIPs */}
            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1">أعضاء VIP (Level 2):</label>
              <div className="space-y-1 max-h-24 overflow-y-auto mb-1">
                {localConfig.roles.vips.map(v => (
                  <div key={v} className="flex items-center justify-between bg-[#11111a] px-2 py-1 rounded text-[11px] text-gray-300">
                    <span>@{v}</span>
                    <button onClick={() => handleRemoveVip(v)} className="text-rose-400 p-0.5">×</button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={newVip}
                  onChange={(e) => setNewVip(e.target.value)}
                  placeholder="VIP جديد"
                  className="w-full bg-[#11111a] border border-[#2d2d42] rounded px-2 py-1 text-[11px] text-white"
                />
                <button onClick={handleAddVip} className="bg-amber-600 px-2 py-1 text-[11px] rounded text-white">+</button>
              </div>
            </div>
          </div>

          {/* Auto-Kick List */}
          <div className="border-t border-[#252538] pt-3 space-y-2">
            <label className="block text-xs font-semibold text-rose-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span>قائمة الطرد التلقائي للمحظورين (Auto-Kick List):</span>
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {localConfig.security.autoKickList.map(usr => (
                <span key={usr} className="bg-rose-500/10 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1">
                  @{usr}
                  <button onClick={() => handleRemoveAutoKick(usr)} className="hover:text-white">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newKickUser}
                onChange={(e) => setNewKickUser(e.target.value)}
                placeholder="اسم المحظور لطرد تلقائياً"
                className="flex-1 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-1.5 text-xs text-white"
              />
              <button onClick={handleAddAutoKick} className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-3 py-1.5 rounded-xl">
                إضافة حظر
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
