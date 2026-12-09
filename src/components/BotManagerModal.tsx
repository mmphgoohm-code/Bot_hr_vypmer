import React, { useState, useEffect } from 'react';
import { X, Key, Link as LinkIcon, Bot as BotIcon, Sparkles, Check, AlertCircle } from 'lucide-react';
import { Bot as BotType } from '../types';

interface BotManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveBot: (botData: {
    id?: string;
    name: string;
    botRealName: string;
    apiToken: string;
    roomUrl: string;
    autoStart?: boolean;
  }) => Promise<void> | void;
  editingBot?: BotType | null;
}

export const BotManagerModal: React.FC<BotManagerModalProps> = ({
  isOpen,
  onClose,
  onSaveBot,
  editingBot
}) => {
  const [name, setName] = useState('');
  const [botRealName, setBotRealName] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [roomUrl, setRoomUrl] = useState('');
  const [autoStart, setAutoStart] = useState(true);
  const [parsedInfo, setParsedInfo] = useState<{ roomId: string; ownedRoomId: string; inviteId: string } | null>(null);
  const [testingToken, setTestingToken] = useState(false);
  const [tokenTestResult, setTokenTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setTokenTestResult(null);
    setSaveError(null);
    setIsSaving(false);
    if (editingBot) {
      setName(editingBot.name || '');
      setBotRealName(editingBot.botRealName || '');
      setApiToken(editingBot.apiToken || '');
      setRoomUrl(editingBot.roomId || '');
    } else {
      setName('');
      setBotRealName('');
      setApiToken('');
      setRoomUrl('');
    }
  }, [editingBot, isOpen]);

  // Handle Testing Token & Auto-Detecting Bot Identity Live
  const handleTestToken = async () => {
    if (!apiToken.trim()) return;
    setTestingToken(true);
    setTokenTestResult(null);
    try {
      const res = await fetch('/api/bots/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiToken: apiToken.trim(),
          roomUrl: roomUrl.trim()
        })
      });

      const data = await res.json();
      if (data.success) {
        if (data.botUsername) {
          setBotRealName(data.botUsername);
          if (!name.trim()) {
            setName(data.botUsername);
          }
        }

        let msg = `✅ تم التحقق بنجاح من سيرفرات Highrise!`;
        if (data.botUsername) {
          msg += ` اسم البوت في اللعبة: @${data.botUsername}`;
        }
        if (data.roomName) {
          msg += ` | الغرفة: "${data.roomName}"`;
        }
        if (data.pingMs) {
          msg += ` (${data.pingMs}ms)`;
        }

        setTokenTestResult({
          success: true,
          message: msg
        });
      } else {
        setTokenTestResult({
          success: false,
          message: `❌ ${data.error || 'رمز API Token غير صالح أو تم إلغاؤه من Highrise.'}`
        });
      }
    } catch (err: any) {
      setTokenTestResult({
        success: false,
        message: `⚠️ تعذر الوصول للتحقق: ${err.message}`
      });
    } finally {
      setTestingToken(false);
    }
  };

  // Handle URL Parsing Live Feedback
  useEffect(() => {
    if (!roomUrl) {
      setParsedInfo(null);
      return;
    }
    try {
      let ownedRoomId = '';
      let inviteId = '';
      let roomId = roomUrl;

      if (roomUrl.includes('http://') || roomUrl.includes('https://')) {
        const urlObj = new URL(roomUrl);
        if (urlObj.searchParams.has('ownedRoomId')) {
          ownedRoomId = urlObj.searchParams.get('ownedRoomId') || '';
        }
        if (urlObj.searchParams.has('invite_id')) {
          inviteId = urlObj.searchParams.get('invite_id') || '';
        }
        if (urlObj.searchParams.has('id')) {
          roomId = urlObj.searchParams.get('id') || roomId;
        }
      }
      setParsedInfo({ roomId, ownedRoomId, inviteId });
    } catch (e) {
      setParsedInfo(null);
    }
  }, [roomUrl]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apiToken.trim() || !roomUrl.trim() || isSaving) return;

    setSaveError(null);
    setIsSaving(true);
    try {
      await onSaveBot({
        id: editingBot?.id,
        name: name.trim(),
        botRealName: (botRealName || name).trim(),
        apiToken: apiToken.trim(),
        roomUrl: roomUrl.trim(),
        autoStart
      });
      onClose();
    } catch (err: any) {
      setSaveError(err?.message || 'حدث خطأ أثناء حفظ البوت، حاول مرة أخرى.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#181824] border border-[#2d2d42] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#29293d] bg-[#1f1f30]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <BotIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {editingBot ? 'تعديل بيانات البوت' : 'تسجيل وإضافة بوت جديد'}
              </h2>
              <p className="text-xs text-gray-400">ربط البوت بالغرفة واستخراج المعرفات تلقائياً</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!editingBot && (
            <div className="flex items-center justify-between bg-[#13131f] border border-[#232338] p-2.5 rounded-xl">
              <span className="text-[11px] text-gray-400">الحقول فارغة للبدء بـ إضافة بوتك الخاص</span>
              <button
                type="button"
                onClick={() => {
                  setName('بوت تجريب');
                  setBotRealName('Highrise_Bot_01');
                  setApiToken('a2d2740092090343ca421367b66fe6fac7c9640222e7add0cce47e37e3d62475');
                  setRoomUrl('https://high.rs/world?id=6894bd39e3e4a405517cb530&ownedRoomId=69d626727c1cf45d883ac065&invite_id=6a78e4a330ceb0c593a3cfba');
                }}
                className="text-[11px] bg-[#222238] hover:bg-purple-600 text-purple-300 hover:text-white px-2.5 py-1 rounded-lg font-medium transition-all"
              >
                تعبئة بيانات تجريبية ⚡
              </button>
            </div>
          )}

          {/* Bot Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">اسم البوت (المعارضي في اللوحة):</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: بوت ترحيب ورقص الغرفة"
              className="w-full bg-[#11111a] border border-[#2d2d42] focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
            />
          </div>

          {/* Bot Real Username in Highrise */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">اسم البوت في اللعبة (In-Game Username):</label>
            <input
              type="text"
              required
              value={botRealName}
              onChange={(e) => setBotRealName(e.target.value)}
              placeholder="مثال: Highrise_Bot_Host"
              className="w-full bg-[#11111a] border border-[#2d2d42] focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
            />
          </div>

          {/* API Token */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center justify-between">
              <span>التوكين السري لـ Highrise API Token:</span>
              <button
                type="button"
                onClick={handleTestToken}
                disabled={testingToken || !apiToken}
                className="text-[11px] bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-lg transition-all flex items-center gap-1 disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3 text-purple-400" />
                <span>{testingToken ? 'جاري الفحص...' : 'اختبار صحة الرمز ⚡'}</span>
              </button>
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={apiToken}
                onChange={(e) => { setApiToken(e.target.value); setTokenTestResult(null); }}
                placeholder="أدخل الـ API Token الخاص بحساب البوت"
                className="w-full bg-[#11111a] border border-[#2d2d42] focus:border-purple-500 rounded-xl px-3.5 py-2.5 pr-9 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
              />
              <Key className="w-4 h-4 text-gray-500 absolute right-3 top-3" />
            </div>

            {/* Token Test Result */}
            {tokenTestResult && (
              <div className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                tokenTestResult.success
                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
              }`}>
                {tokenTestResult.success ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                <span>{tokenTestResult.message}</span>
              </div>
            )}
          </div>

          {/* Room Link with Auto Parsing */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">رابط الغرفة (Highrise Room Link):</label>
            <div className="relative">
              <input
                type="text"
                required
                value={roomUrl}
                onChange={(e) => setRoomUrl(e.target.value)}
                placeholder="https://high.rs/world?id=...&ownedRoomId=...&invite_id=..."
                className="w-full bg-[#11111a] border border-[#2d2d42] focus:border-purple-500 rounded-xl px-3.5 py-2.5 pr-9 text-xs text-white placeholder-gray-500 focus:outline-none transition-all"
              />
              <LinkIcon className="w-4 h-4 text-gray-500 absolute right-3 top-3" />
            </div>

            {/* Extracted IDs Feedback */}
            {parsedInfo && (parsedInfo.ownedRoomId || parsedInfo.inviteId) && (
              <div className="mt-2 bg-[#1f1f32] border border-purple-500/20 p-2.5 rounded-xl text-[11px] text-purple-300 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-400 font-semibold mb-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>تم استخراج معرفات الغرفة تلقائياً:</span>
                </div>
                {parsedInfo.ownedRoomId && (
                  <p>• <b>Owned Room ID:</b> <span className="font-mono text-gray-300">{parsedInfo.ownedRoomId}</span></p>
                )}
                {parsedInfo.inviteId && (
                  <p>• <b>Invite ID:</b> <span className="font-mono text-gray-300">{parsedInfo.inviteId}</span></p>
                )}
              </div>
            )}
          </div>

          {/* Auto Start Checkbox */}
          {!editingBot && (
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoStart}
                onChange={(e) => setAutoStart(e.target.checked)}
                className="rounded border-gray-700 bg-gray-900 text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
              <span className="text-xs text-gray-300">تشغيل البوت تلقائياً فوراً بالخلفية</span>
            </label>
          )}

          {/* Save Error Feedback */}
          {saveError && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Submit Action */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#29293d]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded-xl transition-all disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-xs rounded-xl shadow-lg shadow-purple-600/25 transition-all flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : (editingBot ? 'حفظ التغييرات' : 'إضافة وتشغيل البوت')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
