import React, { useState, useEffect } from 'react';
import { Palette, Sparkles, Check, RefreshCw, Zap, User, Flame, Eye, Smile } from 'lucide-react';
import { BotConfig } from '../types';

interface ColorOption {
  id: number;
  nameAr: string;
  colorHex: string;
}

export const SKIN_PALETTES: ColorOption[] = [
  { id: 12, nameAr: 'صفراء / ذهبية 🟡', colorHex: '#ffd166' },
  { id: 0, nameAr: 'بشرة فاتحة طبيعية', colorHex: '#fcd5ce' },
  { id: 1, nameAr: 'بيج دافئ', colorHex: '#f8edeb' },
  { id: 2, nameAr: 'حنطي شمس', colorHex: '#e0a96d' },
  { id: 3, nameAr: 'سمراء برونزية', colorHex: '#a06a38' },
  { id: 4, nameAr: 'داكنة جداً', colorHex: '#52341d' },
  { id: 5, nameAr: 'شوكولاتة دافئة', colorHex: '#6f4e37' },
  { id: 6, nameAr: 'وردية خفيفة', colorHex: '#ffccd5' },
  { id: 8, nameAr: 'فضائية خضراء', colorHex: '#a8e6cf' },
  { id: 9, nameAr: 'خيالية زرقاء', colorHex: '#a0c4ff' },
  { id: 10, nameAr: 'بنفسجية سحرية', colorHex: '#c8b6ff' },
  { id: 11, nameAr: 'بيضاء ثلجية', colorHex: '#f0f3f4' },
];

export const HAIR_PALETTES: ColorOption[] = [
  { id: 0, nameAr: 'أسود فاحم', colorHex: '#1a1a1a' },
  { id: 1, nameAr: 'بني داكن', colorHex: '#4a2c11' },
  { id: 2, nameAr: 'بني كستنائي', colorHex: '#8d5524' },
  { id: 3, nameAr: 'أشقر ذهبي', colorHex: '#e6c875' },
  { id: 4, nameAr: 'بلاتيني ثلجي', colorHex: '#e2e8f0' },
  { id: 5, nameAr: 'أحمر ناري', colorHex: '#c0392b' },
  { id: 6, nameAr: 'وردي زاهي', colorHex: '#ff69b4' },
  { id: 7, nameAr: 'بنفسجي ملكي', colorHex: '#8e44ad' },
  { id: 8, nameAr: 'أزرق سماوي', colorHex: '#3498db' },
  { id: 9, nameAr: 'أزرق كحلي', colorHex: '#1b365d' },
  { id: 10, nameAr: 'أخضر نعناعي', colorHex: '#2ecc71' },
  { id: 11, nameAr: 'رمادي فضي', colorHex: '#95a5a6' },
  { id: 12, nameAr: 'برتقالي', colorHex: '#e67e22' },
  { id: 14, nameAr: 'أبيض ناصع', colorHex: '#ffffff' },
];

export const EYEBROW_PALETTES: ColorOption[] = [
  { id: 0, nameAr: 'أسود', colorHex: '#1a1a1a' },
  { id: 1, nameAr: 'بني داكن', colorHex: '#4a2c11' },
  { id: 2, nameAr: 'بني فاتح', colorHex: '#8d5524' },
  { id: 3, nameAr: 'أشقر', colorHex: '#e6c875' },
  { id: 4, nameAr: 'رمادي', colorHex: '#95a5a6' },
  { id: 5, nameAr: 'أحمر', colorHex: '#c0392b' },
  { id: 6, nameAr: 'بنفسجي', colorHex: '#8e44ad' },
  { id: 7, nameAr: 'أزرق', colorHex: '#3498db' },
  { id: 8, nameAr: 'أخضر', colorHex: '#2ecc71' },
  { id: 9, nameAr: 'وردي', colorHex: '#ff69b4' },
  { id: 10, nameAr: 'أبيض', colorHex: '#ffffff' },
];

export const EYE_PALETTES: ColorOption[] = [
  { id: 0, nameAr: 'بني كلاسيكي', colorHex: '#5d4037' },
  { id: 1, nameAr: 'أزرق بحري', colorHex: '#1976d2' },
  { id: 2, nameAr: 'أخضر زمردي', colorHex: '#388e3c' },
  { id: 3, nameAr: 'عسلي دافئ', colorHex: '#d4a373' },
  { id: 4, nameAr: 'رمادي فضي', colorHex: '#90a4ae' },
  { id: 5, nameAr: 'بنفسجي غامق', colorHex: '#6a1b9a' },
  { id: 6, nameAr: 'أحمر قرمزي', colorHex: '#c62828' },
  { id: 7, nameAr: 'أسود فاحم', colorHex: '#1a1a1a' },
  { id: 8, nameAr: 'وردي سحري', colorHex: '#ec407a' },
  { id: 9, nameAr: 'سماوي فاتح', colorHex: '#4fc3f7' },
  { id: 10, nameAr: 'كهرماني متوهج', colorHex: '#ff9800' },
  { id: 11, nameAr: 'أبيض لؤلؤي', colorHex: '#f5f5f5' },
];

