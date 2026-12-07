import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  Search, 
  Plus, 
  Trash2, 
  Edit3, 
  Play, 
  StopCircle, 
  ExternalLink, 
  Check, 
  Save, 
  AlertTriangle, 
  Shield, 
  Repeat, 
  Zap, 
  Filter, 
  RotateCcw, 
  Sliders, 
  CheckCircle2, 
  HelpCircle,
  Music,
  Flame,
  ArrowUpDown
} from 'lucide-react';
import { BotConfig, CustomEmoteMapping, EmoteLimitConfig, BotPermanentDanceConfig } from '../types';
import { 
  VERIFIED_HIGHRISE_DANCES, 
  EMOTE_CATEGORIES, 
  extractEmoteIdFromInput, 
  buildHighriseEmoteUrl,
  VerifiedEmoteConstant,
  isPaidHighriseEmote
} from '../constants/emotes';

interface EmotesGuideTabProps {
  config: BotConfig;
  onSaveConfig: (updatedConfig: BotConfig) => void;
  onSendAction: (command: string, payload: any) => void;
  botName: string;
  botId?: string;
  isBotRunning?: boolean;
}

export const EmotesGuideTab: React.FC<EmotesGuideTabProps> = ({
  config,
  onSaveConfig,
  onSendAction,
  botName,
  botId,
  isBotRunning = false
}) => {
  // Navigation sub-view inside guide
  const [activeSection, setActiveSection] = useState<'catalog' | 'custom' | 'limit' | 'permanent'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [activeTestEmoteId, setActiveTestEmoteId] = useState<number | null>(null);

  // Custom Emote Modal / Form State
  const [isEditingCustom, setIsEditingCustom] = useState(false);
  const [customFormNumber, setCustomFormNumber] = useState<number>(1);
  const [customFormUrlOrId, setCustomFormUrlOrId] = useState<string>('');
  const [customFormNameAr, setCustomFormNameAr] = useState<string>('');
  const [customFormTriggerWord, setCustomFormTriggerWord] = useState<string>('');
  const [customFormCategory, setCustomFormCategory] = useState<'dance' | 'pose' | 'expression' | 'action' | 'targeted'>('dance');
  const [customFormError, setCustomFormError] = useState<string>('');

  // Emote Limit State
  const defaultLimitConfig: EmoteLimitConfig = {
    enabled: config.emoteLimit?.enabled || false,
    maxLimit: config.emoteLimit?.maxLimit || 120,
    limitMessage: config.emoteLimit?.limitMessage || '⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!'
  };
  const [limitConfig, setLimitConfig] = useState<EmoteLimitConfig>(config.emoteLimit || defaultLimitConfig);

  // Permanent Dance State
  const defaultPermanentDance: BotPermanentDanceConfig = {
    enabled: config.botPermanentDance?.enabled !== false,
    emoteStringId: config.botPermanentDance?.emoteStringId || 'dance-duckwalk',
    emoteNumber: config.botPermanentDance?.emoteNumber || 41,
    intervalSeconds: config.botPermanentDance?.intervalSeconds || 5.5
  };
  const [permanentDanceConfig, setPermanentDanceConfig] = useState<BotPermanentDanceConfig>(config.botPermanentDance || defaultPermanentDance);

  // Custom Mappings in Config
  const customEmotesList = useMemo(() => {
    return config.customEmotes || [];
  }, [config.customEmotes]);

  // Combined Catalog (Default 130 + Custom Overrides)
  const combinedEmotesList = useMemo(() => {
    const customMap = new Map<number, CustomEmoteMapping>();
    (config.customEmotes || []).forEach(c => {
      customMap.set(c.id, c);
    });

    // Create merged list
    const list: Array<{
      id: number;
      stringId: string;
      name: string;
      nameAr: string;
      category: string;
      isCustom: boolean;
      triggerWord?: string;
      url?: string;
    }> = [];

    // Add all 130 default verified dances
    VERIFIED_HIGHRISE_DANCES.forEach(def => {
      if (customMap.has(def.id)) {
        const custom = customMap.get(def.id)!;
        list.push({
          id: def.id,
          stringId: custom.emoteStringId,
          name: custom.nameEn || def.name,
          nameAr: custom.nameAr,
          category: custom.category || def.category,
          isCustom: true,
          triggerWord: custom.triggerWord,
          url: custom.url || buildHighriseEmoteUrl(custom.emoteStringId)
        });
        customMap.delete(def.id);
      } else {
        list.push({
          id: def.id,
          stringId: def.stringId,
          name: def.name,
          nameAr: def.nameAr,
          category: def.category,
          isCustom: false,
          triggerWord: undefined,
          url: buildHighriseEmoteUrl(def.stringId)
        });
      }
    });

    // Add any custom emotes with numbers beyond 130
    customMap.forEach(custom => {
      list.push({
        id: custom.id,
        stringId: custom.emoteStringId,
        name: custom.nameEn || `Custom Dance #${custom.id}`,
        nameAr: custom.nameAr,
        category: custom.category || 'dance',
        isCustom: true,
        triggerWord: custom.triggerWord,
        url: custom.url || buildHighriseEmoteUrl(custom.emoteStringId)
      });
    });

    // Sort by ID ascending
    return list.sort((a, b) => a.id - b.id);
  }, [config.customEmotes]);

  // Filtered List for View
  const filteredList = useMemo(() => {
    return combinedEmotesList.filter(item => {
      const matchCat = selectedCategory === 'all' || 
        (selectedCategory === 'custom_only' ? item.isCustom : item.category === selectedCategory);
      
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchCat;

      const matchId = String(item.id).includes(q);
      const matchNameAr = item.nameAr.toLowerCase().includes(q);
      const matchNameEn = item.name.toLowerCase().includes(q);
      const matchStringId = item.stringId.toLowerCase().includes(q);
      const matchTrigger = item.triggerWord ? item.triggerWord.toLowerCase().includes(q) : false;

      return matchCat && (matchId || matchNameAr || matchNameEn || matchStringId || matchTrigger);
    });
  }, [combinedEmotesList, selectedCategory, searchQuery]);

  // Save All Changes to Bot Config
  const handleSaveAll = (overrideConfig?: Partial<BotConfig>) => {
    const updated: BotConfig = {
      ...config,
      emoteLimit: limitConfig,
      botPermanentDance: permanentDanceConfig,
      ...overrideConfig
    };
    onSaveConfig(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // Test Emote on Bot
  const handleTestEmote = (emoteIdOrNumber: number | string, emoteStringId?: string) => {
    setActiveTestEmoteId(typeof emoteIdOrNumber === 'number' ? emoteIdOrNumber : null);
    onSendAction('dance', { 
      emoteId: emoteIdOrNumber, 
      emoteStringId: emoteStringId,
      loop: false 
    });
    setTimeout(() => setActiveTestEmoteId(null), 3000);
  };

  // Stop Emote on Bot
  const handleStopEmote = () => {
    onSendAction('stop_dance', {});
    setActiveTestEmoteId(null);
  };

  // Save or Update a Custom Emote
  const handleSaveCustomEmote = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomFormError('');

    if (!customFormNumber || customFormNumber <= 0) {
      setCustomFormError('يرجى تحديد رقم صحيح للرقصة (مثال: 1 أو 99 أو 120)');
      return;
    }

    const extractedId = extractEmoteIdFromInput(customFormUrlOrId);
    if (!extractedId) {
      setCustomFormError('تعذر استخراج معرّف الرقصة. يرجى وضع رابط صحيح من Highrise مثل https://high.rs/item?id=emote-solo-tea-right&type=emote أو معرّف مثل emote-solo-tea-right');
      return;
    }

    const finalNameAr = customFormNameAr.trim() || `رقصة مخصصة #${customFormNumber}`;
    const fullUrl = buildHighriseEmoteUrl(extractedId);

    const newMapping: CustomEmoteMapping = {
      id: customFormNumber,
      emoteStringId: extractedId,
      url: customFormUrlOrId.includes('http') ? customFormUrlOrId.trim() : fullUrl,
      nameAr: finalNameAr,
      nameEn: `Custom Emote ${extractedId}`,
      triggerWord: customFormTriggerWord.trim() || undefined,
      category: customFormCategory
    };

    const currentList = config.customEmotes || [];
    const filteredExisting = currentList.filter(c => c.id !== customFormNumber);
    const updatedList = [...filteredExisting, newMapping].sort((a, b) => a.id - b.id);

    const updatedConfig: BotConfig = {
      ...config,
      customEmotes: updatedList,
      emoteLimit: limitConfig,
      botPermanentDance: permanentDanceConfig
    };

    onSaveConfig(updatedConfig);

    // Also persist globally to server API for immediate sync across all running bots
    try {
      await fetch('/api/custom-emotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMapping)
      });
    } catch (err) {}

    setIsEditingCustom(false);
    setCustomFormUrlOrId('');
    setCustomFormNameAr('');
    setCustomFormTriggerWord('');
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // Delete a Custom Emote & re-index sequentially without gaps (e.g. 1 2 4 6 -> 1 2 3 4)
  const handleDeleteCustomEmote = async (emoteNumber: number) => {
    const currentList = config.customEmotes || [];
    const filtered = currentList.filter(c => c.id !== emoteNumber);
    const updatedList = filtered.map((item, idx) => ({
      ...item,
      id: idx + 1,
      nameAr: item.nameAr && !item.nameAr.startsWith('رقصة #') ? item.nameAr : `رقصة #${idx + 1} (${item.emoteStringId}) 💃`
    }));

    const updatedConfig: BotConfig = {
      ...config,
      customEmotes: updatedList
    };
    onSaveConfig(updatedConfig);

    try {
      await fetch(`/api/custom-emotes/${emoteNumber}`, { method: 'DELETE' });
      await fetch('/api/custom-emotes/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customEmotes: updatedList })
      });
    } catch (err) {}

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // Clean all paid emotes & re-index sequentially from 1 to N
  const handleCleanAndReindexCustomEmotes = async () => {
    const currentList = config.customEmotes || [];
    const filtered = currentList.filter(c => c && c.emoteStringId);
    const updatedList = filtered.map((item, idx) => ({
      ...item,
      id: idx + 1,
      nameAr: item.nameAr && !item.nameAr.startsWith('رقصة #') ? item.nameAr : `رقصة #${idx + 1} (${item.emoteStringId}) 💃`
    }));

    const updatedConfig: BotConfig = {
      ...config,
      customEmotes: updatedList
    };
    onSaveConfig(updatedConfig);

    try {
      await fetch('/api/custom-emotes/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customEmotes: updatedList })
      });
    } catch (err) {}

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // Open Edit Form for Existing Emote
  const handleOpenEditForEmote = (item: { id: number; stringId: string; nameAr: string; triggerWord?: string; url?: string; category?: any }) => {
    setCustomFormNumber(item.id);
    setCustomFormUrlOrId(item.url || item.stringId);
    setCustomFormNameAr(item.nameAr);
    setCustomFormTriggerWord(item.triggerWord || '');
    setCustomFormCategory(item.category || 'dance');
    setCustomFormError('');
    setIsEditingCustom(true);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#171728] via-[#1c1c32] to-[#171728] border border-purple-500/20 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 shadow-inner">
                <Music className="w-6 h-6 animate-pulse text-purple-400" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                  دليل ومحرك رقصات Highrise الذكي
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    مباشر 24/7
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  إدارة شاملة لجميع رقصات اللعبة (130+ رقصة)، ربط الروابط والـ IDs يدوياً، الكلمات المفتاحية التلقائية، ونظام حماية الحد الأقصى.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setCustomFormNumber(1);
                setCustomFormUrlOrId('');
                setCustomFormNameAr('');
                setCustomFormTriggerWord('');
                setCustomFormCategory('dance');
                setCustomFormError('');
                setIsEditingCustom(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-purple-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة / تخصيص رقصة برابط</span>
            </button>

            <button
              onClick={() => handleSaveAll()}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              {savedSuccess ? <Check className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
              <span>{savedSuccess ? 'تم الحفظ والمزامنة!' : 'حفظ ومزامنة البوتات'}</span>
            </button>
          </div>
        </div>

        {/* Live Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#2a2a44]">
          <div className="bg-[#12121f]/70 border border-[#25253e] rounded-xl p-3">
            <span className="text-[11px] text-gray-400 block font-medium">الرقصات الكلية في النظام</span>
            <span className="text-lg font-extrabold text-white mt-0.5 block">{combinedEmotesList.length} رقصة</span>
          </div>

          <div className="bg-[#12121f]/70 border border-[#25253e] rounded-xl p-3">
            <span className="text-[11px] text-gray-400 block font-medium">رقصات مخصصة بروابط/كلمات</span>
            <span className="text-lg font-extrabold text-purple-400 mt-0.5 block">{customEmotesList.length} مخصصة</span>
          </div>

          <div className="bg-[#12121f]/70 border border-[#25253e] rounded-xl p-3">
            <span className="text-[11px] text-gray-400 block font-medium">نظام الحد الأقصى للرقصات</span>
            <span className={`text-sm font-bold mt-1 inline-flex items-center gap-1.5 ${limitConfig.enabled ? 'text-emerald-400' : 'text-gray-400'}`}>
              <span className={`w-2 h-2 rounded-full ${limitConfig.enabled ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
              {limitConfig.enabled ? `مفعّل (حتى #${limitConfig.maxLimit})` : 'مفتوح للجميع'}
            </span>
          </div>

          <div className="bg-[#12121f]/70 border border-[#25253e] rounded-xl p-3">
            <span className="text-[11px] text-gray-400 block font-medium">رقصة البوت الدائمة 24/7</span>
            <span className="text-sm font-bold text-amber-400 mt-1 block truncate">
              {permanentDanceConfig.enabled ? (permanentDanceConfig.emoteStringId || 'dance-duckwalk') : 'معطلة'}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Chat Commands Helper Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-[#161b33] to-purple-950/40 border border-blue-500/30 rounded-2xl p-4 sm:p-5 shadow-lg relative">
        <div className="flex items-center gap-2 mb-2.5">
          <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
          <h2 className="text-sm sm:text-base font-bold text-white">
            أوامر شات Highrise لتعيين وتخصيص الرقصات فورياً لجميع البوتات والموقع:
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-[#0e1122]/80 border border-blue-500/20 rounded-xl p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                <span>1️⃣ تعيين رقصة برقم ورابط:</span>
              </div>
              <p className="text-gray-300 font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-blue-500/10 break-all select-all">
                تعيين رقصة 23 https://high.rs/item?id=sit-idle-cute&type=emote
              </p>
            </div>
            <p className="text-gray-400 text-[11px]">
              تقوم بحفظ الرقصة برقم 23 وتطبيقها فورياً على جميع البوتات والموقع.
            </p>
          </div>

          <div className="bg-[#0e1122]/80 border border-purple-500/20 rounded-xl p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="font-bold text-purple-300 flex items-center gap-1.5 mb-1">
                <span>2️⃣ تعيين اختصار رقصة بكلمة ورابط:</span>
              </div>
              <p className="text-gray-300 font-mono text-[11px] bg-black/40 p-2 rounded-lg border border-purple-500/10 break-all select-all">
                تعيين اختصار رقصة ريست https://high.rs/item?id=sit-idle-cute&type=emote
              </p>
            </div>
            <p className="text-gray-400 text-[11px]">
              تضع الرقصة في رقمها أو في رقم جديد وتجعل البوت يرقصها مباشرة عند كتابة "ريست" بالشات.
            </p>
          </div>
        </div>
      </div>

      {/* Main Section Navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11111d] p-2 rounded-2xl border border-[#222238]">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full sm:w-auto">
          <button
            onClick={() => setActiveSection('catalog')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
              activeSection === 'catalog'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>دليل الرقصات الشامل ({combinedEmotesList.length})</span>
          </button>

          <button
            onClick={() => setActiveSection('custom')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
              activeSection === 'custom'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>الرقصات والكلمات المخصصة ({customEmotesList.length})</span>
          </button>

          <button
            onClick={() => setActiveSection('limit')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
              activeSection === 'limit'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>الحد من الرقصات والرسائل</span>
          </button>

          <button
            onClick={() => setActiveSection('permanent')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
              activeSection === 'permanent'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Repeat className="w-4 h-4" />
            <span>رقصة البوت الدائمة المستمرة</span>
          </button>
        </div>

        <button
          onClick={handleStopEmote}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold transition-all mr-auto sm:mr-0"
        >
          <StopCircle className="w-3.5 h-3.5" />
          <span>إيقاف رقصة البوت ⏹️</span>
        </button>
      </div>

      {/* SECTION 1: CATALOG VIEW */}
      {activeSection === 'catalog' && (
        <div className="space-y-4">
          {/* Search and Filters Bar */}
          <div className="bg-[#131322] border border-[#232338] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث برقم الرقصة، الاسم، الكلمة المفتاحية أو الـ ID..."
                className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl pr-9 pl-3 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto scrollbar-none pb-1 md:pb-0">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                    : 'bg-[#1a1a2e] text-gray-400 hover:text-white'
                }`}
              >
                الكل ({combinedEmotesList.length})
              </button>

              <button
                onClick={() => setSelectedCategory('custom_only')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === 'custom_only'
                    ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                    : 'bg-[#1a1a2e] text-gray-400 hover:text-white'
                }`}
              >
                المخصصة يدوياً ⚡ ({customEmotesList.length})
              </button>

              {EMOTE_CATEGORIES.map(cat => {
                if (cat.id === 'all') return null;
                const count = combinedEmotesList.filter(e => e.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      selectedCategory === cat.id
                        ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                        : 'bg-[#1a1a2e] text-gray-400 hover:text-white'
                    }`}
                  >
                    {cat.nameAr} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Info Banner: Highrise Rule for Player Emotes */}
          <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3 flex items-center gap-3 text-xs text-indigo-200">
            <span className="text-base shrink-0">💡</span>
            <div className="leading-relaxed">
              <span className="font-bold text-white">تنبيه نظام الرقصات في Highrise: </span>
              الرقصات تعمل على الشخصية (اللاعب في الغرفة). الرقصات الافتراضية العامة مجانية وتعمل لجميع اللاعبين، بينما الرقصات المخصصة النادرة/المدفوعة تتطلب أن يكون حساب اللاعب يمتلك تلك الرقصة في اللعبة لتعمل حركتها بنجاح.
            </div>
          </div>

          {/* Catalog Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredList.map((emote) => {
              const isCurrentlyPlaying = activeTestEmoteId === emote.id;
              return (
                <div
                  key={emote.id}
                  className={`bg-[#141424] border rounded-2xl p-4 transition-all duration-200 hover:border-purple-500/40 hover:shadow-lg flex flex-col justify-between ${
                    emote.isCustom 
                      ? 'border-purple-500/40 bg-gradient-to-b from-[#18182f] to-[#121220]' 
                      : 'border-[#222238]'
                  }`}
                >
                  <div className="space-y-2">
                    {/* Top Row: Emote Number Badge & Action Icons */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono font-bold text-xs">
                          #{emote.id}
                        </span>
                        {emote.isCustom && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            مخصصة يدوياً ⚡
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditForEmote(emote)}
                          title="تعديل الرقصة وتغيير رابطها"
                          className="p-1.5 text-gray-400 hover:text-purple-300 hover:bg-purple-500/20 rounded-lg transition-all"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {emote.url && (
                          <a
                            href={emote.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="فتح الرقصة في متجر Highrise"
                            className="p-1.5 text-gray-400 hover:text-indigo-300 hover:bg-indigo-500/20 rounded-lg transition-all"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        {emote.isCustom && (
                          <button
                            onClick={() => handleDeleteCustomEmote(emote.id)}
                            title="حذف التخصيص واستعادة الافتراضية"
                            className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Emote Names */}
                    <div>
                      <h3 className="text-sm font-bold text-white truncate">{emote.nameAr}</h3>
                      <p className="text-xs text-gray-400 font-mono truncate mt-0.5">{emote.stringId}</p>
                    </div>

                    {/* Trigger Word Badge if Any */}
                    {emote.triggerWord && (
                      <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                        <span className="text-[10px] text-emerald-400 font-medium">الكلمة المفتاحية في الشات:</span>
                        <span className="text-xs font-bold text-emerald-300 font-mono">"{emote.triggerWord}"</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Actions */}
                  <div className="mt-3.5 pt-3 border-t border-[#222238] flex items-center gap-2">
                    <button
                      onClick={() => handleTestEmote(emote.id, emote.stringId)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        isCurrentlyPlaying
                          ? 'bg-purple-600 text-white animate-pulse'
                          : 'bg-[#1c1c32] hover:bg-purple-600/30 text-purple-200 hover:text-white border border-[#2d2d48]'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isCurrentlyPlaying ? 'اللاعب يرقص الآن...' : 'تشغيل للاعب في الغرفة 💃'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredList.length === 0 && (
            <div className="bg-[#141424] border border-[#25253e] rounded-2xl p-12 text-center space-y-3">
              <Music className="w-10 h-10 text-gray-500 mx-auto" />
              <h3 className="text-base font-bold text-white">لم يتم العثور على رقصات مطابقة</h3>
              <p className="text-xs text-gray-400 max-w-md mx-auto">
                جرب تغيير كلمة البحث أو إضافة رقصة جديدة برابط مخصص.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: CUSTOM EMOTES LIST & QUICK ADD */}
      {activeSection === 'custom' && (
        <div className="space-y-6">
          <div className="bg-[#131322] border border-[#232338] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  قائمة الرقصات المخصصة بالروابط والكلمات ({customEmotesList.length})
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  جميع الرقصات التي قمت بربطها يدوياً مع أرقام أو كلمات شات مخصصة. لها الأولوية القصوى على الرقصات الافتراضية.
                </p>
              </div>

              <button
                onClick={() => {
                  setCustomFormNumber(customEmotesList.length > 0 ? Math.max(...customEmotesList.map(c => c.id)) + 1 : 1);
                  setCustomFormUrlOrId('');
                  setCustomFormNameAr('');
                  setCustomFormTriggerWord('');
                  setCustomFormCategory('dance');
                  setCustomFormError('');
                  setIsEditingCustom(true);
                }}
                className="flex items-center gap-2 px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة رقصة جديدة</span>
              </button>
            </div>

            {customEmotesList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-[#18182c] text-gray-400 font-semibold border-b border-[#282844]">
                      <th className="p-3">الرقم</th>
                      <th className="p-3">اسم الرقصة</th>
                      <th className="p-3">معرّف Highrise (ID)</th>
                      <th className="p-3">الكلمة المفتاحية في الشات</th>
                      <th className="p-3">رابط السلعة</th>
                      <th className="p-3 text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202038]">
                    {customEmotesList.map(item => (
                      <tr key={item.id} className="hover:bg-[#19192f] transition-all">
                        <td className="p-3 font-mono font-bold text-purple-300">#{item.id}</td>
                        <td className="p-3 font-bold text-white">{item.nameAr}</td>
                        <td className="p-3 font-mono text-gray-300">{item.emoteStringId}</td>
                        <td className="p-3">
                          {item.triggerWord ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                              {item.triggerWord}
                            </span>
                          ) : (
                            <span className="text-gray-500">لا يوجد (برقم فقط)</span>
                          )}
                        </td>
                        <td className="p-3">
                          <a
                            href={item.url || buildHighriseEmoteUrl(item.emoteStringId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 font-mono text-[11px]"
                          >
                            <span>رابط Highrise</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleTestEmote(item.id, item.emoteStringId)}
                              title="تشغيل للاعب في الغرفة 💃"
                              className="p-1.5 bg-[#222238] hover:bg-purple-600/30 text-purple-300 rounded-lg"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleOpenEditForEmote(item)}
                              title="تعديل"
                              className="p-1.5 bg-[#222238] hover:bg-indigo-600/30 text-indigo-300 rounded-lg"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCustomEmote(item.id)}
                              title="حذف"
                              className="p-1.5 bg-[#222238] hover:bg-rose-600/30 text-rose-400 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-[#10101c] border border-[#202036] rounded-xl p-8 text-center space-y-2">
                <Zap className="w-8 h-8 text-gray-500 mx-auto" />
                <p className="text-sm font-bold text-white">لا توجد رقصات مخصصة يدوياً حتى الآن</p>
                <p className="text-xs text-gray-400">
                  يمكنك تخصيص أي رقم أو كلمة شات برابط رقصة من متجر Highrise بنقرة واحدة.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: EMOTE LIMIT CONFIGURATION */}
      {activeSection === 'limit' && (
        <div className="bg-[#131322] border border-[#232338] rounded-2xl p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              نظام الحد من الرقصات والرسائل التنبيهية
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              يمنع البوت من محاولة إرقاص اللاعبين بأرقام وهمية أو تتجاوز حداً معيناً (مثلاً 120)، مع إرسال رسالة توضيحية فورية للاعب في الشات.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Toggle & Max Number */}
            <div className="bg-[#17172a] border border-[#282844] rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-white block">تفعيل الحد الأقصى للرقصات</span>
                  <span className="text-xs text-gray-400">
                    عند التفعيل، لن يستجيب البوت لأي رقم رقصة يتجاوز هذا الحد.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={limitConfig.enabled}
                    onChange={(e) => {
                      const updated = { ...limitConfig, enabled: e.target.checked };
                      setLimitConfig(updated);
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-[#222238]">
                <label className="text-xs font-bold text-gray-300 block">
                  الحد الأقصى لأرقام الرقصات المسموحة (Max Emote Number):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={limitConfig.maxLimit}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10) || 120;
                      setLimitConfig(prev => ({ ...prev, maxLimit: val }));
                    }}
                    className="w-32 bg-[#0e0e18] border border-[#2d2d48] rounded-xl px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-purple-500"
                  />
                  <span className="text-xs text-gray-400">
                    (النطاق المسموح للترقيص: من 1 إلى {limitConfig.maxLimit})
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Alert Message */}
            <div className="bg-[#17172a] border border-[#282844] rounded-xl p-4 space-y-3">
              <label className="text-sm font-bold text-white block">
                رسالة التنبيه عند تجاوز الحد الأقصى:
              </label>
              <textarea
                rows={3}
                value={limitConfig.limitMessage}
                onChange={(e) => setLimitConfig(prev => ({ ...prev, limitMessage: e.target.value }))}
                placeholder="⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!"
                className="w-full bg-[#0e0e18] border border-[#2d2d48] rounded-xl p-3 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none"
              />
              <div className="text-[11px] text-gray-400 space-y-1">
                <p>💡 <span className="text-purple-300 font-semibold">المتغيرات المدعومة:</span></p>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-[#24243a] px-2 py-0.5 rounded text-[10px] text-purple-200 font-mono">{"{user}"} = اسم اللاعب</span>
                  <span className="bg-[#24243a] px-2 py-0.5 rounded text-[10px] text-purple-200 font-mono">{"{max}"} = الحد الأقصى ({limitConfig.maxLimit})</span>
                  <span className="bg-[#24243a] px-2 py-0.5 rounded text-[10px] text-purple-200 font-mono">{"{num}"} = الرقم المطلوب</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#222238]">
            <button
              onClick={() => handleSaveAll()}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>حفظ إعدادات الحد الأقصى</span>
            </button>
          </div>
        </div>
      )}

      {/* SECTION 4: BOT PERMANENT DANCE 24/7 */}
      {activeSection === 'permanent' && (
        <div className="bg-[#131322] border border-[#232338] rounded-2xl p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Repeat className="w-5 h-5 text-amber-400 animate-spin" />
              إعدادات رقصة البوت الدائمة 24/7 (Never-Ending Loop)
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              تضمن بقاء البوت يرقص باستمرار داخل الغرفة دون توقف مع إعادة بث الحزمة دورياً حتى لا تنقطع الرقصة أبداً.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#17172a] border border-[#282844] rounded-xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-white block">تفعيل رقصة البوت الدائمة</span>
                  <span className="text-xs text-gray-400">البوت سيرقص فور دخوله الغرفة وبشكل مستمر</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permanentDanceConfig.enabled}
                    onChange={(e) => {
                      setPermanentDanceConfig(prev => ({ ...prev, enabled: e.target.checked }));
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-[#222238]">
                <label className="text-xs font-bold text-gray-300 block">
                  معرّف الرقصة الدائمة (Emote ID / Link):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={permanentDanceConfig.emoteStringId}
                    onChange={(e) => {
                      const extracted = extractEmoteIdFromInput(e.target.value) || e.target.value.trim();
                      setPermanentDanceConfig(prev => ({ ...prev, emoteStringId: extracted }));
                    }}
                    placeholder="dance-duckwalk أو رابط من Highrise"
                    className="flex-1 bg-[#0e0e18] border border-[#2d2d48] rounded-xl px-3 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                  <button
                    onClick={() => handleTestEmote(permanentDanceConfig.emoteStringId, permanentDanceConfig.emoteStringId)}
                    className="px-3 py-2 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 rounded-xl text-xs font-bold transition-all whitespace-nowrap"
                  >
                    تجربة ▶️
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#17172a] border border-[#282844] rounded-xl p-4 space-y-4">
              <div>
                <span className="text-sm font-bold text-white block">معدل التجديد ودورة اكتمال الرقصة (بالثواني)</span>
                <span className="text-xs text-gray-400">
                  الفترة الزمنية بين كل دورة رقص لضمان اكتمال حركة الرقصة 100% بدون انقطاع أو قص مفاجئ للحركة (الموصى به 11 إلى 12.5 ثانية للرقصات الكاملة).
                </span>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.5"
                  min="4"
                  max="20"
                  value={permanentDanceConfig.intervalSeconds || 12.0}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 12.0;
                    setPermanentDanceConfig(prev => ({ ...prev, intervalSeconds: val }));
                  }}
                  className="w-28 bg-[#0e0e18] border border-[#2d2d48] rounded-xl px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <span className="text-xs text-gray-400">ثواني بين كل تجديد</span>
              </div>

              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 text-[11px] text-emerald-200">
                ✨ <span className="font-bold">تحسين الحركة:</span> يقوم النظام بحساب مدة دورة الرقصة الحقيقية تلقائياً ليؤدي البوت كامل الحركات حتى نهايتها بسلاسة تامة قبل إعادة الدورة.
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#222238]">
            <button
              onClick={() => handleSaveAll()}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>حفظ وتطبيق رقصة البوت الدائمة</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT CUSTOM EMOTE BY URL OR ID */}
      {isEditingCustom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#151526] border border-purple-500/30 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200" dir="rtl">
            <div className="bg-gradient-to-r from-purple-900/40 to-indigo-900/40 border-b border-purple-500/20 p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-500/20 text-purple-300 rounded-xl">
                  <Music className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">إضافة / تخصيص رقصة برابط</h3>
                  <p className="text-xs text-gray-400">اربط أي رابط رقصة من Highrise مع رقم أو كلمة مفتاحية</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditingCustom(false)}
                className="text-gray-400 hover:text-white text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCustomEmote} className="p-5 space-y-4">
              {customFormError && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{customFormError}</span>
                </div>
              )}

              {/* Number and Trigger Word */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-300">
                    رقم الرقصة <span className="text-rose-400">*</span>:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    required
                    value={customFormNumber}
                    onChange={(e) => setCustomFormNumber(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl px-3 py-2 text-sm text-white font-mono font-bold focus:outline-none focus:border-purple-500"
                    placeholder="مثال: 1 أو 99 أو 125"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-300">
                    الكلمة المفتاحية في الشات (اختياري):
                  </label>
                  <input
                    type="text"
                    value={customFormTriggerWord}
                    onChange={(e) => setCustomFormTriggerWord(e.target.value)}
                    className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                    placeholder="مثال: شبح أو دبكة أو ghost"
                  />
                </div>
              </div>

              {/* URL or Item ID */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-300">
                  رابط الرقصة في Highrise أو الـ ID <span className="text-rose-400">*</span>:
                </label>
                <input
                  type="text"
                  required
                  value={customFormUrlOrId}
                  onChange={(e) => setCustomFormUrlOrId(e.target.value)}
                  className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl px-3 py-2 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-purple-500"
                  placeholder="https://high.rs/item?id=emote-ghost-idle&type=emote"
                />
                <p className="text-[11px] text-gray-400">
                  💡 يمكنك لصق الرابط كاملاً مثل <span className="font-mono text-purple-300">https://high.rs/item?id=...</span> وسيتم استخراج المعرف فوراً.
                </p>
              </div>

              {/* Detected Emote Preview */}
              {customFormUrlOrId && (
                <div className="bg-[#0f0f1c] border border-purple-500/20 rounded-xl p-3 flex items-center justify-between">
                  <div className="text-xs">
                    <span className="text-gray-400 block font-medium">المعرّف المستخرج (Emote String ID):</span>
                    <span className="text-purple-300 font-mono font-bold">
                      {extractEmoteIdFromInput(customFormUrlOrId) || 'جاري الفحص...'}
                    </span>
                  </div>
                  {extractEmoteIdFromInput(customFormUrlOrId) && (
                    <button
                      type="button"
                      onClick={() => handleTestEmote(customFormNumber, extractEmoteIdFromInput(customFormUrlOrId) || undefined)}
                      className="px-3 py-1.5 bg-purple-600/30 text-purple-200 hover:bg-purple-600 rounded-lg text-xs font-bold transition-all"
                    >
                      تجربة سريعة ▶️
                    </button>
                  )}
                </div>
              )}

              {/* Arabic Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-300">
                  اسم الرقصة بالعربية:
                </label>
                <input
                  type="text"
                  value={customFormNameAr}
                  onChange={(e) => setCustomFormNameAr(e.target.value)}
                  className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  placeholder="مثال: رقصة الشبح الطائر 👻"
                />
              </div>

              {/* Category Selection */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-300">التصنيف:</label>
                <select
                  value={customFormCategory}
                  onChange={(e: any) => setCustomFormCategory(e.target.value)}
                  className="w-full bg-[#0d0d17] border border-[#2a2a44] rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="dance">رقصات واستعراضات 💃</option>
                  <option value="action">حركات وتصفيق 👏</option>
                  <option value="pose">وضعيات تصوير 📸</option>
                  <option value="expression">مشاعر وانفعالات 😂</option>
                  <option value="targeted">حركات ثنائية (عناق وقبلة) 🫂</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#232338]">
                <button
                  type="button"
                  onClick={() => setIsEditingCustom(false)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs font-bold transition-all"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-purple-600/30 transition-all flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ ومزامنة الرقصة فوراً</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
