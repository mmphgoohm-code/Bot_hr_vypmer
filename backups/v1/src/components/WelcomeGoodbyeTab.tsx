import React, { useState, useEffect } from 'react';
import { Sparkles, MessageSquare, Plus, Trash2, Clock, Palette, Check, Save, UserCheck, HeartHandshake, Eye, ArrowRight } from 'lucide-react';
import { BotConfig } from '../types';

interface WelcomeGoodbyeTabProps {
  config: BotConfig;
  onSaveConfig: (updatedConfig: BotConfig) => void;
  botName: string;
  onBackToOverview?: () => void;
}

const HEX_PALETTE = [
  '#3380FF', '#FF5733', '#33FF57', '#F39C12', '#9B59B6', '#E74C3C', '#1ABC9C',
  '#FFD700', '#FF1493', '#00FFFF', '#FF69B4', '#7B68EE', '#00FA9A', '#FFFFFF'
];

function renderHighriseMessage(text: string, defaultColor: string) {
  if (!text) return null;
  if (text.includes('<#') || text.includes('<color=')) {
    const regex = /<#([a-fA-F0-9]{6})>([^<]*)/g;
    const parts: { color: string; text: string }[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ color: defaultColor, text: text.slice(lastIndex, match.index) });
      }
      if (match[2]) {
        parts.push({ color: `#${match[1]}`, text: match[2] });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ color: defaultColor, text: text.slice(lastIndex) });
    }

    if (parts.length > 0) {
      return (
        <span>
          {parts.map((p, i) => (
            <span key={i} style={{ color: p.color }}>{p.text}</span>
          ))}
        </span>
      );
    }
  }
  return <span style={{ color: defaultColor }}>{text}</span>;
}

