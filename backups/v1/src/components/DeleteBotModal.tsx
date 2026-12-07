import React, { useState } from 'react';
import { Trash2, AlertTriangle, ShieldAlert, Check, X, Flame } from 'lucide-react';
import { Bot as BotType } from '../types';

interface DeleteBotModalProps {
  isOpen: boolean;
  onClose: () => void;
  bot: BotType | null;
  onConfirmDelete: (id: string) => Promise<void>;
}

export const DeleteBotModal: React.FC<DeleteBotModalProps> = ({
  isOpen,
  onClose,
  bot,
  onConfirmDelete
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !bot) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirmDelete(bot.id);
      // Clear any client-side localStorage trace as well
      try {
        localStorage.removeItem(`bot_cache_${bot.id}`);
        localStorage.removeItem(`bot_code_${bot.id}`);
      } catch (e) {}
      onClose();
    } catch (err) {
      console.warn('Notice while deleting bot:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#141420] border border-rose-500/40 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl shadow-rose-950/40 text-right">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-rose-950/60 to-[#1e1424] border-b border-rose-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600/20 text-rose-400 flex items-center justify-center border border-rose-500/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>تأكيد الحذف النهائي والأبدي</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full font-bold">
                  Zero Retention
                </span>
              </h2>
              <p className="text-xs text-rose-300/80">
                سيتم إبادة وحذف جميع بيانات البوت نهائياً ولا يمكن استرجاعها
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="text-gray-400 hover:text-white p-2 rounded-xl bg-[#1e1e2d] hover:bg-[#28283d] transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Target Bot Identity Box */}
          <div className="bg-[#1a1420] border border-rose-500/30 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white">{bot.name}</div>
              <div className="text-xs text-rose-400 font-mono">@{bot.botRealName || bot.name}</div>
              <div className="text-[11px] text-gray-400 font-mono mt-1">ID: {bot.id} | Room: {bot.roomId}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
              <Trash2 className="w-5 h-5" />
            </div>
          </div>

          {/* Destruction Checklist */}
          <div className="space-y-2 text-xs">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>ما الذي سيحدث فور الضغط على تأكيد الحذف؟</span>
            </div>
            <div className="bg-[#0f0f18] border border-[#222234] rounded-xl p-3 space-y-2 text-gray-300 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">1.</span>
                <span><b>إنهاء وفصل الاتصال فوراً:</b> سيتم طرد وقتل عملية البوت البرمجية وفصله من سيرفر Highrise فوراً.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">2.</span>
                <span><b>مسح ملفات التخزين:</b> سيتم مسح ملف التكوين والإعدادات <code>bot_data_{bot.id}.json</code> نهائياً من القرص الصلب.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">3.</span>
                <span><b>حذف التوكن والأذونات:</b> سيتم تدمير الـ API Token وقوائم المشرفين والرسائل من قاعدة بيانات السيرفر.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-rose-400 font-bold">4.</span>
                <span><b>تطهير الذاكرة والمتصفح:</b> لن تتبقى أي معلومة أو سجل أو أثر متعلق بهذا البوت على الإطلاق.</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-2 text-xs text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>هذا الإجراء نهائي ولا يمكن التراجع عنه أو استعادة البوت بعد حذفه.</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0f0f18] border-t border-[#232336] flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 bg-[#1f1f2e] hover:bg-[#2a2a3e] text-gray-300 text-xs rounded-xl font-medium transition-all"
          >
            إلغاء التراجع
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-5 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isDeleting ? 'جاري التدمير والحذف النهائي...' : 'تأكيد الحذف النهائي والأبدي 💥'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