export const MOUTH_PALETTES: ColorOption[] = [
  { id: 0, nameAr: 'وردي طبيعي', colorHex: '#e57373' },
  { id: 1, nameAr: 'نود دافئ', colorHex: '#d7a98c' },
  { id: 2, nameAr: 'خوخي ناعم', colorHex: '#ffb74d' },
  { id: 3, nameAr: 'أحمر قرمزي كلاسيكي', colorHex: '#d32f2f' },
  { id: 4, nameAr: 'توتي نبيذي', colorHex: '#880e4f' },
  { id: 5, nameAr: 'مرجاني مشرق', colorHex: '#ff7043' },
  { id: 6, nameAr: 'برقوقي داكن', colorHex: '#4a148c' },
  { id: 7, nameAr: 'شوكولاتة دافئة', colorHex: '#5d4037' },
  { id: 8, nameAr: 'بنفسجي غامق', colorHex: '#6a1b9a' },
  { id: 9, nameAr: 'أسود قوطي 🖤', colorHex: '#212121' },
  { id: 10, nameAr: 'فوشيا زاهي', colorHex: '#c2185b' },
  { id: 11, nameAr: 'مشمشي خفيف', colorHex: '#ffcc80' },
];

interface ColorCustomizerSectionProps {
  onSendAction: (command: string, payload: any) => void;
  botName: string;
  config?: BotConfig;
}

