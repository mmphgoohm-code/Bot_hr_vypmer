import React, { useState, useEffect, useMemo } from 'react';
import { 
  Shirt, 
  Sparkles, 
  Search, 
  Plus, 
  Trash2, 
  ExternalLink, 
  Check, 
  Copy, 
  Filter, 
  CheckCircle2, 
  Layers, 
  Crown, 
  BookmarkCheck, 
  RefreshCw, 
  Info,
  Sliders,
  Tag,
  Eye,
  ShoppingBag,
  Zap,
  ArrowUpDown,
  Sparkle
} from 'lucide-react';
import { ALL_OUTFIT_PRESETS, OutfitPreset, extractHighriseItemId, convertCustomOutfitToPreset, getItemCategoryAr } from '../data/outfits';
import { BotConfig } from '../types';

interface OutfitsGuideTabProps {
  config: BotConfig;
  onSaveConfig?: (updatedConfig: BotConfig) => void;
  onSendAction: (command: string, payload: any) => void;
  botName: string;
  botId?: string;
  isBotRunning?: boolean;
}

export const OutfitsGuideTab: React.FC<OutfitsGuideTabProps> = ({
  config,
  onSendAction,
  botName,
  botId,
  isBotRunning = false
}) => {
  const [customSavedPresets, setCustomSavedPresets] = useState<OutfitPreset[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);
  const [activeWearingId, setActiveWearingId] = useState<string | null>(null);

  // Add Custom Outfit Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formNum, setFormNum] = useState<number>(78);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formItemInput, setFormItemInput] = useState('');
  const [formItemsList, setFormItemsList] = useState<string[]>(['body-flesh']);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Fetch Custom Outfits from server
  const fetchCustomOutfits = async () => {
    try {
      const res = await fetch('/api/custom-outfits');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const converted = data.map(convertCustomOutfitToPreset);
          setCustomSavedPresets(converted);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchCustomOutfits();
    const interval = setInterval(fetchCustomOutfits, 4000);
    return () => clearInterval(interval);
  }, []);

  // Compute Next Available Outfit Number
  const nextAvailableNumber = useMemo(() => {
    let maxNum = ALL_OUTFIT_PRESETS.length;
    customSavedPresets.forEach(p => {
      if (p.num && p.num > maxNum) {
        maxNum = p.num;
      }
    });
    return maxNum + 1;
  }, [customSavedPresets]);

  // Combined Catalog of All Outfits (Built-in + Custom Saved)
  const combinedOutfits: OutfitPreset[] = useMemo(() => {
    return [...ALL_OUTFIT_PRESETS, ...customSavedPresets];
  }, [customSavedPresets]);

  // Filter and Search Logic
  const filteredOutfits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedOutfits.filter(outfit => {
      // Category Filter
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'custom' && !outfit.isCustom) return false;
        if (selectedCategory !== 'custom' && outfit.category !== selectedCategory) return false;
      }

      // Search Query
      if (!q) return true;
      const numMatch = outfit.num !== undefined && String(outfit.num).includes(q);
      const nameMatch = outfit.name.toLowerCase().includes(q);
      const descMatch = outfit.description.toLowerCase().includes(q);
      const itemMatch = outfit.items.some(item => 
        item.id.toLowerCase().includes(q) || 
        item.nameAr.toLowerCase().includes(q) || 
        item.category.toLowerCase().includes(q)
      );

      return numMatch || nameMatch || descMatch || itemMatch;
    });
  }, [combinedOutfits, searchQuery, selectedCategory]);

  // Copy chat command helper
  const handleCopyCommand = (outfit: OutfitPreset) => {
    const commandText = outfit.num ? `لبس طقم ${outfit.num}` : `لبس ${outfit.name}`;
    navigator.clipboard.writeText(commandText).then(() => {
      setCopiedId(outfit.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  // Equip outfit to running bot
  const handleEquipOutfit = (outfit: OutfitPreset) => {
    const itemIds = outfit.items.map(i => i.id);
    setActiveWearingId(outfit.id);

    setStatusMessage({
      text: `⚡ جاري إرسال أمر ارتداء (${outfit.name}) #${outfit.num || ''} للبوت في Highrise...`,
      type: 'info'
    });

    onSendAction('equip_preset_outfit', {
      itemIds: itemIds,
      isSinglePiece: false
    });

    setTimeout(() => {
      setStatusMessage({
        text: `✨ تم تطبيق طقم (${outfit.name}) #${outfit.num || ''} بنجاح على البوت!`,
        type: 'success'
      });
      setActiveWearingId(null);
    }, 1200);
  };

  // Delete Custom Outfit
  const handleDeleteCustomOutfit = async (presetId: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف الطقم المحفوظ "${name}" نهائياً من الموقع وقاعدة بيانات جميع البوتات؟`)) return;
    try {
      const res = await fetch(`/api/custom-outfits/${presetId}`, { method: 'DELETE' });
      if (res.ok) {
        setStatusMessage({ text: `✨ تم حذف الطقم (${name}) بنجاح من جميع البوتات`, type: 'success' });
        fetchCustomOutfits();
      } else {
        setStatusMessage({ text: `⚠️ فشل حذف الطقم من السيرفر`, type: 'error' });
      }
    } catch (e) {
      setStatusMessage({ text: `⚠️ حدث خطأ في الاتصال بالسيرفر`, type: 'error' });
    }
  };

  // Open Modal and Pre-populate Form
  const handleOpenAddModal = () => {
    setFormNum(nextAvailableNumber);
    setFormName('');
    setFormDescription('');
    setFormItemInput('');
    setFormItemsList(['body-flesh']);
    setFormError('');
    setIsAddModalOpen(true);
  };

  // Snap current bot equipped items into form
  const handleSnapCurrentBotOutfit = () => {
    const equipped = config.equippedItemIds || [];
    if (equipped.length === 0) {
      setFormError('البوت لا يرتدي أي قطع مسجلة حالياً!');
      return;
    }
    const cleanList = Array.from(new Set(['body-flesh', ...equipped]));
    setFormItemsList(cleanList);
    setFormError('');
    setStatusMessage({ text: `📸 تم سحب (${cleanList.length}) قطعة ملبوسة حالياً على البوت إلى النموذج!`, type: 'info' });
  };

  // Add Item to Form list
  const handleAddItemToForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formItemInput.trim()) return;

    // Handle multiline or comma separated inputs
    const tokens = formItemInput.split(/[\n, ]+/).filter(t => t.trim().length > 0);
    const addedIds: string[] = [];

    tokens.forEach(tok => {
      const id = extractHighriseItemId(tok);
      if (id && !formItemsList.includes(id)) {
        addedIds.push(id);
      }
    });

    if (addedIds.length > 0) {
      setFormItemsList(prev => [...prev, ...addedIds]);
      setFormItemInput('');
      setFormError('');
    } else {
      setFormError('يرجى التأكد من كتابة معرّف قطعة صالح أو رابط من Highrise');
    }
  };

  // Remove Item from Form list
  const handleRemoveItemFromForm = (itemId: string) => {
    if (itemId === 'body-flesh') {
      setFormError('بشرة البوت (body-flesh) ضرورية للأساس.');
      return;
    }
    setFormItemsList(prev => prev.filter(id => id !== itemId));
  };

  // Save New Custom Outfit to Server
  const handleSaveCustomOutfit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('يرجى إدخال اسم الطقم');
      return;
    }
    if (formItemsList.length === 0) {
      setFormError('يرجى إضافة قطعة واحدة على الأقل');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      const res = await fetch('/api/custom-outfits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          num: formNum,
          name: formName.trim(),
          description: formDescription.trim() || `طقم مخصص #${formNum} تم حفظه لجميع البوتات`,
          itemIds: formItemsList,
          createdBy: 'لوحة التحكم'
        })
      });

      if (res.ok) {
        const saved = await res.json();
        setIsAddModalOpen(false);
        setStatusMessage({
          text: `🎉 تم حفظ طقم "${formName}" برقم #${formNum} وتعميمه على جميع البوتات بنجاح!`,
          type: 'success'
        });
        fetchCustomOutfits();
      } else {
        const errData = await res.json().catch(() => ({}));
        setFormError(errData.error || 'فشل حفظ الطقم في السيرفر');
      }
    } catch (err) {
      setFormError('خطأ في الاتصال بالخادم أثناء حفظ الطقم');
    } finally {
      setIsSaving(false);
    }
  };

  const categoriesList = [
    { id: 'all', label: 'كل الأطقم', count: combinedOutfits.length },
    { id: 'men', label: 'رجالي 👔', count: combinedOutfits.filter(o => o.category === 'men').length },
    { id: 'women', label: 'نسائي 👗', count: combinedOutfits.filter(o => o.category === 'women').length },
    { id: 'formal', label: 'رسمي وملكي 👑', count: combinedOutfits.filter(o => o.category === 'formal').length },
    { id: 'casual', label: 'كاجوال وستريت 🧢', count: combinedOutfits.filter(o => o.category === 'casual').length },
    { id: 'fantasy', label: 'خيالي وسايبر 🤖', count: combinedOutfits.filter(o => o.category === 'fantasy').length },
    { id: 'custom', label: 'أطقم مخصصة ومستضافة ⭐', count: customSavedPresets.length }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-[#141420] border border-[#27273a] rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
                <Shirt className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
                  <span>دليل أطقم وملابس Highrise لجميع البوتات</span>
                  <span className="bg-purple-500/20 text-purple-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-purple-500/30">
                    {combinedOutfits.length} طقم مرقّم
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                  أطقم أزياء مرقمة موحدة وشاملة لجميع البوتات، مع إمكانية التبديل والحفظ المباشر من الشات أو الموقع.
                </p>
              </div>
            </div>

            {/* Room Owner Instructions Pill */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5 text-xs text-amber-300 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>صلاحية المالك فقط 👑:</strong> اكتب في شات الغرفة <span className="font-mono bg-amber-950/60 px-1.5 py-0.5 rounded text-amber-200">لبس طقم 4</span> أو <span className="font-mono bg-amber-950/60 px-1.5 py-0.5 rounded text-amber-200">طقم 4</span> لارتداء الطقم فوراً.
                </span>
              </div>

              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-1.5 text-xs text-emerald-300 flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>حفظ عالمي من الشات:</strong> اكتب <span className="font-mono bg-emerald-950/60 px-1.5 py-0.5 rounded text-emerald-200">احفظ طقم [اسم]</span> لحفظ لبس البوت ونشره لكل البوتات.
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleOpenAddModal}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg shadow-purple-600/30 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة طقم جديد للدليل</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notification Banner */}
      {statusMessage && (
        <div className={`p-4 rounded-xl text-xs font-medium flex items-center justify-between gap-3 transition-all ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' 
            : statusMessage.type === 'error'
            ? 'bg-red-500/10 border border-red-500/30 text-red-300'
            : 'bg-purple-500/10 border border-purple-500/30 text-purple-300'
        }`}>
          <div className="flex items-center gap-2.5">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : statusMessage.type === 'error' ? (
              <Info className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <RefreshCw className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button 
            onClick={() => setStatusMessage(null)}
            className="text-gray-400 hover:text-white text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Search, Categories and Filters */}
      <div className="bg-[#141420] border border-[#27273a] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم الطقم (مثال: 4)، اسم الطقم، اسم القطعة، أو معرّف Highrise..."
              className="w-full bg-[#0d0d15] border border-[#27273a] rounded-xl pr-10 pl-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white text-xs"
              >
                مسح
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categoriesList.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                    : 'bg-[#0d0d15] text-gray-400 hover:text-white hover:bg-[#1f1f2e] border border-[#27273a]'
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-purple-800 text-purple-200' : 'bg-gray-800 text-gray-400'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Outfits Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredOutfits.map((outfit) => {
          const isCopied = copiedId === outfit.id;
          const isWearing = activeWearingId === outfit.id;

          return (
            <div
              key={outfit.id}
              className={`bg-[#141420] border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:border-purple-500/50 hover:shadow-lg ${
                outfit.isCustom 
                  ? 'border-emerald-500/30 bg-gradient-to-b from-[#141420] to-[#101b17]' 
                  : 'border-[#27273a]'
              }`}
            >
              {/* Header: Number Badge + Title + Custom Tag */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Big Prominent Number Badge */}
                    <div className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-black text-sm shadow-md shrink-0 ${
                      outfit.isCustom
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-emerald-900/30'
                        : 'bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-purple-900/30'
                    }`}>
                      <span className="text-[10px] opacity-75 leading-none">طقم</span>
                      <span className="text-base leading-none mt-0.5">#{outfit.num || '?'}</span>
                    </div>

                    <div>
                      <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2 flex-wrap">
                        <span>{outfit.name}</span>
                        {outfit.isCustom && (
                          <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1">
                            <BookmarkCheck className="w-3 h-3" /> مخصص
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-gray-400 line-clamp-2 mt-0.5 leading-relaxed">
                        {outfit.description}
                      </p>
                    </div>
                  </div>

                  {outfit.isCustom && (
                    <button
                      onClick={() => handleDeleteCustomOutfit(outfit.id, outfit.name)}
                      className="text-gray-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                      title="حذف هذا الطقم المخصص"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Clothing Items Chips List */}
                <div className="space-y-1.5 pt-1 border-t border-[#222234]">
                  <div className="flex items-center justify-between text-[11px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-purple-400" />
                      <span>قطع الطقم ({outfit.items.length}):</span>
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">انقر لعرض القطعة</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                    {outfit.items.map((item, idx) => (
                      <a
                        key={item.id + '_' + idx}
                        href={item.url || `https://high.rs/item?id=${item.id}&type=clothing`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-[#0e0e17] hover:bg-[#1a1a2e] text-gray-300 hover:text-purple-300 text-[11px] px-2.5 py-1 rounded-lg border border-[#27273a] hover:border-purple-500/40 transition-all flex items-center gap-1.5 group"
                        title={`معرّف القطعة: ${item.id}`}
                      >
                        <span className="text-gray-400 text-[10px]">{item.category}:</span>
                        <span className="font-medium">{item.nameAr.replace(/^[^(]+\(([^)]+)\)$/, '$1')}</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-purple-400" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Actions Bar */}
              <div className="space-y-2 pt-2 border-t border-[#222234]">
                <div className="grid grid-cols-2 gap-2">
                  {/* Wear Button */}
                  <button
                    onClick={() => handleEquipOutfit(outfit)}
                    disabled={isWearing}
                    className="bg-purple-600 hover:bg-purple-500 active:scale-95 disabled:opacity-50 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-md shadow-purple-600/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    {isWearing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                    )}
                    <span>ارتداء على البوت</span>
                  </button>

                  {/* Copy Chat Command Button */}
                  <button
                    onClick={() => handleCopyCommand(outfit)}
                    className={`text-xs font-bold py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isCopied
                        ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#0d0d15] hover:bg-[#1c1c2b] border-[#2b2b3f] text-gray-300 hover:text-white'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>تم النسخ ✅</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-gray-400" />
                        <span>أمر الشات ({outfit.num ? `لبس طقم ${outfit.num}` : 'لبس'})</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-center text-[10px] text-gray-500">
                  <span>أمر الشات للمالك: </span>
                  <code className="bg-[#0b0b12] text-purple-300 px-1.5 py-0.5 rounded border border-[#222234] font-mono">
                    {outfit.num ? `لبس طقم ${outfit.num}` : `لبس ${outfit.name}`}
                  </code>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredOutfits.length === 0 && (
        <div className="bg-[#141420] border border-[#27273a] rounded-2xl p-10 text-center space-y-3">
          <Shirt className="w-10 h-10 text-gray-500 mx-auto" />
          <h3 className="font-bold text-white text-base">لم يتم العثور على أطقم مطابقة</h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto">
            لا توجد أطقم تطابق نص البحث "{searchQuery}". جرب البحث برقم الطقم أو تفقد تصنيف آخر.
          </p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
            className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-4 py-2 rounded-xl font-bold transition-all"
          >
            إعادة تعيين الفلاتر
          </button>
        </div>
      )}

      {/* Add Custom Outfit Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#141420] border border-[#2b2b3f] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#252538] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center">
                  <Shirt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">إضافة طقم جديد لدليل البوتات</h3>
                  <p className="text-xs text-gray-400">سيتم حفظ الطقم وتعميمه كطقم أساسي لجميع البوتات</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-white text-lg p-1"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs p-3 rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveCustomOutfit} className="space-y-4">
              {/* Outfit Number and Name */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1 space-y-1">
                  <label className="text-xs font-semibold text-gray-300">رقم الطقم:</label>
                  <input
                    type="number"
                    min="1"
                    value={formNum}
                    onChange={(e) => setFormNum(parseInt(e.target.value, 10) || nextAvailableNumber)}
                    className="w-full bg-[#0d0d15] border border-[#27273a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 font-bold"
                    required
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-gray-300">اسم الطقم (بالعربية):</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="مثال: طقم البدلة السوداء الفاخر"
                    className="w-full bg-[#0d0d15] border border-[#27273a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-300">الوصف (اختياري):</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="وصف مختصر لمظهر وقطع الطقم..."
                  className="w-full bg-[#0d0d15] border border-[#27273a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Snap Button Helper */}
              <div className="bg-[#191928] border border-[#2a2a40] p-3 rounded-xl flex items-center justify-between gap-3">
                <div className="text-xs text-gray-300">
                  <strong>نسخ مظهر البوت الحالي:</strong> سحب القطع الملبوسة على ({botName}) الآن
                </div>
                <button
                  type="button"
                  onClick={handleSnapCurrentBotOutfit}
                  className="bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 text-xs px-3 py-1.5 rounded-lg transition-all font-semibold shrink-0 cursor-pointer"
                >
                  📸 سحب القطع الحالية
                </button>
              </div>

              {/* Add Individual Item URLs / IDs */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-300">إضافة قطع ملابس (رابط أو معرّف Highrise):</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formItemInput}
                    onChange={(e) => setFormItemInput(e.target.value)}
                    placeholder="https://high.rs/item?id=shirt-n_hmjacketred&type=clothing"
                    className="flex-1 bg-[#0d0d15] border border-[#27273a] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 dir-ltr"
                  />
                  <button
                    type="button"
                    onClick={handleAddItemToForm}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-4 py-2 rounded-xl font-bold transition-all shrink-0 cursor-pointer"
                  >
                    إضافة القطعة
                  </button>
                </div>
              </div>

              {/* Current Items List in Form */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-gray-400 flex items-center justify-between">
                  <span>القطع المضافة ({formItemsList.length}):</span>
                  <span className="text-[10px] text-gray-500">انقر على ✕ لإزالة قطعة</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 bg-[#0d0d15] rounded-xl border border-[#222234]">
                  {formItemsList.map((id) => (
                    <span
                      key={id}
                      className="bg-[#181826] text-gray-200 text-xs px-2.5 py-1 rounded-lg border border-[#2e2e46] flex items-center gap-1.5"
                    >
                      <span className="text-[10px] text-purple-300">{getItemCategoryAr(id)}:</span>
                      <span className="font-mono text-[11px] dir-ltr">{id}</span>
                      {id !== 'body-flesh' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemFromForm(id)}
                          className="text-gray-400 hover:text-red-400 text-xs font-bold pr-1"
                        >
                          ✕
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#252538]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-xs text-gray-400 hover:text-white px-4 py-2.5 rounded-xl border border-[#27273a] hover:bg-[#1f1f2e] transition-all cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-purple-600/30 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? 'جاري الحفظ...' : `حفظ الطقم برقم #${formNum}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
