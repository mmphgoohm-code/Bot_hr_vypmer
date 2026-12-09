/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Highrise Multi-Bot Management System App
 */

import React, { useState, useEffect, useRef } from 'react';
import { Bot, BotConfig, BotLog, RoomPlayer, BotSupervisionMetrics } from './types';
import { Navbar } from './components/Navbar';
import { BotManagerModal } from './components/BotManagerModal';
import { Hosting247GuideModal } from './components/Hosting247GuideModal';
import { DeleteBotModal } from './components/DeleteBotModal';
import { BotsOverview } from './components/BotsOverview';
import { WelcomeGoodbyeTab } from './components/WelcomeGoodbyeTab';
import { PeriodicBroadcastTab } from './components/PeriodicBroadcastTab';
import { CodeEditorTab } from './components/CodeEditorTab';
import { LiveControlPanelTab } from './components/LiveControlPanelTab';
import { LiveConsoleTab } from './components/LiveConsoleTab';
import { EmotesGuideTab } from './components/EmotesGuideTab';
import { OutfitsGuideTab } from './components/OutfitsGuideTab';
import { CommandsGuideTab } from './components/CommandsGuideTab';
import { BotDmsGuideTab } from './components/BotDmsGuideTab';
import { DEFAULT_BOT_CONFIG, mergeWithDefaultConfig } from './constants/defaultConfig';
import {
  getStoredBots,
  saveStoredBots,
  getStoredSelectedBotId,
  saveStoredSelectedBotId,
  getStoredActiveTab,
  saveStoredActiveTab,
  getStoredBotConfig,
  saveStoredBotConfig,
  removeStoredBot,
  getDeletedBotsBlacklist
} from './utils/localStorageCache';
import { LayoutDashboard, HeartHandshake, Radio, Code2, Sliders, Terminal, Plus, AlertCircle, Music, Bot as BotIcon, Loader2, Shirt, MessageSquareLock, X } from 'lucide-react';

