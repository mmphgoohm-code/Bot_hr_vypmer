import React, { useState } from 'react';
import { 
  Play, Square, RefreshCw, Settings, Trash2, Code2, Sliders, Shield, 
  Radio, Key, Link as LinkIcon, Sparkles, Check, AlertTriangle, ArrowRight, 
  Server, Zap, Globe, ShieldCheck, Download, HardDrive, Cpu, ExternalLink, Copy,
  MessageSquareLock
} from 'lucide-react';
import { Bot as BotType } from '../types';

interface BotsOverviewProps {
  bots: BotType[];
  selectedBotId: string | null;
  onSelectBot: (bot: BotType) => void;
  onStartBot: (id: string) => void;
  onStopBot: (id: string) => void;
  onRestartBot: (id: string) => void;
  onStartAllBots?: () => void;
  onStopAllBots?: () => void;
  onRestartAllBots?: () => void;
  onEditBot: (bot: BotType) => void;
  onRequestDeleteBot: (bot: BotType) => void;
  onNavigateTab: (tab: string) => void;
  onOpenAddModal: () => void;
  onOpenHostingModal?: () => void;
  onExportRunner?: (bot: BotType) => void;
}

export const BotsOverview: React.FC<BotsOverviewProps> = ({
  bots,
  selectedBotId,
  onSelectBot,
  onStartBot,
  onStopBot,
  onRestartBot,
  onStartAllBots,
  onStopAllBots,
  onRestartAllBots,
  onEditBot,
  onRequestDeleteBot,
  onNavigateTab,
  onOpenAddModal,
  onOpenHostingModal,
  onExportRunner
}) => {
  const [copiedPingUrl, setCopiedPingUrl] = useState(false);
  const [testingBotId, setTestingBotId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, {
    success: boolean;
    message: string;
    roomName?: string;
    botRealName?: string;
    botUserId?: string;
    pingMs?: number;
    commandsProcessed?: number;
    botStatus?: string;
  }>>({});

  const handleTestConnection = async (e: React.MouseEvent, botId: string) => {
    e.stopPropagation();
    setTestingBotId(botId);
    try {
      const res = await fetch(`/api/bots/${botId}/test-connection`, { method: 'POST' });
      const data = await res.json();
      setTestResults(prev => ({
        ...prev,
        [botId]: {
          success: data.success,
          message: data.message,
          roomName: data.roomName,
          botRealName: data.botRealName,
          botUserId: data.botUserId,
          pingMs: data.pingMs,
          commandsProcessed: data.commandsProcessed,
          botStatus: data.botStatus
        }
      }));
    } catch (err: any) {
      setTestResults(prev => ({
        ...prev,
        [botId]: { success: false, message: `فشل الاتصال بالسيرفر: ${err.message}` }
      }));
    } finally {
      setTestingBotId(null);
    }
  };

  if (bots.length === 0) {
    return (
      <div className="bg-[#181824] border border-[#27273a] rounded-2xl p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-16 h-16 bg-purple-500/10 text-purple-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-purple-500/20">
          <Radio className="w-8 h-8 animate-pulse" />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">لا يوجد بوتات مسجلة حالياً</h3>
        <p className="text-xs text-gray-400 mb-6 leading-relaxed">
          قم بإنشاء وتوصيل بوت هايرايز الأول أو تشغيله بسيرفر خارجي مع الحفظ الدائم للبيانات.
        </p>
        <button
          onClick={onOpenAddModal}
          className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-purple-600/30 inline-flex items-center gap-2"
        >
          إضافة بوت جديد الآن ⚡
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Fast Action Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>لوحة إدارة وتحكم البوتات</span>
            <span className="text-xs font-normal text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full">
              {bots.length} بوتات مسجلة
            </span>
          </h2>
          <p className="text-xs text-gray-400">
            تحكم كامل، تشغيل في سيرفرات خارجية، حفظ واسترجاع البيانات، وحذف نهائي شامل
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
          {onStartAllBots && (
            <button
              onClick={onStartAllBots}
              className="bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shadow-emerald-950/30"
              title="تشغيل وإدخال جميع البوتات المسجلة إلى غرفها فوراً"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>تشغيل كافة البوتات</span>
            </button>
          )}

          {onStopAllBots && (
            <button
              onClick={onStopAllBots}
              className="bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shadow-rose-950/30"
              title="إيقاف وخروج كافة البوتات من الغرف فوراً"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>إيقاف كافة البوتات</span>
            </button>
          )}

          {onRestartAllBots && (
            <button
              onClick={onRestartAllBots}
              className="bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
              title="تنشيط وإعادة اتصال جميع البوتات"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>تنشيط الكل</span>
            </button>
          )}

          {onOpenHostingModal && (
            <button
              onClick={onOpenHostingModal}
              className="bg-[#1b1b2d] hover:bg-[#25253d] border border-[#2d2d48] text-indigo-300 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Cpu className="w-4 h-4 text-indigo-400" />
              <span>سيرفرات خارجية & نسخ احتياطي</span>
            </button>
          )}

          <button
            onClick={onOpenAddModal}
            className="bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-purple-600/30"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>إضافة بوت جديد</span>
          </button>
        </div>
      </div>

      {/* 24/7 Ultra Reliability Banner */}
      <div className="bg-gradient-to-r from-purple-950/40 via-[#16162a] to-indigo-950/40 border border-purple-500/30 rounded-2xl p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30 shrink-0">
            <Zap className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>نظام البقاء 24/7 والحراسة والاتصال الخارجي نشط</span>
              <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                Daemon Active & Guarded
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">
              البوتات تعمل كعمليات خلفية دائمة مع نبضات بروتوكول Highrise المتوافقة وحارس استرجاع فوري عند إغلاق المتصفح.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const url = `${window.location.origin}/api/ping`;
              navigator.clipboard.writeText(url);
              setCopiedPingUrl(true);
              setTimeout(() => setCopiedPingUrl(false), 2500);
            }}
            className="text-xs text-indigo-300 hover:text-white bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5"
            title="نسخ رابط التحقق الخارجي لاستخدامه في خدمات Uptime لإبقاء السيرفر نشطاً للأبد"
          >
            {copiedPingUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">تم نسخ رابط 24/7 Keep-Alive!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span>نسخ رابط 24/7 Uptime</span>
              </>
            )}
          </button>

          {onOpenHostingModal && (
            <button
              onClick={onOpenHostingModal}
              className="text-xs text-purple-300 hover:text-white bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1"
            >
              <span>دليل الاستضافة والنسخ الاحتياطي</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </button>
          )}
        </div>
      </div>

      {/* Bot Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {bots.map((bot) => {
          const isSelected = bot.id === selectedBotId;

          return (
            <div
              key={bot.id}
              onClick={() => onSelectBot(bot)}
              className={`bg-[#181824] border transition-all rounded-2xl p-5 relative overflow-hidden cursor-pointer ${
                isSelected
                  ? 'border-purple-500/80 shadow-xl shadow-purple-500/10 bg-[#1d1d2c]'
                  : 'border-[#26263a] hover:border-gray-700'
              }`}
            >
              {/* Header Status & Name */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg ${
                    bot.status === 'running'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : bot.status === 'reconnecting'
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  }`}>
                    <Radio className={`w-5 h-5 ${bot.status === 'running' || bot.status === 'reconnecting' ? 'animate-pulse' : ''}`} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">{bot.name}</h3>
                    <p className="text-xs text-purple-400 font-mono">@{bot.botRealName || bot.name}</p>
                  </div>
                </div>

                {/* Status Badge */}
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${
                  bot.status === 'running'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : bot.status === 'reconnecting'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                }`}>
                  {bot.status === 'running' ? '🟢 متصل بالغرفة' : bot.status === 'reconnecting' ? '🟡 إعادة الاتصال تلقائياً...' : '🔴 متوقف'}
                </span>
              </div>

              {/* Bot Info List */}
              <div className="bg-[#11111a] border border-[#222234] rounded-xl p-3 space-y-1.5 text-xs text-gray-400 mb-3 font-mono">
                {bot.roomName && (
                  <div className="flex items-center justify-between bg-emerald-500/5 border border-emerald-500/10 px-2 py-1 rounded-lg">
                    <span className="text-emerald-400 font-sans font-semibold flex items-center gap-1">🏠 الغرفة:</span>
                    <span className="text-white font-sans font-bold truncate max-w-[160px]">{bot.roomName}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 flex items-center gap-1"><LinkIcon className="w-3 h-3" /> معرف الغرفة:</span>
                  <span className="text-gray-300 truncate max-w-[150px]">{bot.roomId}</span>
                </div>
                {bot.inviteId && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Invite ID:</span>
                    <span className="text-gray-300">{bot.inviteId}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 flex items-center gap-1"><Key className="w-3 h-3" /> Token:</span>
                  <span className="text-gray-500">••••••••{(bot.apiToken || '').slice(-4)}</span>
                </div>
              </div>

              {/* Live Test Connection Button & Detailed Results */}
              <div className="mb-3">
                <button
                  type="button"
                  onClick={(e) => handleTestConnection(e, bot.id)}
                  disabled={testingBotId === bot.id}
                  className="w-full bg-purple-600/15 hover:bg-purple-600/25 text-purple-300 border border-purple-500/30 font-medium py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>{testingBotId === bot.id ? 'جاري فحص التوكن والاتصال...' : 'اختبار صحة التوكن والاتصال ⚡'}</span>
                </button>

                {testResults[bot.id] && (
                  <div className={`mt-2.5 p-3 rounded-xl text-xs leading-relaxed border ${
                    testResults[bot.id].success
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                  }`}>
                    {testResults[bot.id].success ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-400 border-b border-emerald-500/20 pb-1.5">
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>تم التحقق والاتصال باللعبة بنجاح! ⚡</span>
                        </div>

                        <div className="grid grid-cols-1 gap-1.5 bg-black/40 p-2.5 rounded-lg border border-emerald-500/20 font-sans">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-400 text-[11px]">🏠 اسم الغرفة:</span>
                            <span className="text-white font-bold text-xs truncate max-w-[170px]">
                              {testResults[bot.id].roomName || bot.roomName || 'غرفة Highrise الرسمية'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-400 text-[11px]">🤖 اسم البوت في اللعبة:</span>
                            <span className="text-purple-300 font-bold font-mono text-xs">
                              @{testResults[bot.id].botRealName || bot.botRealName || bot.name}
                            </span>
                          </div>

                          {testResults[bot.id].pingMs !== undefined && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5 text-[11px]">
                              <span className="text-gray-400">⚡ سرعة الاستجابة (Ping):</span>
                              <span className="text-emerald-300 font-mono font-semibold">{testResults[bot.id].pingMs}ms</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{testResults[bot.id].message}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Action Controls */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#242438]">
                {/* Start / Stop Toggle */}
                {bot.status !== 'stopped' ? (
                  <button
                    onClick={(e) => { e.stopPropagation(); onStopBot(bot.id); }}
                    title="إيقاف البوت وخروجه من الغرفة فوراً"
                    className="flex-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-semibold py-1.5 px-3 rounded-xl border border-rose-500/30 text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>إيقاف</span>
                  </button>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); onStartBot(bot.id); }}
                    title="تشغيل البوت ودخوله للغرفة"
                    className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-semibold py-1.5 px-3 rounded-xl border border-emerald-500/30 text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>تشغيل</span>
                  </button>
                )}

                <button
                  onClick={(e) => { e.stopPropagation(); onRestartBot(bot.id); }}
                  title="إعادة تشغيل العملية"
                  className="p-2 bg-[#212132] hover:bg-[#2c2c42] text-amber-400 rounded-xl transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>

                {/* Export External Standalone Runner */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onExportRunner) onExportRunner(bot);
                    else window.open(`/api/bots/${bot.id}/export-runner`, '_blank');
                  }}
                  title="تصدير وتشغيل في سيرفر خارجي مستقل (VPS / PM2)"
                  className="p-2 bg-[#212132] hover:bg-indigo-600/30 text-indigo-300 rounded-xl transition-all"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={(e) => { e.stopPropagation(); onEditBot(bot); }}
                  title="تعديل البيانات"
                  className="p-2 bg-[#212132] hover:bg-[#2c2c42] text-gray-300 rounded-xl transition-all"
                >
                  <Settings className="w-4 h-4" />
                </button>

                {/* Permanent Delete Trigger */}
                <button
                  onClick={(e) => { e.stopPropagation(); onRequestDeleteBot(bot); }}
                  title="حذف نهائي وأبدي وشامل"
                  className="p-2 bg-[#212132] hover:bg-rose-900/40 text-rose-400 rounded-xl transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Extra Navigation Shortcuts */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  onClick={(e) => { e.stopPropagation(); onSelectBot(bot); onNavigateTab('dms'); }}
                  className="bg-purple-600/15 hover:bg-purple-600/25 text-purple-300 p-1.5 rounded-lg text-center flex items-center justify-center gap-1 border border-purple-500/30"
                  title="صندوق رسائل الخاص (DMs)"
                >
                  <MessageSquareLock className="w-3 h-3 text-purple-400" />
                  <span>ردود الخاص</span>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onSelectBot(bot); onNavigateTab('control'); }}
                  className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 p-1.5 rounded-lg text-center flex items-center justify-center gap-1 border border-indigo-500/20"
                >
                  <Sliders className="w-3 h-3" />
                  <span>مركز التحكم</span>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onSelectBot(bot); onNavigateTab('code'); }}
                  className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 p-1.5 rounded-lg text-center flex items-center justify-center gap-1 border border-purple-500/20"
                >
                  <Code2 className="w-3 h-3" />
                  <span>محرر الأكواد</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