export const WelcomeGoodbyeTab: React.FC<WelcomeGoodbyeTabProps> = ({
  config,
  onSaveConfig,
  botName,
  onBackToOverview
}) => {
  const [localConfig, setLocalConfig] = useState<BotConfig>(config);
  const [newWelcomeMsg, setNewWelcomeMsg] = useState('');
  const [newGoodbyeMsg, setNewGoodbyeMsg] = useState('');
  const [targetUsername, setTargetUsername] = useState('');
  const [targetMsg, setTargetMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleSave = () => {
    onSaveConfig(localConfig);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  // Add welcome message
  const handleAddWelcomeMsg = () => {
    if (!newWelcomeMsg.trim()) return;
    setLocalConfig(prev => ({
      ...prev,
      welcome: {
        ...prev.welcome,
        messages: [...prev.welcome.messages, newWelcomeMsg.trim()]
      }
    }));
    setNewWelcomeMsg('');
  };

  const handleRemoveWelcomeMsg = (index: number) => {
    setLocalConfig(prev => ({
      ...prev,
      welcome: {
        ...prev.welcome,
        messages: prev.welcome.messages.filter((_, i) => i !== index)
      }
    }));
  };

  // Add goodbye message
  const handleAddGoodbyeMsg = () => {
    if (!newGoodbyeMsg.trim()) return;
    setLocalConfig(prev => ({
      ...prev,
      goodbye: {
        ...prev.goodbye,
        messages: [...prev.goodbye.messages, newGoodbyeMsg.trim()]
      }
    }));
    setNewGoodbyeMsg('');
  };

  const handleRemoveGoodbyeMsg = (index: number) => {
    setLocalConfig(prev => ({
      ...prev,
      goodbye: {
        ...prev.goodbye,
        messages: prev.goodbye.messages.filter((_, i) => i !== index)
      }
    }));
  };

  // Add targeted welcome
  const handleAddTargeted = () => {
    if (!targetUsername.trim() || !targetMsg.trim()) return;
    const cleanUser = targetUsername.replace('@', '').trim();
    setLocalConfig(prev => ({
      ...prev,
      welcome: {
        ...prev.welcome,
        targeted: {
          ...prev.welcome.targeted,
          [cleanUser]: targetMsg.trim()
        }
      }
    }));
    setTargetUsername('');
    setTargetMsg('');
  };

  const handleRemoveTargeted = (username: string) => {
    setLocalConfig(prev => {
      const copy = { ...prev.welcome.targeted };
      delete copy[username];
      return {
        ...prev,
        welcome: {
          ...prev.welcome,
          targeted: copy
        }
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Save Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#181824] border border-[#27273b] p-4 rounded-2xl gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-purple-400" />
            <span>نظام الترحيب والتوديع المتقدم والتلوين ({botName})</span>
          </h2>
          <p className="text-xs text-gray-400">خصص رسائل استقبال ودخول وخروج اللاعبين بألوان وتأخير مخصص</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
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
            <span>{savedNotice ? 'تم الحفظ بنجاح!' : 'حفظ الإعدادات'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* WELCOME SECTION */}
        <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>نظام الترحيب عند الدخول (Welcome System)</span>
            </h3>

            {/* Enable Toggle */}
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localConfig.welcome.enabled}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  welcome: { ...prev.welcome, enabled: e.target.checked }
                }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {/* Welcome Delay */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span>مدة تأخير الترحيب بعد التحميل (بالثواني):</span>
            </label>
            <input
              type="number"
              min={0}
              max={30}
              value={localConfig.welcome.delay}
              onChange={(e) => setLocalConfig(prev => ({
                ...prev,
                welcome: { ...prev.welcome, delay: parseInt(e.target.value, 10) || 0 }
              }))}
              className="w-full bg-[#11111a] border border-[#2d2d42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
            <p className="text-[11px] text-gray-500 mt-1">يُنصح بتحديد 2 - 4 ثوانٍ حتى ينتهي اللاعب من التحميل ويدخل الغرفة بالكامل.</p>
          </div>

          {/* Welcome Text Color Customizer */}
          <div className="bg-[#11111a] border border-[#242436] p-3.5 rounded-xl space-y-2">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-purple-400" />
              <span>لون خط الترحيب في الشات:</span>
            </label>

            {/* Color Palette */}
            <div className="flex items-center flex-wrap gap-1.5">
              {HEX_PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setLocalConfig(prev => ({
                    ...prev,
                    welcome: { ...prev.welcome, color }
                  }))}
                  className={`w-6 h-6 rounded-lg transition-transform border ${
                    localConfig.welcome.color === color ? 'scale-125 border-white shadow-lg' : 'border-transparent hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}

              <input
                type="color"
                value={localConfig.welcome.color}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  welcome: { ...prev.welcome, color: e.target.value }
                }))}
                className="w-8 h-7 bg-transparent cursor-pointer rounded-lg border border-gray-700"
                title="محدد الألوان المخصص"
              />
              <span className="text-xs font-mono text-purple-300">{localConfig.welcome.color}</span>
            </div>
          </div>

          {/* Random Welcome Messages List */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">قائمة الرسائل الترحيبية العشوائية (استخدم @username):</label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {localConfig.welcome.messages.map((msg, idx) => (
                <div key={idx} className="flex items-center justify-between bg-[#11111a] border border-[#222234] px-3 py-2 rounded-xl text-xs text-gray-200">
                  <div className="font-semibold break-all">
                    {renderHighriseMessage(msg, localConfig.welcome.color)}
                  </div>
                  <button
                    onClick={() => handleRemoveWelcomeMsg(idx)}
                    className="text-gray-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newWelcomeMsg}
                onChange={(e) => setNewWelcomeMsg(e.target.value)}
                placeholder="أدخل نص الترحيب واستخدم @username..."
                className="flex-1 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleAddWelcomeMsg}
                className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> إضافة
              </button>
            </div>
          </div>

          {/* Targeted Welcomes */}
          <div className="space-y-2 border-t border-[#252538] pt-4">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>ترتيب ترحيب خاص لأشخاص محددين (Targeted Welcomes):</span>
            </label>

            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {Object.entries(localConfig.welcome.targeted || {}).map(([usr, msg]) => (
                <div key={usr} className="flex items-center justify-between bg-[#11111a] border border-[#222234] p-2 rounded-xl text-xs">
                  <span className="font-mono text-indigo-400">@{usr}:</span>
                  <span className="text-gray-300 truncate max-w-[200px]">{msg}</span>
                  <button
                    onClick={() => handleRemoveTargeted(usr)}
                    className="text-gray-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <input
                type="text"
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
                placeholder="اسم اللاعب"
                className="bg-[#11111a] border border-[#2d2d42] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
              <input
                type="text"
                value={targetMsg}
                onChange={(e) => setTargetMsg(e.target.value)}
                placeholder="رسالة الترحيب الخاصة"
                className="bg-[#11111a] border border-[#2d2d42] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
              <button
                onClick={handleAddTargeted}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-1.5 rounded-xl transition-all"
              >
                حفظ الترحيب الخاص
              </button>
            </div>
          </div>
        </div>

        {/* GOODBYE SECTION & LIVE CHAT PREVIEW */}
        <div className="space-y-6">
          {/* GOODBYE CONFIG */}
          <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#252538] pb-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-400 animate-pulse"></span>
                <span>نظام التوديع عند الخروج (Goodbye System)</span>
              </h3>

              {/* Enable Toggle */}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localConfig.goodbye.enabled}
                  onChange={(e) => setLocalConfig(prev => ({
                    ...prev,
                    goodbye: { ...prev.goodbye, enabled: e.target.checked }
                  }))}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {/* Goodbye Color Picker */}
            <div className="bg-[#11111a] border border-[#242436] p-3.5 rounded-xl space-y-2">
              <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-rose-400" />
                <span>لون خط التوديع في الشات:</span>
              </label>

              <div className="flex items-center flex-wrap gap-1.5">
                {HEX_PALETTE.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setLocalConfig(prev => ({
                      ...prev,
                      goodbye: { ...prev.goodbye, color }
                    }))}
                    className={`w-6 h-6 rounded-lg transition-transform border ${
                      localConfig.goodbye.color === color ? 'scale-125 border-white shadow-lg' : 'border-transparent hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}

                <input
                  type="color"
                  value={localConfig.goodbye.color}
                  onChange={(e) => setLocalConfig(prev => ({
                    ...prev,
                    goodbye: { ...prev.goodbye, color: e.target.value }
                  }))}
                  className="w-8 h-7 bg-transparent cursor-pointer rounded-lg border border-gray-700"
                />
                <span className="text-xs font-mono text-rose-300">{localConfig.goodbye.color}</span>
              </div>
            </div>

            {/* Goodbye Messages List */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">رسائل الخروج والتوديع (استخدم @username):</label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {localConfig.goodbye.messages.map((msg, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-[#11111a] border border-[#222234] px-3 py-2 rounded-xl text-xs text-gray-200">
                    <div className="font-semibold break-all">
                      {renderHighriseMessage(msg, localConfig.goodbye.color)}
                    </div>
                    <button
                      onClick={() => handleRemoveGoodbyeMsg(idx)}
                      className="text-gray-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newGoodbyeMsg}
                  onChange={(e) => setNewGoodbyeMsg(e.target.value)}
                  placeholder="أدخل نص التوديع واستخدم @username..."
                  className="flex-1 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                />
                <button
                  onClick={handleAddGoodbyeMsg}
                  className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-3 py-2 rounded-xl transition-all flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> إضافة
                </button>
              </div>
            </div>
          </div>

          {/* LIVE CHAT PREVIEW BOX */}
          <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-xs text-purple-300 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-purple-400" />
              <span>معاينة حية لشكل شات اللعبة (Highrise Live Chat Simulator):</span>
            </h3>

            <div className="bg-[#0b0b12] border border-[#222235] p-4 rounded-xl space-y-3 font-sans">
              {/* Bot Chat Bubble Welcome */}
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-md">
                  HR
                </div>
                <div className="bg-[#1a1a28] border border-[#2d2d45] px-3.5 py-2 rounded-2xl rounded-tr-none text-xs space-y-1 max-w-[85%]">
                  <span className="text-[10px] text-gray-400 block font-semibold">{botName}</span>
                  <div className="font-semibold break-all leading-relaxed">
                    {renderHighriseMessage(
                      (localConfig.welcome.messages[0] || '<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨').replace(/@username/gi, '@Alex_Player'),
                      localConfig.welcome.color
                    )}
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono block">صيغة اللعبة: Highrise Gradient Color Tags</span>
                </div>
              </div>

              {/* Bot Chat Bubble Goodbye */}
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-md">
                  HR
                </div>
                <div className="bg-[#1a1a28] border border-[#2d2d45] px-3.5 py-2 rounded-2xl rounded-tr-none text-xs space-y-1 max-w-[85%]">
                  <span className="text-[10px] text-gray-400 block font-semibold">{botName}</span>
                  <div className="font-semibold break-all leading-relaxed">
                    {renderHighriseMessage(
                      (localConfig.goodbye.messages[0] || '<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username').replace(/@username/gi, '@Alex_Player'),
                      localConfig.goodbye.color
                    )}
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono block">صيغة اللعبة: Highrise Gradient Color Tags</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
