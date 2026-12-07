import React, { useState, useRef } from 'react';
import { 
  X, Server, Globe, ShieldCheck, CheckCircle2, Copy, Check, ExternalLink, 
  Cpu, Zap, Activity, Download, Upload, Trash2, FileCode, HardDrive, 
  Terminal, Shield, Database, RefreshCw, Sparkles, Layers, BookOpen, Wifi,
  Clock, AlertTriangle, Radio
} from 'lucide-react';
import { Bot as BotType } from '../types';

interface Hosting247GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  appUrl: string;
  bots?: BotType[];
  onRefreshBots?: () => void;
}

export const Hosting247GuideModal: React.FC<Hosting247GuideModalProps> = ({
  isOpen,
  onClose,
  appUrl,
  bots = [],
  onRefreshBots
}) => {
  const [activeTab, setActiveTab] = useState<'research' | 'external' | 'backup' | 'ping' | 'privacy'>('research');
  const [selectedBotIdForRunner, setSelectedBotIdForRunner] = useState<string>(bots[0]?.id || '');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : appUrl;
  const pingUrl = `${currentOrigin}/api/ping`;
  const selectedBot = bots.find(b => b.id === selectedBotIdForRunner) || bots[0];

  const handleCopyPing = () => {
    navigator.clipboard.writeText(pingUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleCopyCommand = (cmd: string, key: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(key);
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  // Download Standalone Runner Script
  const handleDownloadRunner = () => {
    if (!selectedBot) return;
    window.open(`/api/bots/${selectedBot.id}/export-runner`, '_blank');
  };

  // Export Full System Backup
  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const res = await fetch('/api/backup/export');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `highrise_bots_full_backup_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      console.warn('Failed to export backup:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Import Backup File
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportStatus(null);

    try {
      const text = await file.text();
      const backupData = JSON.parse(text);

      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupData)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setImportStatus({
          success: true,
          message: data.message || 'تم استرجاع جميع بيانات البوتات بنجاح!'
        });
        if (onRefreshBots) onRefreshBots();
      } else {
        setImportStatus({
          success: false,
          message: data.error || 'فشل استرجاع النسخة الاحتياطية'
        });
      }
    } catch (err: any) {
      setImportStatus({
        success: false,
        message: `ملف غير صالح أو تالف: ${err.message}`
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const vpsRunCommands = `# 1. تثبيت Node.js والمكتبات
mkdir highrise-bot && cd highrise-bot
npm init -y && npm install ws

# 2. تشغيل البوت مباشرة
node bot_runner.js

# 3. أو التشغيل الدائم عبر PM2 (24/7 دون انقطاع)
npm install -g pm2
pm2 start bot_runner.js --name "highrise-bot"
pm2 save
pm2 startup`;

  const dockerCommand = `# تشغيل فوري عبر حاوية Node.js
docker run -d --name highrise-bot --restart=always -v $(pwd):/app -w /app node:18-alpine sh -c "npm install ws && node bot_runner.js"`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#141420] border border-[#2d2d44] rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-purple-950/50 via-[#181829] to-indigo-950/50 border-b border-[#2d2d44] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>سيرفرات خارجية & حفظ واسترجاع البيانات 24/7</span>
                <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                  Active
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                تشغيل البوتات خارج المتصفح، تصدير واسترجاع البيانات، والحذف النهائي الأبدي
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-xl bg-[#1e1e2d] hover:bg-[#28283d] transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="bg-[#10101a] border-b border-[#222234] px-4 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveTab('research')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'research'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>البحث المعمق: بروتوكول الاتصال الدائم 24/7 🔬</span>
          </button>

          <button
            onClick={() => setActiveTab('external')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'external'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>تشغيل في سيرفرات خارجية</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'backup'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>حفظ واسترجاع البيانات (داخل وخارج الموقع)</span>
          </button>

          <button
            onClick={() => setActiveTab('ping')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'ping'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>رابط النبضات (Keep-Alive Ping)</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'privacy'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/40'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>الحذف الشامل وضمان الخصوصية</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1 text-right">
          {/* ================= TAB 0: DEEP RESEARCH & PROTOCOL ================= */}
          {activeTab === 'research' && (
            <div className="space-y-4">
              {/* Header Box */}
              <div className="bg-gradient-to-r from-purple-950/40 via-[#181628] to-indigo-950/40 border border-purple-500/30 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-purple-300">
                  <BookOpen className="w-5 h-5 text-amber-400" />
                  <span>نتائج البحث المعمق: كيف تعمل تقنية اتصال بوت Highrise الدائم 24/7 دون انقطاع؟</span>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">
                  بناءً على التوثيق الرسمي لمطوري لعبة Highrise (حزم <code>pocketworlds/highrise-bot-sdk</code> و <code>highrise.sdk.dev</code> وبروتوكول WebSocket المباشر)، يعتمد التواجد الدائم للبوت في الغرف على ركائز تقنية تم تطبيقها بالكامل في هذا الموقع:
                </p>
              </div>

              {/* Protocol Pillars Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <Wifi className="w-4 h-4 text-emerald-400" />
                    <span>1. المصافحة وقناة WebSocket المباشرة</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    يتصل البوت عبر مسار <code>wss://highrise.game/web/botapi</code> باستخدام ترويسات <code>room-id</code> و <code>api-token</code>. هذه القناة ثنائية الاتجاه تستقبل وتنفذ كافة أحداث الغرفة لحظياً فور حدوثها.
                  </p>
                </div>

                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>2. نبضات Keep-Alive المزدوجة الفائقة (4s)</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    تنهي خوادم الألعاب السحابية الاتصال إذا ركد لأكثر من 30–60 ثانية. لذلك يقوم نظامنا بإرسال حزمة <code>KeepaliveRequest</code> ونبضة <code>WS Ping</code> كل 4 ثوانٍ مع استعلام دوري كل 12 ثانية لمنع انقطاع الاتصال حتى في الغرف الفارغة.
                  </p>
                </div>

                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <span>3. حارس كشف الاتصال الوهمي (Anti-Ghosting 35s)</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    إذا تعرضت الشبكة لانقطاع صامت (Half-Open Socket) ولم يستلم البوت رداً خلال 35 ثانية، يقوم الحارس فوراً بإنهاء المقبس المعلق وإعادة بناء اتصال جديد نظيف دون ترك البوت معلقاً في الغرفة.
                  </p>
                </div>

                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <Clock className="w-4 h-4 text-rose-400" />
                    <span>4. تفريغ الجلسة وتجنب خطأ (429 Rate-Limit)</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    تسمح Highrise بجلسة واحدة نشطة لكل توكن. في حال حدوث انقطاع، يطبق نظامنا تراجعاً ذكياً (Exponential Backoff + Jitter) لضمان تفريغ الجلسة القديمة في خوادم Highrise والدخول من جديد بسلاسة.
                  </p>
                </div>

                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <Sparkles className="w-4 h-4 text-fuchsia-400" />
                    <span>5. تجديد الرقصات والأفعال تلقائياً 24/7</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    حركات الرقص تنتهي مدتها الزمنية في اللعبة؛ لذا يرسل محرك البوت إشارة تجديد دورية كل 5.5 ثانية بحيث يظل البوت يرقص أو يؤدي مهامه دون توقف أبداً.
                  </p>
                </div>

                <div className="bg-[#121220] border border-purple-500/20 p-3.5 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-bold">
                    <Cpu className="w-4 h-4 text-indigo-400" />
                    <span>6. الإشراف المتعدد والإنعاش التلقائي (Process Supervisor)</span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    تعمل البوتات في عمليات خلفية منفصلة يشرف عليها السيرفر الرئيسي (Watchdog)، فإذا توقفت أي عملية لأي سبب طارئ يُعاد تشغيلها فوراً خلال أجزاء من الثانية.
                  </p>
                </div>
              </div>

              {/* Best Practices Banner */}
              <div className="bg-[#0f101a] border border-white/10 rounded-xl p-3.5 space-y-2 text-xs">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>أهم نصائح التشغيل الدائم 24/7 لأصحاب الغرف:</span>
                </span>
                <ul className="list-disc list-inside text-gray-300 text-[11px] space-y-1 leading-relaxed">
                  <li><b>التوكن خاص ببوت واحد:</b> لا تستخدم نفس رمز الـ API Token في تطبيقين أو مكانين في نفس الوقت لمنع تصادم الجلسات (429 Too Many Requests).</li>
                  <li><b>رتبة المشرف في الغرفة:</b> امنح البوت رتبة (مشرف Moderator) ومصمم (Designer) داخل إعدادات الغرفة في Highrise ليتمكن من طرد المخالفين ونقل اللاعبين وتغيير الأماكن.</li>
                  <li><b>استخدام رابط النبضات (Keep-Alive):</b> أضف رابط <code>/api/ping</code> في موقع مثل cron-job.org أو UptimeRobot لضمان استمرار السيرفر حتى بعد إغلاق المتصفح.</li>
                </ul>
              </div>
            </div>
          )}

          {/* ================= TAB 1: EXTERNAL SERVERS ================= */}
          {activeTab === 'external' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-indigo-950/40 to-[#19192b] border border-indigo-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-indigo-400" />
                      <span>توليد وتصدير حزمة التشغيل الخارجي (Standalone Runner)</span>
                    </h3>
                    <p className="text-xs text-gray-300 mt-1">
                      حزمة جاهزة ومستقلة تحتوي على كود البوت والتوكن ومعرف الغرفة للتشغيل على أي سيرفر خارجي (VPS, PM2, Docker, Railway, Render, PC) بحيث يبقى البوت متصلاً 24/7 خارج الموقع تماماً!
                    </p>
                  </div>
                </div>

                {bots.length > 0 ? (
                  <div className="bg-[#10101c] p-3 rounded-xl border border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-xs text-gray-400 whitespace-nowrap">اختر البوت:</span>
                      <select
                        value={selectedBot?.id || ''}
                        onChange={(e) => setSelectedBotIdForRunner(e.target.value)}
                        className="bg-[#1c1c2e] border border-[#2d2d44] text-white text-xs rounded-lg px-2.5 py-1.5 font-semibold focus:outline-none w-full sm:w-auto"
                      >
                        {bots.map(b => (
                          <option key={b.id} value={b.id}>
                            {b.name} (@{b.botRealName || b.name})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={handleDownloadRunner}
                      className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
                    >
                      <Download className="w-4 h-4" />
                      <span>تحميل ملف التشغيل المستقل (bot_runner.js)</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-amber-400">يرجى إضافة بوت أولاً ليتم توليد حزمة التشغيل الخاصة به.</p>
                )}
              </div>

              {/* Code Snippets for VPS & PM2 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-purple-400" />
                    <span>طريقة التشغيل على أي سيرفر Linux VPS (Ubuntu / Debian):</span>
                  </h4>
                  <button
                    onClick={() => handleCopyCommand(vpsRunCommands, 'vps')}
                    className="text-[11px] text-purple-300 hover:text-white bg-purple-600/20 border border-purple-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                  >
                    {copiedCmd === 'vps' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCmd === 'vps' ? 'تم النسخ!' : 'نسخ الأوامر'}</span>
                  </button>
                </div>

                <pre className="bg-[#0c0c16] border border-[#26263c] p-3 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto text-left dir-ltr">
                  {vpsRunCommands}
                </pre>
              </div>

              {/* Docker Snippet */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    <span>أمر التشغيل عبر Docker (حاوية معزولة لا تنطفئ):</span>
                  </h4>
                  <button
                    onClick={() => handleCopyCommand(dockerCommand, 'docker')}
                    className="text-[11px] text-indigo-300 hover:text-white bg-indigo-600/20 border border-indigo-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                  >
                    {copiedCmd === 'docker' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCmd === 'docker' ? 'تم النسخ!' : 'نسخ الأمر'}</span>
                  </button>
                </div>

                <pre className="bg-[#0c0c16] border border-[#26263c] p-3 rounded-xl text-xs font-mono text-indigo-300 overflow-x-auto text-left dir-ltr">
                  {dockerCommand}
                </pre>
              </div>
            </div>
          )}

          {/* ================= TAB 2: BACKUP & DATA PORTABILITY ================= */}
          {activeTab === 'backup' && (
            <div className="space-y-5">
              {/* Dual Persistence Guarantee Box */}
              <div className="bg-gradient-to-r from-emerald-950/30 via-[#151d24] to-teal-950/30 border border-emerald-500/30 rounded-2xl p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-emerald-400" />
                  <span>نظام الحفظ المزدوج (داخل الموقع وخارج الموقع)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-300 pt-1">
                  <div className="bg-[#0f141c] p-3 rounded-xl border border-emerald-500/20 space-y-1">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      1. الحفظ التلقائي داخل السيرفر
                    </span>
                    <p className="text-gray-400 text-[11px] leading-relaxed">
                      يتم حفظ البوتات والإعدادات والأطقم لحظياً في ملفات <code>/data/bots.json</code> على قرص السيرفر وتظل موجودة حتى بعد إغلاق المتصفح.
                    </p>
                  </div>

                  <div className="bg-[#0f141c] p-3 rounded-xl border border-emerald-500/20 space-y-1">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-teal-400"></span>
                      2. التصدير والحفظ خارج الموقع
                    </span>
                    <p className="text-gray-400 text-[11px] leading-relaxed">
                      يمكنك تحميل ملف نسخة احتياطية كاملة (JSON) وحفظها على جهازك أو سحابتك الخاصة واسترجاعها في أي لحظة.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Export and Import */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Export Card */}
                <div className="bg-[#171728] border border-[#2b2b42] rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-white text-xs flex items-center gap-2">
                      <Download className="w-4 h-4 text-purple-400" />
                      <span>تصدير نسخة احتياطية كاملة (JSON)</span>
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-1">
                      تحميل ملف يحتوي على جميع البوتات المسجلة والتوكنات والرسائل والأطقم المخصصة بضغطة زر واحدة.
                    </p>
                  </div>

                  <button
                    onClick={handleExportBackup}
                    disabled={isExporting || bots.length === 0}
                    className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-purple-600/30 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isExporting ? 'جاري تصدير الملف...' : 'تحميل النسخة الاحتياطية الآن 💾'}</span>
                  </button>
                </div>

                {/* Import Card */}
                <div className="bg-[#171728] border border-[#2b2b42] rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-white text-xs flex items-center gap-2">
                      <Upload className="w-4 h-4 text-emerald-400" />
                      <span>استيراد واسترجاع نسخة احتياطية</span>
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-1">
                      رفع ملف نسخة احتياطية تم تصديره سابقاً لاستعادة جميع البوتات وإعداداتها فوراً.
                    </p>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isImporting}
                    className="w-full bg-[#202035] hover:bg-[#2c2c48] text-emerald-300 border border-emerald-500/30 font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{isImporting ? 'جاري التحقق والاسترجاع...' : 'اختيار ملف الاسترجاع 📂'}</span>
                  </button>
                </div>
              </div>

              {/* Import Status Alert */}
              {importStatus && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                  importStatus.success
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}>
                  {importStatus.success ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <X className="w-4 h-4 text-rose-400 shrink-0" />}
                  <span>{importStatus.message}</span>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: PING KEEPALIVE ================= */}
          {activeTab === 'ping' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-[#1b1b2f] to-[#141424] border border-purple-500/30 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-purple-400" />
                    <span>رابط نبضات السيرفر الخارجي (24/7 Keep-Alive Webhook URL):</span>
                  </span>
                  <span className="text-[11px] text-gray-400">HTTP GET Ping</span>
                </div>

                <div className="flex items-center gap-2 bg-[#0c0c16] p-2.5 rounded-xl border border-[#2a2a44]">
                  <input
                    type="text"
                    readOnly
                    value={pingUrl}
                    className="bg-transparent text-xs text-purple-300 font-mono w-full focus:outline-none select-all text-left dir-ltr"
                  />
                  <button
                    onClick={handleCopyPing}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shrink-0 shadow-sm"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-white" />
                        <span>تم النسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400">
                  قم بإضافة هذا الرابط إلى أي موقع نبضات خارجي (مثل cron-job.org أو UptimeRobot) ليقوم بمناداة السيرفر كل 5 دقائق والحفاظ على بقاء البوتات نشطة.
                </p>
              </div>

              {/* Recommended Services */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#171726] border border-[#28283e] hover:border-purple-500/50 p-3.5 rounded-xl space-y-2 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">1. موقع Cron-Job.org</span>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      مجاني 100%
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    أنشئ مهمة فحص الرابط كل 5 دقائق لضمان بقاء السيرفر نشطاً طوال اليوم.
                  </p>
                  <a
                    href="https://cron-job.org"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold inline-flex items-center gap-1 pt-1"
                  >
                    <span>فتح cron-job.org</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="bg-[#171726] border border-[#28283e] hover:border-purple-500/50 p-3.5 rounded-xl space-y-2 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">2. موقع UptimeRobot</span>
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-md border border-indigo-500/20">
                      مراقبة فورية
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    اختر نوع المراقبة HTTP(s) وضع رابط النبضات لمراقبة السيرفر على مدار الساعة.
                  </p>
                  <a
                    href="https://uptimerobot.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold inline-flex items-center gap-1 pt-1"
                  >
                    <span>فتح UptimeRobot.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: PRIVACY & ZERO RETENTION ================= */}
          {activeTab === 'privacy' && (
            <div className="space-y-4 text-xs">
              <div className="bg-gradient-to-r from-rose-950/30 via-[#18141e] to-purple-950/30 border border-rose-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-rose-300">
                  <ShieldCheck className="w-5 h-5 text-rose-400" />
                  <span>ضمان الخصوصية والتدمير الشامل (Zero Residual Data Guarantee)</span>
                </div>
                <p className="text-gray-300 text-xs leading-relaxed">
                  نحن نلتزم بأعلى معايير الأمان والخصوصية في إدارة البوتات:
                </p>
                <div className="bg-[#101018] p-3.5 rounded-xl border border-white/5 space-y-2 text-gray-300 text-[11px]">
                  <div className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><b>فصل الاتصال الفوري:</b> عند إيقاف أو حذف البوت، يتم إنهاء جلسة الـ WebSocket فوراً من سيرفرات Highrise.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><b>الإبادة الكاملة عند الحذف:</b> عند حذف أي بوت، يتم مسح التوكن، ملفات الإعدادات، السجلات، وتفريغ الذاكرة تماماً، ولا تبقى أي معلومة متعلقة به في الموقع أو السيرفر أو المتصفح.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><b>عدم مشاركة التوكنات:</b> رموز الـ API Token مشفرة ومحمية محلياً ولا يتم إرسالها لأي طرف ثالث غير سيرفر Highrise الرسمي.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#10101a] border-t border-[#2d2d44] flex items-center justify-between shrink-0">
          <span className="text-xs text-gray-400">
            {bots.length} بوت مسجل في النظام
          </span>
          <button
            onClick={onClose}
            className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-5 py-2 rounded-xl transition-all shadow-md shadow-purple-600/30"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
