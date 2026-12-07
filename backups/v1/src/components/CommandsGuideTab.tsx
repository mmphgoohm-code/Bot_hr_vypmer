import React, { useState, useEffect, useMemo } from 'react';
import { 
  Terminal, 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  RotateCcw, 
  Check, 
  Save, 
  Zap, 
  Shield, 
  MessageSquare, 
  Sparkles, 
  HelpCircle, 
  Play, 
  Filter, 
  Eye, 
  CheckCircle2, 
  AlertCircle,
  Copy,
  ExternalLink,
  Layers,
  Flame,
  UserCheck
} from 'lucide-react';
import { BotCommandDefinition, RoleLevel } from '../types';
import { DEFAULT_BOT_COMMANDS } from '../constants/defaultCommands';

interface CommandsGuideTabProps {
  onSendAction?: (command: string, payload: any) => void;
  botName?: string;
  isBotRunning?: boolean;
}

export const CommandsGuideTab: React.FC<CommandsGuideTabProps> = ({
  onSendAction,
  botName = 'البوت',
  isBotRunning = false
}) => {
  const [commands, setCommands] = useState<BotCommandDefinition[]>(DEFAULT_BOT_COMMANDS);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Edit / Add Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editingCommand, setEditingCommand] = useState<Partial<BotCommandDefinition> | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [formNameAr, setFormNameAr] = useState('');
  const [formCommand, setFormCommand] = useState('');
  const [formAliases, setFormAliases] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formResponseTemplate, setFormResponseTemplate] = useState('');
  const [formCategory, setFormCategory] = useState<'social' | 'teleport' | 'moderation' | 'outfits' | 'dances' | 'info' | 'custom'>('social');
  const [formRoleLevel, setFormRoleLevel] = useState<RoleLevel>(1);
  const [formActionType, setFormActionType] = useState('reply');
  const [formEnabled, setFormEnabled] = useState(true);

  // Load commands from API on mount
  useEffect(() => {
    fetchCommands();
  }, []);

  const fetchCommands = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/commands');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setCommands(data);
        } else {
          setCommands(DEFAULT_BOT_COMMANDS);
        }
      }
    } catch (e) {
      console.error('Failed to load commands:', e);
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 3500);
  };

  // Filter commands
  const filteredCommands = useMemo(() => {
    return commands.filter(cmd => {
      // Category filter
      if (selectedCategory !== 'all' && cmd.category !== selectedCategory) {
        return false;
      }
      // Role filter
      if (selectedRole !== 'all' && String(cmd.requiredRoleLevel) !== selectedRole) {
        return false;
      }
      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const matchName = (cmd.nameAr || '').toLowerCase().includes(q);
      const matchDesc = (cmd.description || '').toLowerCase().includes(q);
      const matchResp = (cmd.responseTemplate || '').toLowerCase().includes(q);
      const matchTriggers = (cmd.triggers || []).some(t => t.toLowerCase().includes(q));
      const matchId = (cmd.id || '').toLowerCase().includes(q);

      return matchName || matchDesc || matchResp || matchTriggers || matchId;
    });
  }, [commands, selectedCategory, selectedRole, searchQuery]);

  // Open Edit Modal
  const handleOpenEdit = (cmd: BotCommandDefinition) => {
    setEditingCommand(cmd);
    setIsCreatingNew(false);
    setFormNameAr(cmd.nameAr);
    setFormCommand(cmd.triggers?.[0] || '');
    setFormAliases((cmd.triggers || []).slice(1).join(', '));
    setFormDescription(cmd.description || '');
    setFormResponseTemplate(cmd.responseTemplate || '');
    setFormCategory(cmd.category || 'social');
    setFormRoleLevel(cmd.requiredRoleLevel || 1);
    setFormActionType(cmd.actionType || 'reply');
    setFormEnabled(cmd.enabled !== false);
    setFormError('');
    setIsEditing(true);
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingCommand(null);
    setIsCreatingNew(true);
    setFormNameAr('');
    setFormCommand('');
    setFormAliases('');
    setFormDescription('');
    setFormResponseTemplate('');
    setFormCategory('custom');
    setFormRoleLevel(1);
    setFormActionType('reply');
    setFormEnabled(true);
    setFormError('');
    setIsEditing(true);
  };

  // Toggle Command Enable/Disable
  const handleToggleCommand = async (cmdId: string, currentEnabled: boolean) => {
    const updated = commands.map(c => {
      if (c.id === cmdId) {
        return { ...c, enabled: !currentEnabled, updatedAt: Date.now() };
      }
      return c;
    });
    setCommands(updated);

    try {
      await fetch('/api/commands', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commands: updated })
      });
      showNotification(`تم ${!currentEnabled ? 'تفعيل' : 'تعطيل'} الأمر وتحديثه لجميع البوتات فوراً ⚡`, 'success');
    } catch (e) {
      showNotification('فشل حفظ التعديل عبر الخادم', 'error');
    }
  };

  // Save Modal Form
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formCommand.trim()) {
      setFormError('يرجى تحديد كلمة الأمر الأساسية (مثل: كف أو رقصة أو هيلب)');
      return;
    }
    if (!formNameAr.trim()) {
      setFormError('يرجى إدخال اسم أو عنوان وصفي للأمر');
      return;
    }

    const rawAliases = formAliases
      .split(/[,،\n]+/)
      .map(a => a.trim())
      .filter(Boolean);

    const allTriggers = Array.from(new Set([formCommand.trim(), ...rawAliases]));

    const targetId = isCreatingNew
      ? `cmd_custom_${Date.now()}`
      : editingCommand?.id || `cmd_${Date.now()}`;

    const updatedCmd: BotCommandDefinition = {
      id: targetId,
      nameAr: formNameAr.trim(),
      category: formCategory,
      description: formDescription.trim(),
      triggers: allTriggers,
      responseTemplate: formResponseTemplate.trim() || undefined,
      requiredRoleLevel: formRoleLevel,
      enabled: formEnabled,
      actionType: formActionType,
      isCustom: isCreatingNew || editingCommand?.isCustom || false,
      updatedAt: Date.now(),
      createdAt: editingCommand?.createdAt || Date.now()
    };

    let updatedList: BotCommandDefinition[];
    if (isCreatingNew) {
      updatedList = [updatedCmd, ...commands];
    } else {
      updatedList = commands.map(c => c.id === targetId ? updatedCmd : c);
    }

    setCommands(updatedList);
    setIsEditing(false);

    try {
      await fetch('/api/commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCmd)
      });
      showNotification('✅ تم حفظ الأمر وتطبيقه فورياً على جميع البوتات الشغالة في Highrise!', 'success');
    } catch (e) {
      showNotification('فشل الحفظ عبر الخادم', 'error');
    }
  };

  // Delete Custom Command
  const handleDeleteCommand = async (cmdId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الأمر نهائياً من دليل الأوامر؟')) return;

    const updated = commands.filter(c => c.id !== cmdId);
    setCommands(updated);

    try {
      await fetch(`/api/commands/${cmdId}`, { method: 'DELETE' });
      showNotification('🗑️ تم حذف الأمر وتحديث جميع البوتات بنجاح.', 'info');
    } catch (e) {
      showNotification('فشل الحذف من الخادم', 'error');
    }
  };

  // Reset to Defaults
  const handleResetToDefaults = async () => {
    if (!confirm('هل أنت متأكد من استعادة كافة الأوامر والردود الافتراضية الأصلية؟ ستتم إعادة ضبط جميع الأوامر لجميع البوتات.')) return;

    try {
      const res = await fetch('/api/commands/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setCommands(data.commands || DEFAULT_BOT_COMMANDS);
        showNotification('🔄 تمت استعادة جميع أوامر وردود البوت الافتراضية بنجاح!', 'success');
      }
    } catch (e) {
      showNotification('فشل الاستعادة', 'error');
    }
  };

  // Role Badge Helper
  const getRoleBadge = (level: RoleLevel) => {
    switch (level) {
      case 5:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">👑✨ المالك الروحي</span>;
      case 4:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">👑 مالك الغرفة</span>;
      case 3:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">🛡️ المشرفين</span>;
      case 2:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">⭐ VIP</span>;
      case 1:
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">👥 الجميع</span>;
    }
  };

  // Category Badge Helper
  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'social':
        return <span className="text-xs px-2 py-0.5 rounded bg-pink-500/10 text-pink-400 border border-pink-500/20">تفاعل ومرح 💬</span>;
      case 'teleport':
        return <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">انتقال وطيران 🚀</span>;
      case 'moderation':
        return <span className="text-xs px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">إشراف وحماية 🛡️</span>;
      case 'dances':
        return <span className="text-xs px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">رقصات وحركات 💃</span>;
      case 'outfits':
        return <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">أطقم وسكنات 👗</span>;
      case 'info':
        return <span className="text-xs px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">معلومات وإحصائيات 📊</span>;
      default:
        return <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">أمر مخصص ✨</span>;
    }
  };

  return (
    <div id="commands_guide_tab_root" className="space-y-6 text-slate-100 font-sans" dir="rtl">
      {/* Toast Notification */}
      {statusMessage && (
        <div className={`p-4 rounded-xl flex items-center justify-between text-sm font-medium border shadow-lg transition-all animate-in fade-in slide-in-from-top-2 ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-950/80 border-emerald-500/30 text-emerald-200' 
            : statusMessage.type === 'error' 
            ? 'bg-red-950/80 border-red-500/30 text-red-200' 
            : 'bg-blue-950/80 border-blue-500/30 text-blue-200'
        }`}>
          <div className="flex items-center gap-3">
            {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-red-400" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-white text-xs">إغلاق</button>
        </div>
      )}

      {/* Header Banner & Slap Command Spotlight */}
      <div className="bg-gradient-to-r from-purple-950/60 via-slate-900 to-indigo-950/60 border border-purple-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>نظام دليل الأوامر والردود الحية المباشر لجميع البوتات</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
              <Terminal className="w-7 h-7 text-purple-400" />
              <span>دليل أوامر وردود البوتات (إمكانية تعديل وحفظ فورية)</span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              تحكّم بجميع أوامر البوتات وردودها التلقائية من مكان واحد. أي تعديل أو أمر جديد تقوم بحفظه هنا <span className="text-purple-300 font-semibold underline">يطبق وينعكس فوراً على جميع البوتات الشغالة في اللعبة</span> بدون الحاجة لإعادة التشغيل!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-medium text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة أمر مخصص جديد</span>
            </button>
            <button
              onClick={handleResetToDefaults}
              className="px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700/90 text-slate-300 hover:text-white border border-slate-700 rounded-xl font-medium text-sm flex items-center gap-2 transition-all"
              title="استعادة الأوامر الافتراضية"
            >
              <RotateCcw className="w-4 h-4 text-slate-400" />
              <span>استعادة الافتراضي</span>
            </button>
          </div>
        </div>

        {/* Feature Spotlight: Slap Command */}
        <div className="mt-6 pt-5 border-t border-purple-500/20 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-3.5 flex items-start gap-3">
            <div className="p-2 bg-red-500/10 rounded-lg text-red-400 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-purple-300 mb-1 flex items-center gap-1.5">
                <span>أمر الكف المزدوج التفاعلي</span>
                <span className="text-[10px] bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded">حصري</span>
              </div>
              <p className="text-xs text-slate-300">
                اكتب <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300 font-mono">كف @user</code> ليرقص الفاعل رقصة الصفعة <span className="text-red-400 font-semibold">(emote-slap)</span> والمضروب رقصة البرد والرجفة <span className="text-blue-400 font-semibold">(emote-cold)</span>!
              </p>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-3.5 flex items-start gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-indigo-300 mb-1">المزامنة الفورية (Instant Sync)</div>
              <p className="text-xs text-slate-300">
                عند حفظ أي أمر أو تغيير رده أو اختصاره، يتم بثه فوراً عبر قناة IPC لكل البوتات المتصلة دون أي انقطاع.
              </p>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-purple-500/20 rounded-xl p-3.5 flex items-start gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-300 mb-1">حماية الرتب التلقائية</div>
              <p className="text-xs text-slate-300">
                الأوامر الحساسة (السجن، الحظر، الكتم، التعيين) محمية برتب المشرفين والمالك الروحي <span className="text-emerald-300 font-semibold">(@XZRZo_oBANX)</span> تلقائياً.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالاسم، الأمر، الرد أو الكلمة..."
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pr-10 pl-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
          />
        </div>

        {/* Categories Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: 'الكل' },
            { id: 'social', label: 'تفاعل 💬' },
            { id: 'teleport', label: 'انتقال 🚀' },
            { id: 'moderation', label: 'حماية 🛡️' },
            { id: 'dances', label: 'رقصات 💃' },
            { id: 'outfits', label: 'أطقم 👗' },
            { id: 'info', label: 'معلومات 📊' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Roles Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <span className="text-xs text-slate-400 whitespace-nowrap">الرتبة:</span>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
          >
            <option value="all">جميع الرتب</option>
            <option value="1">الجميع (Level 1)</option>
            <option value="2">VIP (Level 2)</option>
            <option value="3">المشرفين (Level 3)</option>
            <option value="4">مالك الغرفة (Level 4)</option>
            <option value="5">المالك الروحي (Level 5)</option>
          </select>
        </div>
      </div>

      {/* Commands Grid */}
      {loading ? (
        <div className="py-16 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm">جاري تحميل دليل الأوامر والردود...</p>
        </div>
      ) : filteredCommands.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
          <Terminal className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">لم يتم العثور على أوامر مطابقة</h3>
          <p className="text-xs text-slate-500 mt-1">جرب البحث بكلمة أخرى أو تغيير الفلاتر المحددة أعلاه.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCommands.map((cmd) => (
            <div
              key={cmd.id}
              className={`bg-slate-900/90 border rounded-2xl p-5 flex flex-col justify-between transition-all hover:border-purple-500/40 hover:shadow-xl hover:shadow-purple-950/20 group relative ${
                cmd.enabled !== false ? 'border-slate-800' : 'border-slate-800/40 opacity-60 bg-slate-950/40'
              }`}
            >
              {/* Card Header */}
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-base group-hover:text-purple-300 transition-colors">
                        {cmd.nameAr}
                      </span>
                      {cmd.isCustom && (
                        <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded border border-purple-500/30">
                          مخصص
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {getCategoryBadge(cmd.category)}
                      {getRoleBadge(cmd.requiredRoleLevel || 1)}
                    </div>
                  </div>

                  {/* Enable/Disable Toggle */}
                  <button
                    onClick={() => handleToggleCommand(cmd.id, cmd.enabled !== false)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      cmd.enabled !== false ? 'bg-purple-600' : 'bg-slate-700'
                    }`}
                    title={cmd.enabled !== false ? 'تعطيل الأمر' : 'تفعيل الأمر'}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        cmd.enabled !== false ? '-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-400 mb-4 leading-relaxed line-clamp-2">
                  {cmd.description}
                </p>

                {/* Triggers Tags */}
                <div className="mb-4">
                  <span className="text-[11px] text-slate-500 block mb-1.5 font-medium">الكلمات المشغلة للأمر (Triggers):</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(cmd.triggers || []).map((t, idx) => (
                      <span
                        key={idx}
                        className={`text-xs px-2 py-0.5 rounded-md font-mono ${
                          idx === 0 
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold' 
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Response Template Preview */}
                {cmd.responseTemplate && (
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 mb-4">
                    <span className="text-[10px] text-slate-500 block mb-1">الرد التلقائي للشات:</span>
                    <p className="text-xs text-slate-300 font-medium break-words">
                      {cmd.responseTemplate}
                    </p>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 mt-2">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(cmd)}
                    className="p-2 text-slate-400 hover:text-purple-300 hover:bg-purple-500/10 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
                    title="تعديل الأمر والرد"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>
                  {cmd.isCustom && (
                    <button
                      onClick={() => handleDeleteCommand(cmd.id)}
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors text-xs"
                      title="حذف الأمر"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Test Command Button */}
                {onSendAction && isBotRunning && (
                  <button
                    onClick={() => {
                      const trigger = cmd.triggers?.[0] || '';
                      if (cmd.actionType === 'reply' && cmd.responseTemplate) {
                        onSendAction('chat', { message: cmd.responseTemplate.replace(/{sender}/g, 'المسؤول') });
                        showNotification(`تم إرسال رد تجريبي للأمر "${trigger}" للشات 🚀`, 'info');
                      } else {
                        showNotification(`الأمر "${trigger}" متاح للتجربة مباشرة عبر شات اللعبة! ✨`, 'info');
                      }
                    }}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-purple-900/40 text-purple-300 border border-slate-700 hover:border-purple-500/40 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5"
                  >
                    <Play className="w-3 h-3" />
                    <span>تجربة</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Add Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-purple-500/30 rounded-2xl w-full max-w-xl p-6 shadow-2xl relative overflow-hidden" dir="rtl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-purple-400" />
                <span>{isCreatingNew ? 'إضافة أمر ورد مخصص جديد' : 'تعديل الأمر والرد التلقائي'}</span>
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg text-sm"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 mb-4 rounded-xl bg-red-950/80 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    عنوان أو اسم الأمر <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formNameAr}
                    onChange={(e) => setFormNameAr(e.target.value)}
                    placeholder="مثال: أمر الكف السريع، ترحيب خاص..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    القسم / الفئة
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e: any) => setFormCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                  >
                    <option value="social">تفاعل ومرح 💬</option>
                    <option value="teleport">انتقال وطيران 🚀</option>
                    <option value="moderation">إشراف وحماية 🛡️</option>
                    <option value="dances">رقصات وحركات 💃</option>
                    <option value="outfits">أطقم وسكنات 👗</option>
                    <option value="info">معلومات وإحصائيات 📊</option>
                    <option value="custom">مخصص ✨</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    كلمة الأمر الأساسية <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formCommand}
                    onChange={(e) => setFormCommand(e.target.value)}
                    placeholder="مثال: كف، صفع، مساعدة"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-purple-300 font-mono focus:outline-none focus:border-purple-500"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">الكلمة التي يكتبها اللاعب في الشات لتشغيل الأمر</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    مرادفات واختصارات أخرى (Aliases)
                  </label>
                  <input
                    type="text"
                    value={formAliases}
                    onChange={(e) => setFormAliases(e.target.value)}
                    placeholder="مثال: صفع, slap, كفخ"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">افصل بين الكلمات بفواصل (,)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  الوصف والتفاصيل
                </label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="شرح مختصر لما يفعله هذا الأمر..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  الرد التلقائي للشات (Response Template)
                </label>
                <input
                  type="text"
                  value={formResponseTemplate}
                  onChange={(e) => setFormResponseTemplate(e.target.value)}
                  placeholder="مثال: 👋 صفق @{sender} اللاعب @{target} كف طيّر فيوزه! 🥶"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  يمكنك استخدام المتغيرات التلقائية: <code className="text-purple-400">{'{sender}'}</code> (اسم الكاتب), <code className="text-purple-400">{'{target}'}</code> (اسم المستهدف), <code className="text-purple-400">{'{role}'}</code> (رتبته).
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    الرتبة المطلوبة للصلاحية
                  </label>
                  <select
                    value={formRoleLevel}
                    onChange={(e) => setFormRoleLevel(Number(e.target.value) as RoleLevel)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500"
                  >
                    <option value={1}>👥 الجميع (المستوى 1)</option>
                    <option value={2}>⭐ أعضاء VIP (المستوى 2)</option>
                    <option value={3}>🛡️ مشرفو الغرفة (المستوى 3)</option>
                    <option value={4}>👑 مالك الغرفة (المستوى 4)</option>
                    <option value={5}>👑✨ المالك الروحي (المستوى 5)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    نوع الإجراء (Action Type)
                  </label>
                  <select
                    value={formActionType}
                    onChange={(e) => setFormActionType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500"
                  >
                    <option value="reply">رد نصي في الشات (Reply)</option>
                    <option value="slap">كف مزدوج (Slapper: slap, Target: cold)</option>
                    <option value="dance">رقصة / حركية (Dance/Emote)</option>
                    <option value="outfit">طقم / مظهر (Outfit)</option>
                    <option value="custom">إجراء مخصص (Custom Script)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="form_enabled_check"
                  checked={formEnabled}
                  onChange={(e) => setFormEnabled(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-purple-600 focus:ring-purple-500 w-4 h-4"
                />
                <label htmlFor="form_enabled_check" className="text-xs text-slate-300 select-none cursor-pointer">
                  تفعيل هذا الأمر فوراً للبوتات
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-sm font-medium shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ وتطبيق فوراً</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