export const ColorCustomizerSection: React.FC<ColorCustomizerSectionProps> = ({
  onSendAction,
  botName,
  config
}) => {
  const [selectedSkin, setSelectedSkin] = useState<number>(config?.activeColorPalettes?.skin ?? 0);
  const [selectedHair, setSelectedHair] = useState<number>(config?.activeColorPalettes?.hair ?? 0);
  const [selectedEyebrow, setSelectedEyebrow] = useState<number>(config?.activeColorPalettes?.eyebrow ?? 0);
  const [selectedEye, setSelectedEye] = useState<number>(config?.activeColorPalettes?.eye ?? 0);
  const [selectedMouth, setSelectedMouth] = useState<number>(config?.activeColorPalettes?.mouth ?? 0);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'success' } | null>(null);

  useEffect(() => {
    if (config?.activeColorPalettes) {
      if (config.activeColorPalettes.skin !== undefined) setSelectedSkin(config.activeColorPalettes.skin);
      if (config.activeColorPalettes.hair !== undefined) setSelectedHair(config.activeColorPalettes.hair);
      if (config.activeColorPalettes.eyebrow !== undefined) setSelectedEyebrow(config.activeColorPalettes.eyebrow);
      if (config.activeColorPalettes.eye !== undefined) setSelectedEye(config.activeColorPalettes.eye);
      if (config.activeColorPalettes.mouth !== undefined) setSelectedMouth(config.activeColorPalettes.mouth);
    }
  }, [config]);

  const handleApplyColors = () => {
    setStatusMessage({
      text: `🎨 جاري تطبيق وتحديث ألوان للبشرة (#${selectedSkin}) والشعر (#${selectedHair}) والحواجب (#${selectedEyebrow}) والعيون (#${selectedEye}) والفم (#${selectedMouth}) للبوت...`,
      type: 'info'
    });

    onSendAction('customize_body_colors', {
      skinPalette: selectedSkin,
      hairPalette: selectedHair,
      eyebrowPalette: selectedEyebrow,
      eyePalette: selectedEye,
      mouthPalette: selectedMouth
    });

    setTimeout(() => {
      setStatusMessage({
        text: `✨ تم تطبيق تغير الألوان بنجاح على البوت!`,
        type: 'success'
      });
    }, 1200);
  };

  return (
    <div className="bg-[#181824] border border-[#2b2b40] rounded-2xl p-5 shadow-xl space-y-6">
      {/* Tool Title */}
      <div className="flex items-center justify-between border-b border-[#2a2a3e] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-pink-600 to-purple-600 rounded-xl text-white shadow-lg">
            <Palette className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              أداة مخصصة: اختيار وتغيير ألوان البوت 🎨✨
            </h3>
            <p className="text-xs text-gray-400">
              تحكم مستقل ودقيق في لون بشرة البوت، لون الشعر، الحواجب واللحية، العيون، والفم والشفاه في Highrise عبر الشات واللوحة
            </p>
          </div>
        </div>
        <button
          onClick={handleApplyColors}
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg hover:shadow-purple-500/20 transition-all active:scale-95"
        >
          <Zap className="w-4 h-4" />
          تطبيق الألوان فوراً
        </button>
      </div>

      {statusMessage && (
        <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-fadeIn ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300' 
            : 'bg-blue-950/60 border border-blue-800 text-blue-300'
        }`}>
          {statusMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-400" /> : <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />}
          {statusMessage.text}
        </div>
      )}

      {/* Grid of 5 Isolated Color Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        
        {/* 1. Skin Color Picker */}
        <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
              <User className="w-4 h-4 text-pink-400" />
              1. لون البشرة (Skin)
            </label>
            <span className="text-[10px] bg-pink-950/80 text-pink-300 border border-pink-800/60 px-2 py-0.5 rounded-full font-mono">
              Palette #{selectedSkin}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {SKIN_PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedSkin(p.id)}
                className={`flex items-center gap-2 p-1.5 rounded-lg text-xs transition-all border ${
                  selectedSkin === p.id
                    ? 'bg-pink-900/40 border-pink-500 text-white shadow-md'
                    : 'bg-[#181824] border-[#29293d] text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow"
                  style={{ backgroundColor: p.colorHex }}
                />
                <span className="truncate text-[11px] font-medium">{p.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Hair Color Picker */}
        <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-400" />
              2. لون الشعر (Hair)
            </label>
            <span className="text-[10px] bg-purple-950/80 text-purple-300 border border-purple-800/60 px-2 py-0.5 rounded-full font-mono">
              Palette #{selectedHair}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {HAIR_PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedHair(p.id)}
                className={`flex items-center gap-2 p-1.5 rounded-lg text-xs transition-all border ${
                  selectedHair === p.id
                    ? 'bg-purple-900/40 border-purple-500 text-white shadow-md'
                    : 'bg-[#181824] border-[#29293d] text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow"
                  style={{ backgroundColor: p.colorHex }}
                />
                <span className="truncate text-[11px] font-medium">{p.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Eyebrow & Beard Color Picker */}
        <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-400" />
              3. الحواجب واللحية (Beard)
            </label>
            <span className="text-[10px] bg-amber-950/80 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded-full font-mono">
              Palette #{selectedEyebrow}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {EYEBROW_PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedEyebrow(p.id)}
                className={`flex items-center gap-2 p-1.5 rounded-lg text-xs transition-all border ${
                  selectedEyebrow === p.id
                    ? 'bg-amber-900/40 border-amber-500 text-white shadow-md'
                    : 'bg-[#181824] border-[#29293d] text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow"
                  style={{ backgroundColor: p.colorHex }}
                />
                <span className="truncate text-[11px] font-medium">{p.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Eye Color Picker */}
        <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-cyan-400" />
              4. لون العيون (Eyes)
            </label>
            <span className="text-[10px] bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 px-2 py-0.5 rounded-full font-mono">
              Palette #{selectedEye}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {EYE_PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedEye(p.id)}
                className={`flex items-center gap-2 p-1.5 rounded-lg text-xs transition-all border ${
                  selectedEye === p.id
                    ? 'bg-cyan-900/40 border-cyan-500 text-white shadow-md'
                    : 'bg-[#181824] border-[#29293d] text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow"
                  style={{ backgroundColor: p.colorHex }}
                />
                <span className="truncate text-[11px] font-medium">{p.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5. Mouth Color Picker */}
        <div className="bg-[#12121c] border border-[#232338] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-200 flex items-center gap-1.5">
              <Smile className="w-4 h-4 text-rose-400" />
              5. لون الفم والشفاه (Mouth)
            </label>
            <span className="text-[10px] bg-rose-950/80 text-rose-300 border border-rose-800/60 px-2 py-0.5 rounded-full font-mono">
              Palette #{selectedMouth}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {MOUTH_PALETTES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedMouth(p.id)}
                className={`flex items-center gap-2 p-1.5 rounded-lg text-xs transition-all border ${
                  selectedMouth === p.id
                    ? 'bg-rose-900/40 border-rose-500 text-white shadow-md'
                    : 'bg-[#181824] border-[#29293d] text-gray-400 hover:text-white hover:border-gray-600'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0 shadow"
                  style={{ backgroundColor: p.colorHex }}
                />
                <span className="truncate text-[11px] font-medium">{p.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between bg-[#11111a] border border-[#232338] p-3 rounded-xl">
        <div className="text-xs text-gray-400 flex items-center gap-2 flex-wrap">
          <span>القيم المختارة:</span>
          <span className="text-pink-300 font-semibold">بشرة #{selectedSkin}</span> •
          <span className="text-purple-300 font-semibold">شعر #{selectedHair}</span> •
          <span className="text-amber-300 font-semibold">حواجب/لحية #{selectedEyebrow}</span> •
          <span className="text-cyan-300 font-semibold">عيون #{selectedEye}</span> •
          <span className="text-rose-300 font-semibold">فم/شفاه #{selectedMouth}</span>
        </div>

        <button
          onClick={handleApplyColors}
          className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-2 shadow transition-all active:scale-95"
        >
          <Zap className="w-4 h-4" />
          تطبيق التعديلات الآن
        </button>
      </div>
    </div>
  );
};
