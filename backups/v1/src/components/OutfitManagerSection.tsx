import React, { useState, useEffect } from 'react';
import { Shirt, ShoppingBag, Sparkles, CheckCircle2, ExternalLink, RefreshCw, Zap, Plus, Layers, Trash2, BookmarkCheck } from 'lucide-react';
import { ALL_OUTFIT_PRESETS, OutfitPreset, extractHighriseItemId, convertCustomOutfitToPreset } from '../data/outfits';
import { ColorCustomizerSection } from './ColorCustomizerSection';
import { BotConfig } from '../types';

interface OutfitManagerSectionProps {
  onSendAction: (command: string, payload: any) => void;
  botName: string;
  config?: BotConfig;
}

export const OutfitManagerSection: React.FC<OutfitManagerSectionProps> = ({
  onSendAction,
  botName,
  config
}) => {
  const [customSavedPresets, setCustomSavedPresets] = useState<OutfitPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ALL_OUTFIT_PRESETS[0].id);
  const [customItemUrl, setCustomItemUrl] = useState('');
  const [customItemsList, setCustomItemsList] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'success' } | null>(null);

  // Fetch custom outfits from server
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
    const interval = setInterval(fetchCustomOutfits, 3000);
    return () => clearInterval(interval);
  }, []);

  const allPresets: OutfitPreset[] = [...ALL_OUTFIT_PRESETS, ...customSavedPresets];

  const currentPreset: OutfitPreset = allPresets.find(p => p.id === selectedPresetId) || allPresets[0];
  const currentItems = currentPreset?.items || [];
  const currentIds = currentItems.map(item => item.id);

  const isCustomPreset = customSavedPresets.some(p => p.id === selectedPresetId);

  const handleDeleteCustomOutfit = async (presetId: string, name: string) => {
    if (!confirm(`هل أنت تأكد من إزالة الطقم المحفوظ "${name}" من الموقع والبوت؟`)) return;
    try {
      const res = await fetch(`/api/custom-outfits/${presetId}`, { method: 'DELETE' });
      if (res.ok) {
        setStatusMessage({ text: `✨ تم حذف الطقم (${name}) بنجاح`, type: 'success' });
        setSelectedPresetId(ALL_OUTFIT_PRESETS[0].id);
        fetchCustomOutfits();
      }
    } catch (e) {}
  };

  const handleEquipPreset = (itemIds: string[], setName: string) => {
    setStatusMessage({
      text: `⚡ جاري إرسال أوامر اللبس لتطبيق (${setName}) للبوت في Highrise عبر (!جرد ➔ !شراء ➔ !لبس)...`,
      type: 'info'
    });

    onSendAction('equip_preset_outfit', {
      itemIds: itemIds,
      isSinglePiece: false
    });

    setTimeout(() => {
      setStatusMessage({
        text: `✨ تم إرسال أمر لتشغيل (${setName}) بنجاح!`,
        type: 'success'
      });
    }, 1200);
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItemUrl.trim()) return;
    const extractedId = extractHighriseItemId(customItemUrl);
    if (extractedId && !customItemsList.includes(extractedId)) {
      setCustomItemsList(prev => [...prev, extractedId]);
      setCustomItemUrl('');
    }
  };

  const handleEquipCustomItem = (itemId: string, itemName?: string) => {
    setStatusMessage({
      text: `⚡ جاري ارتداء القطعة (${itemName || itemId}) ودمجها مع طقم الملابس الحالي للبوت...`,
      type: 'info'
    });
    onSendAction('equip_preset_outfit', {
      itemIds: [itemId],
      isSinglePiece: true
    });
    setTimeout(() => {
      setStatusMessage({
        text: `✨ تم ارتداء القطعة (${itemName || itemId}) ودمجها مع اللبس بنجاح بدون فقدان باقي القطع!`,
        type: 'success'
      });
    }, 1200);
  };

  return (
    <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#252538] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Shirt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <span>إدارة اللبس والأطقم المباشرة</span>
              <span className="bg-purple-500/20 text-purple-300 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-purple-500/30">
                {allPresets.length} أطقم ({customSavedPresets.length} مخصصة/مستضافة)
              </span>
            </h3>
            <p className="text-xs text-gray-400">
              تبديل ملابس وتجهيزات البوت ({botName}) تلقائياً مع مزامنة وحفظ الأطقم مباشرة عبر أمر الشات <span className="text-emerald-400 font-mono dir-ltr">"احفظ طقم 100:بدلة"</span>.
            </p>
          </div>
        </div>

        <button
          onClick={() => handleEquipPreset(currentIds, currentPreset.name)}
          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-purple-900/30 flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <Sparkles className="w-4 h-4 text-yellow-300 animate-spin" style={{ animationDuration: '3s' }} />
          <span>تطبيق الطقم كاملاً في اللعبة الآن</span>
        </button>
      </div>

      {/* Preset Selector Tabs */}
      <div className="flex flex-wrap gap-2 bg-[#12121c] p-2 rounded-xl border border-[#232338] max-h-48 overflow-y-auto">
        {allPresets.map((preset) => {
          const isSelected = preset.id === selectedPresetId;
          const isSavedCustom = customSavedPresets.some(cp => cp.id === preset.id);
          return (
            <button
              key={preset.id}
              onClick={() => setSelectedPresetId(preset.id)}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSelected
                  ? isSavedCustom ? 'bg-emerald-600 text-white shadow-md' : 'bg-purple-600 text-white shadow-md'
                  : isSavedCustom ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/60' : 'text-gray-400 hover:text-white hover:bg-[#1a1a2a]'
              }`}
            >
              {isSavedCustom && <BookmarkCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
              <span>{preset.name}</span>
              <span className="text-[10px] opacity-75">({preset.items.length})</span>
            </button>
          );
        })}
      </div>

      {/* Notification Banner */}
      {statusMessage && (
        <div className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2.5 transition-all ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' 
            : 'bg-purple-500/10 border border-purple-500/30 text-purple-300'
        }`}>
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <RefreshCw className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Preset Card */}
      <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1f1f33] pb-3">
          <div>
            <h4 className="font-bold text-sm text-purple-300 flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>{currentPreset.name}</span>
              {isCustomPreset && (
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1">
                  <BookmarkCheck className="w-3 h-3" /> طقم مستضاف ومحفوظ تلقائياً
                </span>
              )}
            </h4>
            <p className="text-xs text-gray-400 mt-0.5">{currentPreset.description}</p>
          </div>

          <div className="flex items-center gap-2">
            {isCustomPreset && (
              <button
                onClick={() => handleDeleteCustomOutfit(currentPreset.id, currentPreset.name)}
                className="text-xs bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white px-3 py-1.5 rounded-lg border border-red-500/30 flex items-center gap-1.5 transition-all"
                title="حذف هذا الطقم المحفوظ"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف الطقم</span>
              </button>
            )}
            <span className="text-[11px] text-gray-400 bg-[#1a1a2a] px-2.5 py-1 rounded-lg border border-[#2d2d48] inline-block">
              نظام الحماية: دمج عدم الفقدان فعال
            </span>
          </div>
        </div>

        {/* Item Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          {currentItems.map((item, index) => (
            <div key={item.id} className="bg-[#181826] border border-[#28283e] p-2.5 rounded-xl flex items-center justify-between gap-2 hover:border-purple-500/40 transition-all">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-gray-200 truncate flex items-center gap-1.5">
                  <span className="text-purple-400 text-[10px] bg-purple-500/10 px-1.5 py-0.2 rounded font-mono">#{index + 1}</span>
                  <span className="truncate">{item.nameAr}</span>
                </div>
                <div className="text-[10px] text-gray-400 font-mono truncate mt-0.5" title={item.id}>
                  {item.id}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleEquipCustomItem(item.id, item.nameAr)}
                  className="bg-[#28283e] hover:bg-purple-600 text-purple-300 hover:text-white p-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all"
                  title="دمج وارتداء هذه القطعة منفردة"
                >
                  <Zap className="w-3 h-3 text-yellow-400" />
                  <span>ارتداء</span>
                </button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 text-gray-400 hover:text-purple-300 hover:bg-purple-500/10 rounded-lg transition-all"
                  title="فتح الرابط في متجر Highrise"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Isolated Bot Color Customizer Tool */}
      <ColorCustomizerSection onSendAction={onSendAction} botName={botName} config={config} />

      {/* Add Custom Clothing Item Form */}
      <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
        <h4 className="font-bold text-xs text-gray-300 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-indigo-400" />
          <span>إضافة أو ارتداء قطع منفردة عبر رابط متجر Highrise:</span>
        </h4>

        <form onSubmit={handleAddCustomItem} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customItemUrl}
            onChange={(e) => setCustomItemUrl(e.target.value)}
            placeholder="ضع رابط القطعة مثل: https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing"
            className="flex-1 bg-[#1a1a2a] border border-[#2e2e48] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
          <button
            type="submit"
            className="bg-[#28283e] hover:bg-purple-600 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة للقائمة</span>
          </button>
        </form>

        {customItemsList.length > 0 && (
          <div className="space-y-2 pt-2">
            <span className="text-xs font-semibold text-gray-400">القطع المضافة حديثاً:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {customItemsList.map(id => (
                <div key={id} className="bg-[#181826] border border-[#28283e] p-2.5 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-mono text-purple-300 text-[11px] truncate max-w-[200px]">{id}</span>
                  <button
                    onClick={() => handleEquipCustomItem(id)}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" />
                    <span>دمج وارتداء</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
