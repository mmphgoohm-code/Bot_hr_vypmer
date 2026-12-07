import React, { useState, useEffect } from 'react';
import { Code2, Play, Save, RefreshCw, Sparkles, Check, FileCode, Terminal, HelpCircle, Layers, ArrowRight } from 'lucide-react';
import { CODE_TEMPLATES } from '../data/emotes';

interface CodeEditorTabProps {
  customCode: string;
  isCustomCode: boolean;
  onSaveCode: (code: string, enableCustom: boolean) => void;
  onReloadCode: (code: string) => void;
  botName: string;
  onBackToOverview?: () => void;
}

export const CodeEditorTab: React.FC<CodeEditorTabProps> = ({
  customCode,
  isCustomCode,
  onSaveCode,
  onReloadCode,
  botName,
  onBackToOverview
}) => {
  const [code, setCode] = useState(customCode || '');
  const [enabled, setEnabled] = useState(isCustomCode || false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [reloadedNotice, setReloadedNotice] = useState(false);

  useEffect(() => {
    setCode(customCode || '');
    setEnabled(isCustomCode || false);
  }, [customCode, isCustomCode]);

  const handleSave = () => {
    onSaveCode(code, enabled);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleHotReload = () => {
    onReloadCode(code);
    setReloadedNotice(true);
    setTimeout(() => setReloadedNotice(false), 2500);
  };

  const handleApplyTemplate = (templateCode: string) => {
    setCode(prev => (prev ? prev + '\n\n' + templateCode : templateCode));
    setEnabled(true);
  };

  const lineCount = code.split('\n').length;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#181824] border border-[#27273b] p-4 rounded-2xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-purple-400" />
              <span>محرر الأكواد والبرمجة الحية (Built-in Code Editor)</span>
            </h2>
            <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 text-xs px-2 py-0.5 rounded-full">
              JS / Node.js
            </span>
          </div>
          <p className="text-xs text-gray-400">اكتب أوامر وأحداث مخصصة بلغة JavaScript للبوت وسيعمل فوراً باللعبة</p>
        </div>

        {/* Enable & Action Buttons */}
        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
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

          <label className="flex items-center gap-2 cursor-pointer bg-[#11111a] px-3 py-2 rounded-xl border border-[#26263a] text-xs text-gray-300">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border-gray-700 bg-gray-900 text-purple-600 focus:ring-purple-500 w-4 h-4"
            />
            <span>تفعيل الكود المخصص</span>
          </label>

          <button
            onClick={handleHotReload}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
            title="حقن وإعادة تشغيل البرمجية فوراً بدون قطع الاتصال"
          >
            {reloadedNotice ? <Check className="w-4 h-4 text-emerald-300" /> : <RefreshCw className="w-4 h-4 animate-spin-once" />}
            <span>{reloadedNotice ? 'تم إعادة التحميل!' : 'إعادة تحميل حية (Hot-Reload)'}</span>
          </button>

          <button
            onClick={handleSave}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-purple-600/30 flex items-center gap-1.5"
          >
            {savedNotice ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            <span>{savedNotice ? 'تم الحفظ!' : 'حفظ الكود'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Code Editor Box */}
        <div className="lg:col-span-2 bg-[#141420] border border-[#26263a] rounded-2xl overflow-hidden shadow-2xl flex flex-col min-h-[480px]">
          {/* Editor Status Header */}
          <div className="bg-[#1b1b2b] border-b border-[#26263a] px-4 py-2.5 flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-2 font-mono">
              <FileCode className="w-4 h-4 text-purple-400" />
              <span className="text-gray-200">bot_script_{botName.replace(/\s+/g, '_')}.js</span>
            </div>
            <div className="flex items-center gap-3">
              <span>{lineCount} أسطر</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span> جاهز للتنفيذ
              </span>
            </div>
          </div>

          {/* Code Textarea with Line Numbers */}
          <div className="flex-1 flex bg-[#0c0c14] font-mono text-xs overflow-hidden">
            {/* Line Numbers Column */}
            <div className="select-none py-3 px-2 text-gray-600 text-left bg-[#09090f] border-l border-[#1f1f30] min-w-[3rem]">
              {Array.from({ length: Math.max(lineCount, 18) }).map((_, i) => (
                <div key={i} className="leading-6">{i + 1}</div>
              ))}
            </div>

            {/* Code Input */}
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="// اكتب أكواد ومستمعي أحداث البوت هنا..."
              className="flex-1 bg-transparent text-purple-200 p-3 leading-6 resize-none focus:outline-none placeholder-gray-600 font-mono"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Right Sidebar: Ready Code Templates & API Docs */}
        <div className="space-y-4">
          <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-xs text-purple-300 flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>قوالب أكواد جاهزة للبدء السريع (Code Templates)</span>
            </h3>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {CODE_TEMPLATES.map((tpl, i) => (
                <div key={i} className="bg-[#11111a] border border-[#232336] p-3 rounded-xl space-y-1.5 hover:border-purple-500/40 transition-all">
                  <h4 className="font-bold text-xs text-white">{tpl.title}</h4>
                  <p className="text-[11px] text-gray-400 leading-relaxed">{tpl.description}</p>
                  <button
                    onClick={() => handleApplyTemplate(tpl.code)}
                    className="mt-1 w-full bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 text-[11px] font-semibold py-1 rounded-lg border border-purple-500/20 transition-all flex items-center justify-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> إضافة القالب للمحرر
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick API Docs */}
          <div className="bg-[#181824] border border-[#26263a] rounded-2xl p-4 text-xs space-y-2 text-gray-300">
            <h4 className="font-bold text-purple-300 flex items-center gap-1.5">
              <Terminal className="w-4 h-4" /> الدليلي السريع لدوال البوت البرمجية:
            </h4>
            <div className="font-mono text-[11px] bg-[#0c0c14] p-2.5 rounded-xl space-y-1 text-gray-400">
              <p>• <span className="text-indigo-300">chat(msg, hexColor)</span>: إرسال شات</p>
              <p>• <span className="text-indigo-300">dance(emoteId)</span>: رقص برقم الحركية</p>
              <p>• <span className="text-indigo-300">teleport(user, x, y, z)</span>: نقل لاعب</p>
              <p>• <span className="text-indigo-300">kick(username)</span>: طرد لاعب</p>
              <p>• <span className="text-indigo-300">onChat((sender, msg, role) =&gt; &#123;&#125;)</span></p>
              <p>• <span className="text-indigo-300">onUserJoin((user, role) =&gt; &#123;&#125;)</span></p>
              <p>• <span className="text-indigo-300">onUserLeave((user) =&gt; &#123;&#125;)</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
