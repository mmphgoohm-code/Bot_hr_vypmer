import React, { useState, useEffect } from 'react';
import { Radio, Plus, Trash2, Clock, Palette, Save, Check, Volume2, Sparkles, MessageSquare, ArrowRight } from 'lucide-react';
import { BotConfig } from '../types';

interface PeriodicBroadcastTabProps {
  config: BotConfig;
  onSaveConfig: (updatedConfig: BotConfig) => void;
  botName: string;
  onBackToOverview?: () => void;
}

const HEX_PALETTE = [
  '#9B59B6', '#3380FF', '#FF5733', '#33FF57', '#F39C12', '#E74C3C', '#1ABC9C',
  '#FFD700', '#FF1493', '#00FFFF', '#FF69B4', '#7B68EE', '#00FA9A', '#FFFFFF'
];

export const PeriodicBroadcastTab: React.FC<PeriodicBroadcastTabProps> = ({
  config,
  onSaveConfig,
  botName,
  onBackToOverview
}) => {
  const [localConfig, setLocalConfig] = useState<BotConfig>(config);
  const [newMessage, setNewMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleSave = () => {
    onSaveConfig(localConfig);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddMessage = () => {
    if (!newMessage.trim()) return;
    setLocalConfig(prev => ({
      ...prev,
      periodic: {
        ...prev.periodic,
        messages: [...prev.periodic.messages, newMessage.trim()]
      }
    }));
    setNewMessage('');
  };

  const handleRemoveMessage = (index: number) => {
    setLocalConfig(prev => ({
      ...prev,
      periodic: {
        ...prev.periodic,
        messages: prev.periodic.messages.filter((_, i) => i !== index)
      }
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#181824] border border-[#27273b] p-4 rounded-2xl gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-purple-400 animate-pulse" />
            <span>نظام الرسائل والإعلانات الدورية التلقائية ({botName})</span>
          </h2>
          <p className="text-xs text-gray-400">بث رسائل إعلانية أو تذكيرية في شات الغرفة بتوقيت ولون مخصص</p>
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
            <span>{savedNotice ? 'تم الحفظ بنجاح!' : 'حفظ التغييرات'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Settings Panel */}
        <div className="lg:col-span-2 bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-5">
          {/* Toggle & Title */}
          <div className="flex items-center justify-between border-b border-[#252538] pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-purple-400" />
              <span>تفعيل البث الدوري التلقائي</span>
            </h3>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localConfig.periodic.enabled}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  periodic: { ...prev.periodic, enabled: e.target.checked }
                }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {/* Time Interval Config */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              <span>تحديد الوقت المخصص بين كل إعلان وإعلان (بالدقائق):</span>
            </label>

            {/* Presets Grid */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 10, 15, 30].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setLocalConfig(prev => ({
                    ...prev,
                    periodic: { ...prev.periodic, intervalMinutes: mins }
                  }))}
                  className={`py-2 px-1 rounded-xl text-xs font-semibold transition-all border ${
                    localConfig.periodic.intervalMinutes === mins
                      ? 'bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30'
                      : 'bg-[#11111a] text-gray-300 border-[#26263a] hover:border-gray-600'
                  }`}
                >
                  {mins === 4 ? '4 د (الافتراضي)' : `${mins} دقيقة`}
                </button>
              ))}
            </div>

            {/* Custom Minutes Input */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-gray-400">أو أدخل مدة مخصصة بالدقائق:</span>
              <input
                type="number"
                min={0.5}
                max={180}
                step={0.5}
                value={localConfig.periodic.intervalMinutes}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  periodic: { ...prev.periodic, intervalMinutes: parseFloat(e.target.value) || 4 }
                }))}
                className="w-24 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 text-center font-mono"
              />
            </div>
          </div>

          {/* Color Selector */}
          <div className="bg-[#11111a] border border-[#242436] p-3.5 rounded-xl space-y-2">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-purple-400" />
              <span>لون خط الرسائل الدورية في الشات:</span>
            </label>

            <div className="flex items-center flex-wrap gap-1.5">
              {HEX_PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setLocalConfig(prev => ({
                    ...prev,
                    periodic: { ...prev.periodic, color }
                  }))}
                  className={`w-6 h-6 rounded-lg transition-transform border ${
                    localConfig.periodic.color === color ? 'scale-125 border-white shadow-lg' : 'border-transparent hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}

              <input
                type="color"
                value={localConfig.periodic.color}
                onChange={(e) => setLocalConfig(prev => ({
                  ...prev,
                  periodic: { ...prev.periodic, color: e.target.value }
                }))}
                className="w-8 h-7 bg-transparent cursor-pointer rounded-lg border border-gray-700"
              />
              <span className="text-xs font-mono text-purple-300">{localConfig.periodic.color}</span>
            </div>
          </div>

          {/* Messages List */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">قائمة الرسائل الدورية (يتم البث بالتناوب بينهم):</label>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {localConfig.periodic.messages.map((msg, idx) => (
                <div key={idx} className="flex items-center justify-between bg-[#11111a] border border-[#222234] p-3 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-purple-500/10 text-purple-400 text-[10px] font-bold flex items-center justify-center border border-purple-500/20">
                      #{idx + 1}
                    </span>
                    <span style={{ color: localConfig.periodic.color }} className="font-semibold">{msg}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveMessage(idx)}
                    className="text-gray-500 hover:text-rose-400 p-1 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="أدخل نص الإعلان أو التذكير الدوري جديد..."
                className="flex-1 bg-[#11111a] border border-[#2d2d42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleAddMessage}
                className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1 font-semibold shadow-md shadow-purple-600/20"
              >
                <Plus className="w-4 h-4" /> إضافة إعلان
              </button>
            </div>
          </div>
        </div>

        {/* Right Preview Card */}
        <div className="space-y-4">
          <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-xs text-purple-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>معاينة حية لرسائل البث في شات اللعبة</span>
            </h3>

            <div className="bg-[#0b0b12] border border-[#222235] p-4 rounded-xl space-y-3 font-sans">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-lg">
                  BOT
                </div>
                <div className="bg-[#1a1a28] border border-[#2d2d45] p-3 rounded-2xl rounded-tr-none text-xs space-y-1 w-full">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-400 font-semibold">{botName} [بث إعلاني]</span>
                    <span className="text-[9px] text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded">كل {localConfig.periodic.intervalMinutes} دقيقة</span>
                  </div>
                  <p style={{ color: localConfig.periodic.color }} className="font-bold pt-1">
                    {localConfig.periodic.messages[0] || '✨ مرحباً بكم جميعاً في الغرفة! استمتعوا بالوقت معنا.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#11111a] border border-[#232336] p-3 rounded-xl text-xs text-gray-400 space-y-1 leading-relaxed">
              <p className="text-purple-300 font-semibold">ℹ️ ملاحظات البث الدوري:</p>
              <p>• يتنقل البوت بين الرسائل الدورية بشكل متتابع تلقائياً دون إزعاج.</p>
              <p>• لا تؤثر الرسائل الدورية على الترحيب الفوري أو التوديع عند دخول/خروج اللاعبين.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
