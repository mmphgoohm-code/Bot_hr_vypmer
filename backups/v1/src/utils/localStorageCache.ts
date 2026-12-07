import { Bot, BotConfig } from '../types';
import { DEFAULT_BOT_CONFIG, mergeWithDefaultConfig } from '../constants/defaultConfig';

const STORAGE_KEYS = {
  BOTS: 'highrise_bots_cache_v2',
  SELECTED_BOT_ID: 'highrise_selected_bot_id_v2',
  ACTIVE_TAB: 'highrise_active_tab_v2',
  CONFIGS: 'highrise_bot_configs_cache_v2',
  DELETED_BLACKLIST: 'highrise_deleted_bots_blacklist_v2',
};

// Safe JSON parser
function safeParse<T>(jsonStr: string | null, fallback: T): T {
  if (!jsonStr) return fallback;
  try {
    return JSON.parse(jsonStr) as T;
  } catch (e) {
    console.warn('Error reading from localStorage:', e);
    return fallback;
  }
}

// Deleted Bots Blacklist (Only track explicitly deleted botId, NEVER names or usernames)
export function getDeletedBotsBlacklist(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DELETED_BLACKLIST);
    const parsed = safeParse<string[]>(raw, []);
    // Only keep internal botId hashes (e.g. starting with "bot_") and exclude any usernames/names
    const cleanIds = parsed.filter(s => typeof s === 'string' && s.startsWith('bot_') && !s.includes('marven') && !s.includes('molta9a'));
    return new Set(cleanIds.map(s => String(s).toLowerCase().trim()));
  } catch (e) {
    return new Set();
  }
}

export function isBotPermanentlyDeleted(botId?: string | null): boolean {
  if (!botId) return false;
  const blacklist = getDeletedBotsBlacklist();
  return blacklist.has(String(botId).toLowerCase().trim());
}

// 1. Bots List Cache
export function getStoredBots(): Bot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BOTS);
    const parsed = safeParse<Bot[]>(raw, []);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(b => b && b.id && !isBotPermanentlyDeleted(b.id));
  } catch (e) {
    return [];
  }
}

export function saveStoredBots(bots: Bot[]): void {
  try {
    if (!Array.isArray(bots)) return;
    const cleanBots = bots.filter(b => b && b.id && !isBotPermanentlyDeleted(b.id));
    localStorage.setItem(STORAGE_KEYS.BOTS, JSON.stringify(cleanBots));
  } catch (e) {
    console.warn('Failed to save bots to localStorage:', e);
  }
}

// 2. Selected Bot ID Cache
export function getStoredSelectedBotId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.SELECTED_BOT_ID) || null;
  } catch (e) {
    return null;
  }
}

export function saveStoredSelectedBotId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(STORAGE_KEYS.SELECTED_BOT_ID, id);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SELECTED_BOT_ID);
    }
  } catch (e) {
    console.warn('Failed to save selectedBotId to localStorage:', e);
  }
}

// 3. Active Tab Cache
export function getStoredActiveTab(defaultTab: string = 'overview'): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB) || defaultTab;
  } catch (e) {
    return defaultTab;
  }
}

export function saveStoredActiveTab(tab: string): void {
  try {
    if (tab) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, tab);
    }
  } catch (e) {
    console.warn('Failed to save activeTab to localStorage:', e);
  }
}

// 4. Bot Configs Cache (keyed by botId)
export function getStoredBotConfig(botId?: string | null): BotConfig | null {
  if (!botId) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIGS);
    const allConfigs = safeParse<Record<string, Partial<BotConfig>>>(raw, {});
    if (allConfigs && allConfigs[botId]) {
      return mergeWithDefaultConfig(allConfigs[botId]);
    }
  } catch (e) {
    console.warn('Failed to get bot config from localStorage:', e);
  }
  return null;
}

export function saveStoredBotConfig(botId: string, config: BotConfig): void {
  if (!botId || !config) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIGS);
    const allConfigs = safeParse<Record<string, BotConfig>>(raw, {});
    allConfigs[botId] = config;
    localStorage.setItem(STORAGE_KEYS.CONFIGS, JSON.stringify(allConfigs));
  } catch (e) {
    console.warn('Failed to save bot config to localStorage:', e);
  }
}

export function removeStoredBot(botId: string): void {
  try {
    // 0. Register ONLY the specific botId in blacklist
    if (botId && typeof botId === 'string' && botId.startsWith('bot_')) {
      const blacklist = getDeletedBotsBlacklist();
      blacklist.add(String(botId).toLowerCase().trim());
      localStorage.setItem(STORAGE_KEYS.DELETED_BLACKLIST, JSON.stringify(Array.from(blacklist)));
    }

    // 1. Remove ONLY the specific bot matching this unique ID
    const currentBots = getStoredBots().filter(b => b.id !== botId);
    saveStoredBots(currentBots);

    // 2. Remove config
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIGS);
    const allConfigs = safeParse<Record<string, BotConfig>>(raw, {});
    if (allConfigs[botId]) {
      delete allConfigs[botId];
      localStorage.setItem(STORAGE_KEYS.CONFIGS, JSON.stringify(allConfigs));
    }

    // 3. Clear selected if was this bot
    if (getStoredSelectedBotId() === botId) {
      saveStoredSelectedBotId(currentBots.length > 0 ? currentBots[0].id : null);
    }
  } catch (e) {
    console.warn('Failed to remove bot from localStorage:', e);
  }
}