export default function App() {
  // Load initial states directly from LocalStorage for instant rendering
  const [bots, setBots] = useState<Bot[]>(() => getStoredBots());
  const [selectedBotId, setSelectedBotId] = useState<string | null>(() => getStoredSelectedBotId());
  const [activeTab, setActiveTab] = useState<string>(() => {
    const saved = getStoredActiveTab('overview');
    return saved === 'ai' ? 'overview' : saved;
  });
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isHostingModalOpen, setIsHostingModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [botToDelete, setBotToDelete] = useState<Bot | null>(null);
  const [editingBot, setEditingBot] = useState<Bot | null>(null);

  // Bot Specific Live State
  const [botConfig, setBotConfig] = useState<BotConfig>(() => {
    const initialId = getStoredSelectedBotId() || (getStoredBots().length > 0 ? getStoredBots()[0].id : null);
    const cachedConfig = getStoredBotConfig(initialId);
    return cachedConfig || DEFAULT_BOT_CONFIG;
  });
  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(false);
  const [logs, setLogs] = useState<BotLog[]>([]);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [metrics, setMetrics] = useState<BotSupervisionMetrics | undefined>(undefined);

  const sseRef = useRef<EventSource | null>(null);

  // Selected Bot object (falls back to first bot if selectedBotId is unset or invalid)
  const selectedBot = bots.find(b => b.id === selectedBotId) || (bots.length > 0 ? bots[0] : null);

  // Synchronize activeTab to LocalStorage
  useEffect(() => {
    saveStoredActiveTab(activeTab);
  }, [activeTab]);

  // Synchronize selectedBotId to LocalStorage
  useEffect(() => {
    if (selectedBotId) {
      saveStoredSelectedBotId(selectedBotId);
    }
  }, [selectedBotId]);

  // 1. Initial & Polling Load Bots List with LocalStorage Backup Merge Sync
  const fetchBots = async () => {
    const cachedBots = getStoredBots();
    const deletedSet = getDeletedBotsBlacklist();
    try {
      const res = await fetch('/api/bots');
      if (res.ok) {
        const rawData = await res.json();
        const serverBots: Bot[] = Array.isArray(rawData)
          ? rawData.filter((b: Bot) => b && b.id && !deletedSet.has(b.id.toLowerCase()))
          : [];

        const missingOnServer = cachedBots.filter(cb => !serverBots.some(sb => sb.id === cb.id));

        if (missingOnServer.length > 0) {
          const merged = [...serverBots, ...missingOnServer];
          setBots(merged);
          saveStoredBots(merged);
          setSelectedBotId(prev => {
            if (!prev || !merged.some(b => b.id === prev)) {
              return merged[0]?.id || null;
            }
            return prev;
          });

          try {
            const rawConfigs = localStorage.getItem('highrise_bot_configs_cache_v2');
            const parsedConfigs = rawConfigs ? JSON.parse(rawConfigs) : {};
            await fetch('/api/bots/sync-backup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bots: merged,
                configs: parsedConfigs,
                deletedBotIds: Array.from(deletedSet)
              })
            });
          } catch (e) {
            console.warn('Backup sync notice:', e);
          }
          return;
        }

        if (serverBots.length > 0) {
          setBots(serverBots);
          saveStoredBots(serverBots);
          setSelectedBotId(prev => {
            if (!prev || !serverBots.some(b => b.id === prev)) {
              return serverBots[0].id;
            }
            return prev;
          });
        } else if (cachedBots.length === 0) {
          setBots([]);
          setSelectedBotId(null);
        }
      }
    } catch (err) {
      console.warn('Network sync notice: Server is initializing or temporarily busy, using local cache:', err);
    }
  };

  useEffect(() => {
    fetchBots();
    const interval = setInterval(fetchBots, 8000); // Polling status fallback
    
    // Background Web Worker keep-alive to prevent browser tab suspension when minimized
    let worker: Worker | null = null;
    try {
      const blob = new Blob([`
        setInterval(() => {
          postMessage('keepalive_tick');
        }, 15000);
      `], { type: 'application/javascript' });
      const workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = () => {
        fetch('/api/ping', { cache: 'no-store' }).catch(() => {});
      };
    } catch (e) {
      console.warn('Web worker keep-alive fallback:', e);
    }

    return () => {
      clearInterval(interval);
      if (worker) {
        worker.terminate();
      }
    };
  }, []);

  // 2. Load Selected Bot Data & SSE Stream
  useEffect(() => {
    if (!selectedBot) {
      setLogs([]);
      setPlayers([]);
      setMetrics(undefined);
      return;
    }

    const currentId = selectedBot.id;
    setIsLoadingConfig(true);

    // 1. Immediately load from LocalStorage cache for zero lag
    const localCached = getStoredBotConfig(currentId);
    if (localCached) {
      setBotConfig(localCached);
    }

    // 2. Fetch fresh config from Server
    fetch(`/api/bots/${currentId}/config`)
      .then(res => {
        if (!res.ok) throw new Error('Config not found');
        return res.json();
      })
      .then(cfg => {
        const merged = mergeWithDefaultConfig(cfg);
        setBotConfig(merged);
        saveStoredBotConfig(currentId, merged);
      })
      .catch(err => {
        console.warn('Using LocalStorage/default config fallback:', err);
        if (!localCached) {
          setBotConfig(DEFAULT_BOT_CONFIG);
        }
      })
      .finally(() => {
        setIsLoadingConfig(false);
      });

    // Fetch Logs
    fetch(`/api/bots/${currentId}/logs`)
      .then(res => res.json())
      .then(l => {
        if (Array.isArray(l)) setLogs(l);
      })
      .catch(err => console.warn('Failed to load initial logs:', err));

    // Fetch Initial Metrics
    fetch(`/api/bots/${currentId}/metrics`)
      .then(res => res.json())
      .then(m => setMetrics(m))
      .catch(err => console.warn('Failed to load initial metrics:', err));

    // Setup SSE Stream
    if (sseRef.current) {
      sseRef.current.close();
    }

    const sse = new EventSource(`/api/bots/${currentId}/stream`);
    sseRef.current = sse;

    sse.addEventListener('init_logs', (e: MessageEvent) => {
      try { setLogs(JSON.parse(e.data)); } catch (err) {}
    });

    sse.addEventListener('log', (e: MessageEvent) => {
      try {
        const logEntry = JSON.parse(e.data);
        setLogs(prev => [...prev, logEntry].slice(-200));
      } catch (err) {}
    });

    sse.addEventListener('players', (e: MessageEvent) => {
      try { setPlayers(JSON.parse(e.data)); } catch (err) {}
    });

    sse.addEventListener('metrics', (e: MessageEvent) => {
      try { setMetrics(JSON.parse(e.data)); } catch (err) {}
    });

    sse.addEventListener('status', (e: MessageEvent) => {
      try {
        const { status } = JSON.parse(e.data);
        setBots(prev => {
          const updated = prev.map(b => b.id === currentId ? { ...b, status } : b);
          saveStoredBots(updated);
          return updated;
        });
      } catch (err) {}
    });

    sse.addEventListener('bot_updated', (e: MessageEvent) => {
      try {
        const updatedBot = JSON.parse(e.data);
        setBots(prev => {
          const updated = prev.map(b => b.id === updatedBot.id ? { ...b, ...updatedBot } : b);
          saveStoredBots(updated);
          return updated;
        });
      } catch (err) {}
    });

    sse.addEventListener('custom_emotes_updated', (e: MessageEvent) => {
      try {
        const customEmotesList = JSON.parse(e.data);
        if (Array.isArray(customEmotesList)) {
          setBotConfig(prev => {
            const updated = { ...prev, customEmotes: customEmotesList };
            if (currentId) saveStoredBotConfig(currentId, updated);
            return updated;
          });
        }
      } catch (err) {}
    });

    sse.addEventListener('bot_deleted', (e: MessageEvent) => {
      try {
        const { id } = JSON.parse(e.data);
        removeStoredBot(id);
        setBots(prev => {
          const filtered = prev.filter(b => b.id !== id);
          saveStoredBots(filtered);
          return filtered;
        });
        if (selectedBotId === id) {
          setSelectedBotId(null);
        }
      } catch (err) {}
    });

    return () => {
      sse.close();
    };
  }, [selectedBot?.id]);

  // Bot Actions
  const handleStartBot = async (id: string) => {
    setActionNotice(null);
    setBots(prev => prev.map(b => b.id === id ? { ...b, status: 'running', desiredStatus: 'running' } : b));
    const res = await fetch(`/api/bots/${id}/start`, { method: 'POST' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      setActionNotice(errData?.error || 'تعذر تشغيل البوت في الخلفية.');
    }
    fetchBots();
  };

  const handleStopBot = async (id: string) => {
    setActionNotice(null);
    setBots(prev => prev.map(b => b.id === id ? { ...b, status: 'stopped', desiredStatus: 'stopped', lastError: null } : b));
    await fetch(`/api/bots/${id}/stop`, { method: 'POST' });
    fetchBots();
  };

  const handleRestartBot = async (id: string) => {
    setActionNotice(null);
    const res = await fetch(`/api/bots/${id}/restart`, { method: 'POST' });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      setActionNotice(errData?.error || 'تعذر إعادة تشغيل البوت في الخلفية.');
    }
    fetchBots();
  };

  const handleStartAllBots = async () => {
    setActionNotice(null);
    setBots(prev => prev.map(b => (b.apiToken && (b.roomId || b.ownedRoomId)) ? { ...b, status: 'running', desiredStatus: 'running' } : b));
    try {
      const res = await fetch('/api/bots/start-all', { method: 'POST' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setActionNotice(errData?.error || 'تعذر تشغيل جميع البوتات.');
      }
      fetchBots();
    } catch (e) {}
  };

  const handleRestartAllBots = async () => {
    setActionNotice(null);
    try {
      const res = await fetch('/api/bots/restart-all', { method: 'POST' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setActionNotice(errData?.error || 'تعذر إعادة تشغيل البوتات.');
      }
      fetchBots();
    } catch (e) {}
  };

  const handleStopAllBots = async () => {
    setActionNotice(null);
    setBots(prev => prev.map(b => ({ ...b, status: 'stopped', desiredStatus: 'stopped', lastError: null })));
    try {
      await fetch('/api/bots/stop-all', { method: 'POST' });
      fetchBots();
    } catch (e) {}
  };

  // Permanent Irreversible Deletion
  const handleConfirmDeleteBot = async (id: string) => {
    const targetBot = bots.find(b => b.id === id);
    await fetch(`/api/bots/${id}`, { method: 'DELETE' });
    
    // Purge local states & LocalStorage
    removeStoredBot(id);
    setBots(prev => {
      const filtered = prev.filter(b => b.id !== id);
      saveStoredBots(filtered);
      return filtered;
    });

    if (selectedBotId === id) {
      setSelectedBotId(null);
    }
    setLogs([]);
    setPlayers([]);
    setMetrics(undefined);
    setBotConfig(DEFAULT_BOT_CONFIG);

    fetchBots();
  };

  const handleSaveBotMetadata = async (botData: {
    id?: string;
    name: string;
    botRealName: string;
    apiToken: string;
    roomUrl: string;
    autoStart?: boolean;
  }) => {
    if (botData.id) {
      const res = await fetch(`/api/bots/${botData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(botData)
      });
      if (res.ok) {
        const updatedBot: Bot = await res.json();
        setBots(prev => {
          const updated = prev.map(b => b.id === updatedBot.id ? updatedBot : b);
          saveStoredBots(updated);
          return updated;
        });
      } else {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'فشل تحديث بيانات البوت');
      }
    } else {
      const res = await fetch('/api/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(botData)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 400) {
          throw new Error(errData?.error || 'يرجى التحقق من جميع بيانات البوت');
        }
        throw new Error(errData?.error || 'تعذر حفظ البوت في الخادم، حاول مجدداً');
      }

      const created: Bot = await res.json();
      setBots(prev => {
        const updated = [...prev.filter(b => b.id !== created.id), created];
        saveStoredBots(updated);
        return updated;
      });
      setSelectedBotId(created.id);
      saveStoredSelectedBotId(created.id);
      setBotConfig(DEFAULT_BOT_CONFIG);
      saveStoredBotConfig(created.id, DEFAULT_BOT_CONFIG);
    }
  };

  // Save Bot Config
  const handleSaveConfig = async (updatedConfig: BotConfig) => {
    const merged = mergeWithDefaultConfig(updatedConfig);
    setBotConfig(merged);
    if (!selectedBot) return;

    // Immediately cache to LocalStorage
    saveStoredBotConfig(selectedBot.id, merged);

    await fetch(`/api/bots/${selectedBot.id}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(merged)
    });
  };

  // Save Custom Code
  const handleSaveCode = async (code: string, isCustom: boolean) => {
    if (!selectedBot) return;
    await fetch(`/api/bots/${selectedBot.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customCode: code, isCustomCode: isCustom })
    });
    fetchBots();
  };

  // Hot Reload Code
  const handleReloadCode = async (code: string) => {
    if (!selectedBot) return;
    await fetch(`/api/bots/${selectedBot.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customCode: code, isCustomCode: true })
    });
  };

  // Send Bot IPC Action with Flying Heart Reaction & Command Support
  const handleSendAction = async (command: string, payload: any) => {
    if (!selectedBot) return;

    // Normalize Flying Heart and Reactions Commands
    let finalCommand = command;
    let finalPayload = { ...payload };

    if (
      command === 'heart' ||
      command === 'flying_heart' ||
      command === 'send_heart' ||
      command === 'heart_reaction' ||
      command === 'reaction'
    ) {
      finalCommand = 'reaction';
      finalPayload = {
        reaction: payload?.reaction || 'heart',
        username: payload?.username || payload?.targetUsername || 'all',
        count: Math.min(Math.max(1, parseInt(payload?.count || 1, 10)), 10),
        ...payload
      };
    }

    try {
      const res = await fetch(`/api/bots/${selectedBot.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: finalCommand, payload: finalPayload })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.error || 'فشل إرسال الإجراء للبوت';
        setActionNotice(msg);
        console.warn(`[Bot Action Error]: ${msg}`);
      }
    } catch (err) {
      console.warn('[Bot Action Network Exception]:', err);
    }
  };

  const navTabs = [
    { id: 'overview', label: 'لوحة البوتات', icon: LayoutDashboard },
    { id: 'dms', label: 'دليل رد بوتات ب خاص 💬', icon: MessageSquareLock },
    { id: 'commands', label: 'دليل الأوامر 📜', icon: Terminal },
    { id: 'outfits', label: 'دليل الملابس 👗', icon: Shirt },
    { id: 'emotes', label: 'دليل الرقصات 💃', icon: Music },
    { id: 'welcome', label: 'الترحيب والتوديع', icon: HeartHandshake },
    { id: 'periodic', label: 'الرسائل الدورية', icon: Radio },
    { id: 'code', label: 'محرر الأكواد', icon: Code2 },
    { id: 'control', label: 'مركز التحكم', icon: Sliders },
    { id: 'console', label: 'السجل والشات', icon: Terminal }
  ];

  // Helper for empty tab prompt
  const getTabLabel = (tabId: string) => {
    return navTabs.find(t => t.id === tabId)?.label || 'هذا القسم';
  };

  return (
    <div className="min-h-screen bg-[#0a0a10] text-gray-100 font-sans antialiased dir-rtl" dir="rtl">
      {/* Top Navigation */}
      <Navbar
        bots={bots}
        selectedBot={selectedBot}
        onSelectBot={(b) => setSelectedBotId(b.id)}
        onOpenAddModal={() => { setEditingBot(null); setIsAddModalOpen(true); }}
        onOpenHostingModal={() => setIsHostingModalOpen(true)}
        onStartBot={handleStartBot}
        onStopBot={handleStopBot}
        onRestartBot={handleRestartBot}
        onlinePlayersCount={players.length}
      />

      {/* Navigation Sub-Header Tabs */}
      <div className="bg-[#11111a] border-b border-[#222234] px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto scrollbar-none">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 shadow-sm'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/50 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-purple-400' : 'text-gray-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="max-w-7xl mx-auto p-4 sm:p-6">
        {actionNotice && (
          <div className="mb-4 bg-amber-500/10 border border-amber-500/30 text-amber-200 px-4 py-3 rounded-xl flex items-start justify-between gap-3 text-xs leading-relaxed">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{actionNotice}</span>
            </div>
            <button
              onClick={() => setActionNotice(null)}
              className="text-amber-300/80 hover:text-white p-0.5 rounded transition-colors shrink-0"
              aria-label="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <BotsOverview
            bots={bots}
            selectedBotId={selectedBotId}
            onSelectBot={(b) => setSelectedBotId(b.id)}
            onStartBot={handleStartBot}
            onStopBot={handleStopBot}
            onRestartBot={handleRestartBot}
            onStartAllBots={handleStartAllBots}
            onStopAllBots={handleStopAllBots}
            onRestartAllBots={handleRestartAllBots}
            onEditBot={(b) => { setEditingBot(b); setIsAddModalOpen(true); }}
            onRequestDeleteBot={(b) => { setBotToDelete(b); setIsDeleteModalOpen(true); }}
            onNavigateTab={setActiveTab}
            onOpenAddModal={() => { setEditingBot(null); setIsAddModalOpen(true); }}
            onOpenHostingModal={() => setIsHostingModalOpen(true)}
            onExportRunner={(b) => window.open(`/api/bots/${b.id}/export-runner`, '_blank')}
          />
        )}

        {/* BOT PRIVATE MESSAGES / WHISPERS GUIDE TAB */}
        {activeTab === 'dms' && (
          <BotDmsGuideTab
            bots={bots}
            selectedBotId={selectedBotId || (bots[0] ? bots[0].id : '')}
            onSelectBotId={(id) => setSelectedBotId(id)}
            roomPlayers={players}
            onStartBot={handleStartBot}
          />
        )}

        {/* COMMANDS & RESPONSES GUIDE TAB */}
        {activeTab === 'commands' && (
          <CommandsGuideTab
            onSendAction={handleSendAction}
            botName={selectedBot?.name || 'البوت'}
            isBotRunning={selectedBot?.status === 'running'}
          />
        )}

        {/* OUTFITS GUIDE TAB (Accessible globally with numbering & custom outfits) */}
        {activeTab === 'outfits' && (
          <OutfitsGuideTab
            config={botConfig}
            onSaveConfig={handleSaveConfig}
            onSendAction={handleSendAction}
            botName={selectedBot?.name || 'دليل ملابس Highrise'}
            botId={selectedBot?.id}
            isBotRunning={selectedBot?.status === 'running'}
          />
        )}

        {/* EMOTES GUIDE TAB (Always fully accessible & viewable with all 130+ dances) */}
        {activeTab === 'emotes' && (
          <EmotesGuideTab
            config={botConfig}
            onSaveConfig={handleSaveConfig}
            onSendAction={handleSendAction}
            botName={selectedBot?.name || 'دليل رقصات Highrise'}
            botId={selectedBot?.id}
            isBotRunning={selectedBot?.status === 'running'}
          />
        )}

        {/* WELCOME & GOODBYE TAB */}
        {activeTab === 'welcome' && (
          selectedBot ? (
            <WelcomeGoodbyeTab
              config={botConfig}
              onSaveConfig={handleSaveConfig}
              botName={selectedBot.name}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : (
            <div className="bg-[#141420] border border-[#27273a] p-8 rounded-2xl text-center max-w-lg mx-auto my-10 space-y-4">
              <div className="w-14 h-14 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
                <HeartHandshake className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-white text-base">إعدادات الترحيب والتوديع التلقائي</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                أضف أو اختر بوتاً لتخصيص رسائل الترحيب الفورية عند دخول اللاعبين، والرسائل المخصصة للشخصيات المهمة، ورسائل التوديع عند الخروج بألوانك المفضلة.
              </p>
              <button
                onClick={() => { setEditingBot(null); setIsAddModalOpen(true); }}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة بوت جديد الآن</span>
              </button>
            </div>
          )
        )}

        {/* PERIODIC BROADCAST TAB */}
        {activeTab === 'periodic' && (
          selectedBot ? (
            <PeriodicBroadcastTab
              config={botConfig}
              onSaveConfig={handleSaveConfig}
              botName={selectedBot.name}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : (
            <div className="bg-[#141420] border border-[#27273a] p-8 rounded-2xl text-center max-w-lg mx-auto my-10 space-y-4">
              <div className="w-14 h-14 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
                <Radio className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-white text-base">نظام الرسائل والإعلانات الدورية</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                أضف بوتاً لجدولة الرسائل التلقائية كل بضع دقائق للإعلان عن قوانين الغرفة، حسابات السوشيال ميديا، أو التذكير بأرقام الرقصات.
              </p>
              <button
                onClick={() => { setEditingBot(null); setIsAddModalOpen(true); }}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة بوت جديد الآن</span>
              </button>
            </div>
          )
        )}

        {/* CODE EDITOR TAB */}
        {activeTab === 'code' && (
          selectedBot ? (
            <CodeEditorTab
              customCode={selectedBot.customCode}
              isCustomCode={selectedBot.isCustomCode}
              onSaveCode={handleSaveCode}
              onReloadCode={handleReloadCode}
              botName={selectedBot.name}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : (
            <div className="bg-[#141420] border border-[#27273a] p-8 rounded-2xl text-center max-w-lg mx-auto my-10 space-y-4">
              <div className="w-14 h-14 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
                <Code2 className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-white text-base">محرر أكواد جافاسكريبت المخصص</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                أضف بوتاً لتتمكن من كتابة سكريبتات مخصصة والتعديل الفوري على دوال البوت في الوقت الفعلي مع الحفظ والتحديث المباشر (Hot-Reload).
              </p>
              <button
                onClick={() => { setEditingBot(null); setIsAddModalOpen(true); }}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة بوت جديد الآن</span>
              </button>
            </div>
          )
        )}

        {/* LIVE CONTROL PANEL TAB */}
        {activeTab === 'control' && (
          selectedBot ? (
            <LiveControlPanelTab
              config={botConfig}
              onSaveConfig={handleSaveConfig}
              onSendAction={handleSendAction}
              botName={selectedBot.name}
              botId={selectedBot.id}
              metrics={metrics}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : (
            <div className="bg-[#141420] border border-[#27273a] p-8 rounded-2xl text-center max-w-lg mx-auto my-10 space-y-4">
              <div className="w-14 h-14 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
                <Sliders className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-white text-base">مركز التحكم المباشر</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                يتيح لك مركز التحكم تغيير مظهر البوت، ملابسه، ألوان بشرته وشعره، مواقع الانتقال الآني، وتفعيل رقصة البوت المستمرة 24/7.
              </p>
              <button
                onClick={() => { setEditingBot(null); setIsAddModalOpen(true); }}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة بوت جديد الآن</span>
              </button>
            </div>
          )
        )}

        {/* CONSOLE & CHAT TAB */}
        {activeTab === 'console' && (
          selectedBot ? (
            <LiveConsoleTab
              logs={logs}
              players={players}
              onSendMessage={(msg) => handleSendAction('chat', { message: msg })}
              onKickUser={(usr) => handleSendAction('kick', { username: usr })}
              onTeleportUser={(usr) => handleSendAction('teleport', { username: usr, x: 5, y: 0, z: 5 })}
              onJailUser={(usr) => handleSendAction('jail_user', { username: usr })}
              onUnjailUser={(usr) => handleSendAction('unjail_user', { username: usr })}
              onSendHeart={(usr) => handleSendAction('reaction', { username: usr, reaction: 'heart', count: usr === 'all' ? 1 : 2 })}
              botName={selectedBot.name}
              onBackToOverview={() => setActiveTab('overview')}
              onTestConnection={() => fetch(`/api/bots/${selectedBot.id}/test-connection`, { method: 'POST' })}
            />
          ) : (
            <div className="bg-[#141420] border border-[#27273a] p-8 rounded-2xl text-center max-w-lg mx-auto my-10 space-y-4">
              <div className="w-14 h-14 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
                <Terminal className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-white text-base">السجل الحي وشات الغرفة</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                أضف بوتاً لمتابعة أحداث الغرفة، رسائل الشات الحية، قائمة اللاعبين المتواجدين، وتوجيه أوامر فورية في الوقت الفعلي.
              </p>
              <button
                onClick={() => { setEditingBot(null); setIsAddModalOpen(true); }}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-600/25 flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة بوت جديد الآن</span>
              </button>
            </div>
          )
        )}
      </main>

      {/* Add / Edit Bot Modal */}
      <BotManagerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSaveBot={handleSaveBotMetadata}
        editingBot={editingBot}
      />

      {/* 24/7 Hosting, External Runners & Data Backup Modal */}
      <Hosting247GuideModal
        isOpen={isHostingModalOpen}
        onClose={() => setIsHostingModalOpen(false)}
        appUrl={typeof window !== 'undefined' ? window.location.origin : ''}
        bots={bots}
        onRefreshBots={fetchBots}
      />

      {/* Permanent Irreversible Delete Modal */}
      <DeleteBotModal
        isOpen={isDeleteModalOpen}
        onClose={() => { setIsDeleteModalOpen(false); setBotToDelete(null); }}
        bot={botToDelete}
        onConfirmDelete={handleConfirmDeleteBot}
      />
    </div>
  );
}

