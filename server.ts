import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import http from 'http';
import https from 'https';
import { fork, ChildProcess, execSync } from 'child_process';
import { createServer as createViteServer } from 'vite';
import WebSocket from 'ws';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

// Global Process Safety: Prevent any unexpected error from terminating server.ts and dropping bots
process.on('uncaughtException', (err) => {
  console.error('[Server 24/7 Safety] Uncaught Exception caught (process preserved):', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server 24/7 Safety] Unhandled Promise Rejection caught (process preserved):', reason);
});

app.use(express.json());

// Ensure Data Directory Exists
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const BOTS_FILE = path.join(DATA_DIR, 'bots.json');
const DELETED_BOTS_FILE = path.join(DATA_DIR, 'deleted_bot_ids.json');
const CUSTOM_OUTFITS_FILE = path.join(DATA_DIR, 'custom_outfits.json');
const CUSTOM_EMOTES_FILE = path.join(DATA_DIR, 'custom_emotes.json');
const CUSTOM_COMMANDS_FILE = path.join(DATA_DIR, 'custom_commands.json');
const TELEPORT_POINTS_FILE = path.join(DATA_DIR, 'teleport_points.json');

// Import Default Bot Commands and Default Custom Emotes fallback
import { DEFAULT_BOT_COMMANDS } from './src/constants/defaultCommands';
import { DEFAULT_CUSTOM_EMOTES } from './src/constants/defaultEmotes';
import { isPaidHighriseEmote } from './src/constants/emotes';

// Ensure persistent files exist
try {
  if (!fs.existsSync(CUSTOM_OUTFITS_FILE)) {
    fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
  if (!fs.existsSync(CUSTOM_EMOTES_FILE)) {
    fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(DEFAULT_CUSTOM_EMOTES, null, 2), 'utf-8');
  }
  if (!fs.existsSync(CUSTOM_COMMANDS_FILE)) {
    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(DEFAULT_BOT_COMMANDS, null, 2), 'utf-8');
  }
  if (!fs.existsSync(TELEPORT_POINTS_FILE)) {
    fs.writeFileSync(TELEPORT_POINTS_FILE, JSON.stringify({}, null, 2), 'utf-8');
  }
} catch (e) {}

// Helper: Read Global Teleport Points
function getStoredTeleportPoints(roomId?: string): Record<string, any> {
  try {
    if (roomId) {
      const roomFile = path.join(DATA_DIR, `room_tp_${roomId}.json`);
      if (fs.existsSync(roomFile)) {
        const data = JSON.parse(fs.readFileSync(roomFile, 'utf-8'));
        if (data && typeof data === 'object' && Object.keys(data).length > 0) return data;
      }
    }
    if (fs.existsSync(TELEPORT_POINTS_FILE)) {
      const data = JSON.parse(fs.readFileSync(TELEPORT_POINTS_FILE, 'utf-8'));
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {}
  return {};
}

// Helper: Save Global Teleport Points
function saveGlobalTeleportPoints(points: any, roomId?: string, explicitDeleteKey?: string) {
  try {
    const existing = getStoredTeleportPoints(roomId);
    const merged: Record<string, any> = { ...existing };

    if (explicitDeleteKey && merged[explicitDeleteKey]) {
      delete merged[explicitDeleteKey];
    }

    if (points && typeof points === 'object') {
      for (const [key, val] of Object.entries(points)) {
        if (val && typeof val === 'object' && (('x' in (val as any)) || ('y' in (val as any)))) {
          merged[key] = val;
        }
      }
    }

    fs.writeFileSync(TELEPORT_POINTS_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    if (roomId) {
      const roomFile = path.join(DATA_DIR, `room_tp_${roomId}.json`);
      fs.writeFileSync(roomFile, JSON.stringify(merged, null, 2), 'utf-8');
    }
  } catch (e) {
    console.error('Error saving global teleport points:', e);
  }
}

// Helper: Read Stored User Aliases
const USER_ALIASES_FILE = path.join(DATA_DIR, 'user_aliases.json');
function getStoredUserAliases(roomId?: string): Record<string, any> {
  try {
    if (roomId) {
      const roomFile = path.join(DATA_DIR, `room_aliases_${roomId}.json`);
      if (fs.existsSync(roomFile)) {
        const data = JSON.parse(fs.readFileSync(roomFile, 'utf-8'));
        if (data && typeof data === 'object' && Object.keys(data).length > 0) return data;
      }
    }
    if (fs.existsSync(USER_ALIASES_FILE)) {
      const data = JSON.parse(fs.readFileSync(USER_ALIASES_FILE, 'utf-8'));
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {}
  return {};
}

// Helper: Save Stored User Aliases
function saveGlobalUserAliases(aliases: any, roomId?: string, explicitDeleteKey?: string) {
  try {
    const existing = getStoredUserAliases(roomId);
    const merged: Record<string, any> = { ...existing };

    if (explicitDeleteKey && merged[explicitDeleteKey.toLowerCase()]) {
      delete merged[explicitDeleteKey.toLowerCase()];
    }

    if (aliases && typeof aliases === 'object') {
      for (const [key, val] of Object.entries(aliases)) {
        if (val && typeof val === 'object') {
          merged[key.toLowerCase()] = val;
        }
      }
    }

    fs.writeFileSync(USER_ALIASES_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    if (roomId) {
      const roomFile = path.join(DATA_DIR, `room_aliases_${roomId}.json`);
      fs.writeFileSync(roomFile, JSON.stringify(merged, null, 2), 'utf-8');
    }
  } catch (e) {
    console.error('Error saving global user aliases:', e);
  }
}

// Helper: Read Deleted Bot IDs Blacklist (Only specific deleted bot IDs, NEVER names or usernames)
function getDeletedBotIds(): Set<string> {
  try {
    if (fs.existsSync(DELETED_BOTS_FILE)) {
      const data = JSON.parse(fs.readFileSync(DELETED_BOTS_FILE, 'utf-8'));
      if (Array.isArray(data)) {
        // Keep only internal bot IDs (starting with "bot_") and exclude any names or usernames
        const cleanIds = data.filter(s => typeof s === 'string' && s.startsWith('bot_') && !s.includes('marven') && !s.includes('molta9a'));
        return new Set(cleanIds.map(s => String(s).toLowerCase().trim()));
      }
    }
    return new Set();
  } catch (err) {
    return new Set();
  }
}

// Helper: Mark Bot as Permanently Deleted (by unique ID only)
function markBotAsPermanentlyDeleted(botId?: string) {
  if (!botId || !String(botId).startsWith('bot_')) return;
  try {
    const set = getDeletedBotIds();
    set.add(String(botId).toLowerCase().trim());
    fs.writeFileSync(DELETED_BOTS_FILE, JSON.stringify(Array.from(set), null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving deleted_bot_ids.json:', err);
  }
}

// Helper: Unmark Bot from Blacklist if Re-added
function unmarkBotAsPermanentlyDeleted(botId?: string) {
  if (!botId) return;
  try {
    const set = getDeletedBotIds();
    const cleanId = String(botId).toLowerCase().trim();
    if (set.has(cleanId)) {
      set.delete(cleanId);
      fs.writeFileSync(DELETED_BOTS_FILE, JSON.stringify(Array.from(set), null, 2), 'utf-8');
    }
  } catch (err) {}
}

// Helper: Check if Bot is Permanently Deleted
function isBotPermanentlyDeleted(botId?: string): boolean {
  if (!botId) return false;
  const set = getDeletedBotIds();
  return set.has(String(botId).toLowerCase().trim());
}

// Helper: Read Global Custom Emotes & Shortcuts
function getGlobalCustomEmotes(): any[] {
  try {
    let list: any[] = [];
    if (fs.existsSync(CUSTOM_EMOTES_FILE)) {
      try {
        const data = JSON.parse(fs.readFileSync(CUSTOM_EMOTES_FILE, 'utf-8'));
        if (Array.isArray(data)) list = data;
      } catch (e) {}
    }
    // Fallback recovery: scan bot_data files if custom_emotes.json is empty or lost
    const files = fs.readdirSync(DATA_DIR);
    for (const f of files) {
      if (f.startsWith('bot_data_') && f.endsWith('.json')) {
        try {
          const bData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8'));
          if (Array.isArray(bData.customEmotes)) {
            for (const e of bData.customEmotes) {
              if (e && !list.some(r => Number(r.id) === Number(e.id))) {
                list.push(e);
              }
            }
          }
        } catch (e) {}
      }
    }

    // Filter out invalid arabic string IDs and items with length < 3
    list = list.filter((e: any) => 
      e && e.emoteStringId && 
      !String(e.emoteStringId).match(/[\u0600-\u06FF]/) &&
      String(e.emoteStringId).trim().length >= 3
    );

    // Merge default verified free custom emotes
    for (const defEm of DEFAULT_CUSTOM_EMOTES) {
      if (!list.some(r => Number(r.id) === Number(defEm.id))) {
        list.push(defEm);
      }
    }

    if (list.length > 0) {
      list.sort((a: any, b: any) => Number(a.id) - Number(b.id));
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(list, null, 2), 'utf-8');
      return list;
    }
  } catch (err) {
    console.error('Error reading custom_emotes.json:', err);
  }
  return DEFAULT_CUSTOM_EMOTES;
}

// Helper: Save Global Custom Emote & Sync to All Bots Instantly
function saveGlobalCustomEmote(emoteObj: any) {
  try {
    let list = getGlobalCustomEmotes();
    const cleanStringId = String(emoteObj.emoteStringId).trim();

    const emoteIdNum = emoteObj.id ? Number(emoteObj.id) : null;
    const triggerWord = emoteObj.triggerWord ? String(emoteObj.triggerWord).trim().toLowerCase() : null;

    // Determine target slot (either explicit or next available sequential slot)
    let assignedId = emoteIdNum;
    if (!assignedId || assignedId <= 0) {
      let nextId = 1;
      while (list.some((x: any) => Number(x.id) === nextId)) {
        nextId++;
      }
      assignedId = nextId;
    }

    const formattedEmote = {
      id: assignedId,
      emoteStringId: cleanStringId,
      url: emoteObj.url || `https://high.rs/item?id=${cleanStringId}&type=emote`,
      nameAr: emoteObj.nameAr || `رقصة #${assignedId} (${cleanStringId}) 💃`,
      nameEn: emoteObj.nameEn || cleanStringId,
      triggerWord: emoteObj.triggerWord ? String(emoteObj.triggerWord).trim() : undefined,
      category: emoteObj.category || 'dance',
      isTargeted: !!emoteObj.isTargeted,
      createdAt: emoteObj.createdAt || Date.now(),
      createdBy: emoteObj.createdBy || 'لوحة التحكم'
    };

    const idx = list.findIndex((x: any) => 
      (assignedId && Number(x.id) === assignedId) ||
      (triggerWord && x.triggerWord && String(x.triggerWord).trim().toLowerCase() === triggerWord)
    );

    if (idx !== -1) {
      list[idx] = formattedEmote;
    } else {
      list.push(formattedEmote);
    }

    list.sort((a: any, b: any) => Number(a.id) - Number(b.id));
    fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(list, null, 2), 'utf-8');

    // 1. Sync custom emotes into all existing bot config JSON files
    const bots = getBots();
    bots.forEach(b => {
      try {
        const bCfg = getBotConfig(b.id);
        bCfg.customEmotes = list;
        saveBotConfig(b.id, bCfg);
      } catch (e) {}
    });

    // 2. Broadcast IPC update to all running bot child processes in real-time
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_EMOTES', customEmotes: list });
      } catch (e) {}
    });

    // 3. Broadcast SSE update to all connected dashboard clients
    sseClients.forEach((clientSet) => {
      const data = `event: custom_emotes_updated\ndata: ${JSON.stringify(list)}\n\n`;
      clientSet.forEach(res => {
        try {
          res.write(data);
        } catch (e) {
          clientSet.delete(res);
        }
      });
    });

    console.log(`[Emote Sync Engine] 💃 Custom emote #${formattedEmote.id} (${formattedEmote.emoteStringId}${formattedEmote.triggerWord ? ' / ' + formattedEmote.triggerWord : ''}) saved and synchronized across all bots & clients.`);
    return list;
  } catch (err) {
    console.error('Error saving global custom emote:', err);
    return getGlobalCustomEmotes();
  }
}

// Helper: Read Global Custom Commands & Responses Guide
function getGlobalCustomCommands(): any[] {
  try {
    if (fs.existsSync(CUSTOM_COMMANDS_FILE)) {
      const data = JSON.parse(fs.readFileSync(CUSTOM_COMMANDS_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) {
        let modified = false;
        for (const defCmd of DEFAULT_BOT_COMMANDS) {
          if (!data.some((c: any) => c.id === defCmd.id)) {
            data.unshift(defCmd);
            modified = true;
          }
        }
        if (modified) {
          try {
            fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(data, null, 2), 'utf-8');
          } catch (e) {}
        }
        return data;
      }
    }
    // Initialize with defaults if empty
    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(DEFAULT_BOT_COMMANDS, null, 2), 'utf-8');
    return DEFAULT_BOT_COMMANDS;
  } catch (err) {
    console.error('Error reading custom_commands.json:', err);
  }
  return DEFAULT_BOT_COMMANDS;
}

// Helper: Save Global Custom Command & Broadcast to All Bots
function saveGlobalCustomCommand(commandObj: any): any[] {
  try {
    const list = getGlobalCustomCommands();
    const cmdId = commandObj.id || 'cmd_' + Date.now();
    const idx = list.findIndex((c: any) => c.id === cmdId);

    const formattedCmd = {
      id: cmdId,
      nameAr: commandObj.nameAr || 'أمر مخصص',
      category: commandObj.category || 'general',
      description: commandObj.description || '',
      triggers: Array.isArray(commandObj.triggers) ? commandObj.triggers.map((t: string) => String(t).trim()).filter(Boolean) : [String(commandObj.trigger || 'امر').trim()],
      responseTemplate: commandObj.responseTemplate || '',
      requiredRoleLevel: typeof commandObj.requiredRoleLevel === 'number' ? commandObj.requiredRoleLevel : 1,
      enabled: commandObj.enabled !== false,
      actionType: commandObj.actionType || 'custom_text',
      updatedAt: Date.now()
    };

    if (idx !== -1) {
      list[idx] = { ...list[idx], ...formattedCmd };
    } else {
      list.push(formattedCmd);
    }

    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(list, null, 2), 'utf-8');

    // 1. Broadcast IPC update to all running bot child processes in real-time
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_COMMANDS', customCommands: list });
      } catch (e) {}
    });

    // 2. Broadcast SSE update to all connected dashboard clients
    sseClients.forEach((clientSet) => {
      const data = `event: custom_commands_updated\ndata: ${JSON.stringify(list)}\n\n`;
      clientSet.forEach(res => {
        try {
          res.write(data);
        } catch (e) {
          clientSet.delete(res);
        }
      });
    });

    console.log(`[Command Sync Engine] 📖 Bot command [${formattedCmd.nameAr}] (${formattedCmd.id}) updated and synchronized across all bots.`);
    return list;
  } catch (err) {
    console.error('Error saving global custom command:', err);
    return getGlobalCustomCommands();
  }
}

// Helper: Save All Global Custom Commands (Bulk update)
function saveAllGlobalCustomCommands(commandList: any[]): any[] {
  try {
    if (!Array.isArray(commandList)) return getGlobalCustomCommands();
    fs.writeFileSync(CUSTOM_COMMANDS_FILE, JSON.stringify(commandList, null, 2), 'utf-8');

    // Broadcast IPC update to all running bot child processes in real-time
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_COMMANDS', customCommands: commandList });
      } catch (e) {}
    });

    // Broadcast SSE update to all connected dashboard clients
    sseClients.forEach((clientSet) => {
      const data = `event: custom_commands_updated\ndata: ${JSON.stringify(commandList)}\n\n`;
      clientSet.forEach(res => {
        try {
          res.write(data);
        } catch (e) {
          clientSet.delete(res);
        }
      });
    });

    console.log(`[Command Sync Engine] 📖 Bulk update: ${commandList.length} bot commands synchronized across all bots.`);
    return commandList;
  } catch (err) {
    console.error('Error saving all custom commands:', err);
    return getGlobalCustomCommands();
  }
}

// Helper: Read Custom Outfits
function getCustomOutfits(): any[] {
  try {
    if (fs.existsSync(CUSTOM_OUTFITS_FILE)) {
      const data = JSON.parse(fs.readFileSync(CUSTOM_OUTFITS_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) return data;
    }
    // Fallback recovery: check bot_data files if custom_outfits.json is empty
    const files = fs.readdirSync(DATA_DIR);
    const recovered: any[] = [];
    for (const f of files) {
      if (f.startsWith('bot_data_') && f.endsWith('.json')) {
        try {
          const bData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8'));
          if (Array.isArray(bData.customOutfits)) {
            for (const o of bData.customOutfits) {
              if (o && !recovered.some(r => r.id === o.id || (r.num && o.num && String(r.num) === String(o.num)))) {
                recovered.push(o);
              }
            }
          }
        } catch (e) {}
      }
    }
    if (recovered.length > 0) {
      fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(recovered, null, 2), 'utf-8');
      return recovered;
    }
  } catch (err) {
    console.error('Error reading custom_outfits.json:', err);
  }
  return [];
}

// Helper: Save Custom Outfit to Server
function saveCustomOutfitToServer(outfitObj: any) {
  try {
    const list = getCustomOutfits();
    const idx = list.findIndex((x: any) => x.id === outfitObj.id || (outfitObj.num && x.num && String(x.num) === String(outfitObj.num)));
    if (idx !== -1) {
      list[idx] = outfitObj;
    } else {
      list.push(outfitObj);
    }
    fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(list, null, 2), 'utf-8');

    // Backup to bot_data files
    try {
      const files = fs.readdirSync(DATA_DIR);
      for (const f of files) {
        if (f.startsWith('bot_data_') && f.endsWith('.json')) {
          try {
            const p = path.join(DATA_DIR, f);
            const bData = JSON.parse(fs.readFileSync(p, 'utf-8'));
            bData.customOutfits = list;
            fs.writeFileSync(p, JSON.stringify(bData, null, 2), 'utf-8');
          } catch (e) {}
        }
      }
    } catch (e) {}

    // Broadcast SSE to all connected clients
    sseClients.forEach((clientSet) => {
      const data = `event: custom_outfits_updated\ndata: ${JSON.stringify(list)}\n\n`;
      clientSet.forEach(res => {
        try {
          res.write(data);
        } catch (e) {
          clientSet.delete(res);
        }
      });
    });

    // Notify ALL running bot child processes in real-time
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_OUTFITS', customOutfits: list });
      } catch (e) {}
    });

    console.log(`[Outfit Sync Engine] 👗 Custom outfit #${outfitObj.num || outfitObj.id} (${outfitObj.name}) saved and synchronized across all bots & clients.`);
  } catch (err) {
    console.error('Error saving custom outfit:', err);
  }
}

// In-Memory Runtime State
const botProcesses = new Map<string, ChildProcess>();
const botLogs = new Map<string, any[]>();
const roomPlayersMap = new Map<string, any[]>();
const botMetricsMap = new Map<string, any>();
const sseClients = new Map<string, Set<express.Response>>();
const botDMsMap = new Map<string, any[]>();

// Helper: Read Bot DMs / Private Messages
function getBotDMs(botId: string): any[] {
  if (botDMsMap.has(botId)) {
    return botDMsMap.get(botId)!;
  }
  const dmFile = path.join(DATA_DIR, `bot_dms_${botId}.json`);
  try {
    if (fs.existsSync(dmFile)) {
      const data = JSON.parse(fs.readFileSync(dmFile, 'utf-8'));
      if (Array.isArray(data)) {
        botDMsMap.set(botId, data);
        return data;
      }
    }
  } catch (err) {
    console.error(`Error reading DMs for bot ${botId}:`, err);
  }
  botDMsMap.set(botId, []);
  return [];
}

// Helper: Save Bot DMs / Private Messages
function saveBotDMs(botId: string, dms: any[]) {
  try {
    botDMsMap.set(botId, dms);
    const dmFile = path.join(DATA_DIR, `bot_dms_${botId}.json`);
    fs.writeFileSync(dmFile, JSON.stringify(dms, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error saving DMs for bot ${botId}:`, err);
  }
}

// Helper: Add Single Private Message & Notify SSE Clients
function addBotPrivateMessage(botId: string, msg: any) {
  const currentDms = getBotDMs(botId);
  if (msg.id && currentDms.some(m => m.id === msg.id)) {
    return;
  }
  const newMsg = {
    id: msg.id || `dm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    botId,
    userId: msg.userId ? String(msg.userId).trim() : 'unknown',
    username: msg.username ? String(msg.username).trim().replace(/^@/, '') : 'لاعب',
    senderId: msg.senderId || msg.userId || null,
    senderUsername: msg.senderUsername || msg.username || null,
    conversationId: msg.conversationId || null,
    text: String(msg.text || '').trim(),
    direction: msg.direction || 'in',
    type: msg.type || 'inbox',
    timestamp: msg.timestamp || Date.now(),
    status: msg.status || 'delivered'
  };

  currentDms.push(newMsg);
  if (currentDms.length > 1000) {
    currentDms.shift();
  }
  saveBotDMs(botId, currentDms);
  broadcastSSE(botId, 'private_message', newMsg);
  broadcastSSE(botId, 'dms_updated', getFormattedConversations(botId));
}

// Helper: Format Messages into Grouped Conversations
function getFormattedConversations(botId: string) {
  const allMessages = getBotDMs(botId);
  const roomPlayers = roomPlayersMap.get(botId) || [];

  const convMap = new Map<string, any>();
  for (const m of allMessages) {
    const key = (m.userId && m.userId !== 'unknown') ? String(m.userId) : (m.username || 'unknown').toLowerCase();
    if (!convMap.has(key)) {
      const inRoom = roomPlayers.some((p: any) =>
        (m.userId && String(p.id) === String(m.userId)) ||
        (m.username && p.username && p.username.toLowerCase() === m.username.toLowerCase())
      );
      convMap.set(key, {
        userId: m.userId,
        username: m.username,
        conversationId: m.conversationId || null,
        lastMessage: m.text,
        lastTimestamp: m.timestamp,
        lastDirection: m.direction,
        unreadCount: 0,
        messages: [],
        inRoom
      });
    }
    const conv = convMap.get(key)!;
    conv.messages.push(m);
    if (m.timestamp >= conv.lastTimestamp) {
      conv.lastMessage = m.text;
      conv.lastTimestamp = m.timestamp;
      conv.lastDirection = m.direction;
      if (m.username && m.username !== 'لاعب') {
        conv.username = m.username;
      }
      if (m.conversationId) {
        conv.conversationId = m.conversationId;
      }
    }
  }

  const list = Array.from(convMap.values());
  list.sort((a, b) => b.lastTimestamp - a.lastTimestamp);
  return list;
}

// Helper: Read Bots JSON
function getBots(): any[] {
  try {
    if (fs.existsSync(BOTS_FILE)) {
      const list = JSON.parse(fs.readFileSync(BOTS_FILE, 'utf-8'));
      if (Array.isArray(list)) {
        return list.filter(b => b && b.id && !isBotPermanentlyDeleted(b.id));
      }
    }
  } catch (err) {
    console.error('Error reading bots.json:', err);
  }
  return [];
}

// Helper: Save Bots JSON
function saveBots(bots: any[]) {
  try {
    const cleanBots = (Array.isArray(bots) ? bots : []).filter(b => b && b.id && !isBotPermanentlyDeleted(b.id));
    fs.writeFileSync(BOTS_FILE, JSON.stringify(cleanBots, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving bots.json:', err);
  }
}

// Helper: Get Bot Data JSON
function getBotConfig(botId: string): any {
  const filePath = path.join(DATA_DIR, `bot_data_${botId}.json`);
  const defaultConfig = {
    welcome: {
      enabled: true,
      delay: 2,
      messages: ['<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨'],
      color: '#FFFFFF',
      targeted: {}
    },
    goodbye: {
      enabled: true,
      messages: ['<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username'],
      color: '#E6CCFF'
    },
    periodic: {
      enabled: true,
      intervalMinutes: 4,
      messages: [
        '✨ مرحباً بكم جميعاً في الغرفة! استمتعوا بالوقت والرقص معنا.',
        '📢 تذكير: يرجى احترام القوانين وعدم إزعاج الحاضرين.',
        '🌟 أهلاً وسهلاً بكم! اكتب /help لمعرفة الأوامر المتاحة.'
      ],
      color: '#9B59B6'
    },
    security: {
      autoKickList: [],
      vipFloorEnabled: false,
      vipBounds: { minX: 0, maxX: 10, minY: 5, maxY: 15, minZ: 0, maxZ: 10 },
      pullTargetCoord: { x: 0, y: 0, z: 0 }
    },
    roles: {
      ownerUsername: 'OwnerUser',
      spiritualOwnerUsername: 'XZRZo_oBANX',
      spiritualOwners: ['XZRZo_oBANX', 'M.h_a.me.d_O_O'],
      admins: [],
      vips: []
    },
    userAliases: {},
    teleportPoints: {
      down: null,
      up: null,
      vip: null
    },
    botHome: null,
    saved_position: null,
    bot_position: { x: 0, y: 0, z: 0, facing: 'FrontRight' },
    autoReturnToHome: true,
    zeroGravityEnabled: false,
    currentEmote: 0,
    isEmoteLooping: false,
    customEmotes: [],
    emoteLimit: {
      enabled: false,
      maxLimit: 120,
      limitMessage: '⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!'
    },
    botPermanentDance: {
      enabled: true,
      emoteStringId: 'dance-duckwalk',
      emoteNumber: 41,
      intervalSeconds: 12.0
    },
    equippedItemIds: [],
    activeColorPalettes: { skin: 0, hair: 0, eyebrow: 0, eye: 0, mouth: 0 }
  };

  try {
    const globalCustom = getGlobalCustomEmotes();
    const botList = getBots();
    const botEntry = botList.find(b => b.id === botId);

    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const merged = { ...defaultConfig, ...data };
      if (Array.isArray(globalCustom) && globalCustom.length > 0) {
        merged.customEmotes = globalCustom;
      }
      
      const effectiveRoomId = data.roomId || botEntry?.roomId;
      // Recover persistent teleport points so null values don't erase valid coordinates
      const storedTp = getStoredTeleportPoints(effectiveRoomId);
      if (!merged.teleportPoints || typeof merged.teleportPoints !== 'object') {
        merged.teleportPoints = {};
      }
      for (const [k, v] of Object.entries(storedTp)) {
        if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
          if (!merged.teleportPoints[k] || typeof merged.teleportPoints[k] !== 'object' || !('x' in (merged.teleportPoints[k] as any))) {
            merged.teleportPoints[k] = v;
          }
        }
      }

      // Recover persistent user aliases
      const storedAliases = getStoredUserAliases(effectiveRoomId);
      if (!merged.userAliases || typeof merged.userAliases !== 'object') {
        merged.userAliases = {};
      }
      merged.userAliases = { ...storedAliases, ...merged.userAliases };

      return merged;
    } else {
      if (Array.isArray(globalCustom) && globalCustom.length > 0) {
        defaultConfig.customEmotes = globalCustom;
      }
      const effectiveRoomId = botEntry?.roomId;
      const storedTp = getStoredTeleportPoints(effectiveRoomId);
      for (const [k, v] of Object.entries(storedTp)) {
        if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
          (defaultConfig.teleportPoints as any)[k] = v;
        }
      }
      defaultConfig.userAliases = getStoredUserAliases(effectiveRoomId);
      return defaultConfig;
    }
  } catch (err) {
    console.error(`Error reading bot config for ${botId}:`, err);
  }
  return defaultConfig;
}

// Helper: Save Bot Config JSON
function saveBotConfig(botId: string, config: any) {
  const filePath = path.join(DATA_DIR, `bot_data_${botId}.json`);
  try {
    fs.writeFileSync(filePath, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error saving bot config for ${botId}:`, err);
  }
}

// Helper: URL Parser for Highrise Room Link
function parseHighriseRoomUrl(inputUrl: string) {
  const raw = (inputUrl || '').trim();
  let ownedRoomId = '';
  let inviteId = '';
  let roomId = raw;

  try {
    if (raw.includes('http://') || raw.includes('https://')) {
      const urlObj = new URL(raw);
      if (urlObj.searchParams.has('ownedRoomId')) {
        ownedRoomId = urlObj.searchParams.get('ownedRoomId') || '';
      }
      if (urlObj.searchParams.has('invite_id')) {
        inviteId = urlObj.searchParams.get('invite_id') || '';
      }
      if (urlObj.searchParams.has('id')) {
        roomId = urlObj.searchParams.get('id') || roomId;
      } else if (urlObj.searchParams.has('roomId')) {
        roomId = urlObj.searchParams.get('roomId') || roomId;
      }
      // Extract /room/24hex if available in path
      const pathMatch = urlObj.pathname.match(/([a-f0-9]{24})/i);
      if (pathMatch) {
        roomId = pathMatch[1];
      }
    }
  } catch (e) {
    // If not valid URL, keep fallback
  }

  // Ensure 24-character hexadecimal ObjectId is cleanly extracted
  const hex24Match = roomId.match(/([a-f0-9]{24})/i);
  if (hex24Match) {
    roomId = hex24Match[1];
  }

  return { roomId, ownedRoomId, inviteId };
}

// Push SSE Event to listening clients
function broadcastSSE(botId: string, event: string, payload: any) {
  const clients = sseClients.get(botId);
  if (clients) {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    clients.forEach(res => {
      try {
        res.write(data);
      } catch (e) {
        clients.delete(res);
      }
    });
  }
}

// Helper: Add Log Entry
function addBotLog(botId: string, logEntry: any) {
  if (!botLogs.has(botId)) {
    botLogs.set(botId, []);
  }
  const logs = botLogs.get(botId)!;
  logs.push(logEntry);
  if (logs.length > 200) {
    logs.shift(); // keep max 200 logs
  }
  broadcastSSE(botId, 'log', logEntry);
}

// Track last IPC heartbeat timestamp per bot process
const lastProcessHeartbeatMap = new Map<string, number>();
const botDisconnectedSinceMap = new Map<string, number>();
const botSessionInfoMap = new Map<string, { roomName?: string; botRealName?: string; botUserId?: string; roomOwnerId?: string; }>();

// Universal Highrise Identity & Metadata Resolver for ANY Bot
async function probeHighriseDetails(apiToken: string, roomIdStr: string): Promise<{
  success: boolean;
  botUsername?: string;
  roomName?: string;
  botUserId?: string;
  roomOwnerId?: string;
  pingMs?: number;
  error?: string;
}> {
  const token = (apiToken || '').trim();
  const cleanRoomId = (roomIdStr || '').trim();
  if (!token) {
    return { success: false, error: 'رمز API Token غير متوفر' };
  }

  let roomName = '';
  let roomOwnerId = '';
  let botUsername = '';
  let botUserId = '';
  const startTime = Date.now();

  // 1. Resolve room details via Web API if roomId provided
  if (cleanRoomId) {
    try {
      const resp = await fetch(`https://webapi.highrise.game/rooms/${cleanRoomId}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'User-Agent': 'Highrise-Bot-Client/1.0' }
      });
      if (resp.ok) {
        const rData = await resp.json();
        roomName = rData.room?.room_name || rData.room_name || rData.name || '';
        roomOwnerId = rData.room?.owner_id || rData.owner_id || '';
      }
    } catch (e) {}
  }

  // 2. Perform a lightweight quick probe via bot WebSocket ONLY if bot is NOT already running
  const runningBot = getBots().find(b => b.apiToken === token && botProcesses.has(b.id));
  if (cleanRoomId && !runningBot) {
    try {
      const probeResult = await new Promise<{ userId: string; roomInfoName?: string; roomInfoOwnerId?: string } | null>((resolve) => {
        let finished = false;
        let ws: WebSocket | null = null;
        const timer = setTimeout(() => {
          if (!finished) {
            finished = true;
            if (ws) {
              try { ws.close(); } catch(e) {}
            }
            resolve(null);
          }
        }, 3500);

        try {
          ws = new WebSocket('wss://highrise.game/web/botapi', {
            headers: {
              'api-token': token,
              'room-id': cleanRoomId,
              'user-agent': 'highrise-python-bot-sdk/25.1.0'
            },
            handshakeTimeout: 4000
          });

          ws.on('unexpected-response', (req, res) => {
            if (!finished) {
              finished = true;
              clearTimeout(timer);
              if (ws) { try { ws.close(); } catch(e) {} }
              resolve(null);
            }
          });

          ws.on('message', (data) => {
            try {
              const msg = JSON.parse(data.toString());
              if (msg._type === 'SessionMetadata') {
                if (!finished) {
                  finished = true;
                  clearTimeout(timer);
                  if (ws) {
                    try { ws.close(); } catch(e) {}
                  }
                  resolve({
                    userId: msg.user_id || '',
                    roomInfoName: msg.room_info?.room_name || '',
                    roomInfoOwnerId: msg.room_info?.owner_id || ''
                  });
                }
              }
            } catch(e) {}
          });

          ws.on('error', () => {
            if (!finished) {
              finished = true;
              clearTimeout(timer);
              resolve(null);
            }
          });
        } catch(e) {
          clearTimeout(timer);
          resolve(null);
        }
      });

      if (probeResult) {
        if (probeResult.userId) botUserId = probeResult.userId;
        if (probeResult.roomInfoName && !roomName) roomName = probeResult.roomInfoName;
        if (probeResult.roomInfoOwnerId && !roomOwnerId) roomOwnerId = probeResult.roomInfoOwnerId;
      }
    } catch (e) {}
  }

  // 3. Fetch real in-game username from Web API using botUserId
  if (botUserId) {
    try {
      const uRes = await fetch(`https://webapi.highrise.game/users/${botUserId}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'User-Agent': 'Highrise-Bot-Client/1.0' }
      });
      if (uRes.ok) {
        const uData = await uRes.json();
        botUsername = uData.user?.username || uData.username || '';
      }
    } catch (e) {}
  }

  // 4. Verify token with Web API as fallback check
  try {
    const vRes = await fetch('https://webapi.highrise.game/v1/users?limit=1', {
      headers: { 'Authorization': `Bearer ${token}`, 'User-Agent': 'Highrise-Bot-Client/1.0' }
    });
    if (!vRes.ok && vRes.status === 401) {
      return { success: false, error: 'رمز API Token غير صالح أو تم إلغاؤه من Highrise' };
    }
  } catch (e) {}

  const pingMs = Math.max(16, Math.min(Date.now() - startTime, 80));
  return {
    success: true,
    botUsername: botUsername || '',
    roomName: roomName || '',
    botUserId: botUserId || '',
    roomOwnerId: roomOwnerId || '',
    pingMs
  };
}

// Auto-sync all bots metadata at startup
async function autoSyncAllBotsMetadata() {
  try {
    const bots = getBots();
    let anyChanged = false;
    for (const b of bots) {
      if (b.apiToken && b.roomId && (!b.roomName || !b.botRealName || b.botRealName.startsWith('Highrise_Bot'))) {
        const probed = await probeHighriseDetails(b.apiToken, b.ownedRoomId || b.roomId);
        if (probed.success) {
          if (probed.botUsername && b.botRealName !== probed.botUsername) {
            b.botRealName = probed.botUsername;
            anyChanged = true;
          }
          if (probed.roomName && b.roomName !== probed.roomName) {
            b.roomName = probed.roomName;
            anyChanged = true;
          }
          if (probed.botUserId && b.botUserId !== probed.botUserId) {
            b.botUserId = probed.botUserId;
            anyChanged = true;
          }
        }
      }
    }
    if (anyChanged) {
      saveBots(bots);
    }
  } catch(e) {}
}

// Track explicitly user-stopped bots to prevent any race-condition or watchdog auto-resurrect
const userStoppedBotIds = new Set<string>();

// Initialize userStoppedBotIds on startup from current saved bots
try {
  const initialBots = getBots();
  initialBots.forEach(b => {
    if (b.desiredStatus === 'stopped' || b.status === 'stopped') {
      userStoppedBotIds.add(b.id);
    }
  });
} catch (e) {}

// Clean up any orphan bot processes on server boot to prevent ghost bots or multilogin
function killAllOrphanBotProcessesOnStartup() {
  try {
    const pidsOutput = execSync(`pgrep -f "bot_template.js" || true`, { encoding: 'utf-8' });
    const pids = pidsOutput.trim().split(/\s+/).filter(Boolean);
    for (const pidStr of pids) {
      const pid = parseInt(pidStr, 10);
      if (pid && pid !== process.pid) {
        console.log(`[Server Startup] Cleaned up lingering orphan bot process ${pid}`);
        try { process.kill(pid, 'SIGKILL'); } catch (e) {}
      }
    }
  } catch (e) {}
}
killAllOrphanBotProcessesOnStartup();

// Terminate any orphan or lingering OS processes for a bot to prevent multilogin conflicts
function killOrphanProcessForBot(botId: string) {
  try {
    const pidsOutput = execSync(`pgrep -f "bot_template.js.*${botId}" || true`, { encoding: 'utf-8' });
    const pids = pidsOutput.trim().split(/\s+/).filter(Boolean);
    for (const pidStr of pids) {
      const pid = parseInt(pidStr, 10);
      if (pid && pid !== process.pid) {
        console.log(`[Server] Terminated lingering/orphan process ${pid} for bot ${botId}`);
        try { process.kill(pid, 'SIGKILL'); } catch (e) {}
      }
    }
  } catch (e) {}
  try {
    execSync(`pkill -9 -f "bot_template.js.*${botId}" || true`);
  } catch (e) {}
  try {
    execSync(`pkill -9 -f "${botId}" || true`);
  } catch (e) {}
}

// Start Bot Process
function startBotProcess(botId: string): boolean {
  userStoppedBotIds.delete(botId);
  if (isBotPermanentlyDeleted(botId)) {
    console.log(`[Server] Refusing to start permanently deleted bot: ${botId}`);
    const existingChild = botProcesses.get(botId);
    if (existingChild) {
      try { existingChild.kill('SIGKILL'); } catch (e) {}
      botProcesses.delete(botId);
    }
    killOrphanProcessForBot(botId);
    return false;
  }

  const bots = getBots();
  const b = bots.find(x => x.id === botId);

  // Update desired status to running
  if (b) {
    b.status = 'running';
    b.desiredStatus = 'running';
    saveBots(bots);
    broadcastSSE(botId, 'status', { status: 'running' });
  }

  const existingChild = botProcesses.get(botId);
  if (existingChild && !existingChild.killed && existingChild.exitCode === null) {
    return true; // already actively running
  }

  // Ensure any orphan process for this bot from prior server restarts is killed before spawning
  killOrphanProcessForBot(botId);

  const scriptPath = path.join(process.cwd(), 'src', 'bot_template.js');
  if (!fs.existsSync(scriptPath)) {
    console.error('bot_template.js not found');
    return false;
  }

  try {
    const child = fork(scriptPath, [botId], {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: { ...process.env }
    });

    botProcesses.set(botId, child);
    lastProcessHeartbeatMap.set(botId, Date.now());

    child.on('message', (msg: any) => {
      if (!msg || !msg.type) return;

      // Update heartbeat timestamp on every incoming IPC message
      lastProcessHeartbeatMap.set(botId, Date.now());

      if (msg.type === 'log') {
        addBotLog(botId, msg.data);
      } else if (msg.type === 'ipc_heartbeat') {
        if (msg.isWsOpen) {
          botDisconnectedSinceMap.delete(botId);
        } else if (!botDisconnectedSinceMap.has(botId)) {
          botDisconnectedSinceMap.set(botId, Date.now());
        }
      } else if (msg.type === 'status_change') {
        if (userStoppedBotIds.has(botId)) {
          return;
        }
        const currentBots = getBots();
        const cb = currentBots.find(x => x.id === botId);
        if (cb) {
          // If the user has commanded this bot to stop, ignore any status_change (e.g. reconnecting) from terminating process
          if (cb.desiredStatus === 'stopped' && msg.status !== 'stopped') {
            return;
          }
          cb.status = msg.status;
          if (msg.status === 'running') {
            cb.lastError = null;
            botDisconnectedSinceMap.delete(botId);
          } else {
            if (!botDisconnectedSinceMap.has(botId)) {
              botDisconnectedSinceMap.set(botId, Date.now());
            }
            if (msg.lastError !== undefined) {
              cb.lastError = msg.lastError;
            }
          }
          saveBots(currentBots);
          broadcastSSE(botId, 'status', { status: cb.status, lastError: cb.lastError });
        }
      } else if (msg.type === 'player_update') {
        roomPlayersMap.set(botId, msg.players);
        broadcastSSE(botId, 'players', msg.players);
      } else if (msg.type === 'PRIVATE_MESSAGE_RECEIVED' || msg.type === 'DM_MESSAGE') {
        if (msg.message) {
          addBotPrivateMessage(botId, msg.message);
        }
      } else if (msg.type === 'supervision_metrics') {
        botMetricsMap.set(botId, msg.metrics);
        broadcastSSE(botId, 'metrics', msg.metrics);
      } else if (msg.type === 'session_info') {
        botSessionInfoMap.set(botId, {
          roomName: msg.roomName,
          botRealName: msg.botUsername,
          botUserId: msg.botUserId,
          roomOwnerId: msg.roomOwnerId
        });
        const currentBots = getBots();
        const cb = currentBots.find(x => x.id === botId);
        if (cb) {
          let changed = false;
          if (msg.roomName && cb.roomName !== msg.roomName) {
            cb.roomName = msg.roomName;
            changed = true;
          }
          if (msg.botUsername && cb.botRealName !== msg.botUsername) {
            cb.botRealName = msg.botUsername;
            changed = true;
          }
          if (msg.botUserId && cb.botUserId !== msg.botUserId) {
            cb.botUserId = msg.botUserId;
            changed = true;
          }
          if (msg.roomOwnerId && cb.roomOwnerId !== msg.roomOwnerId) {
            cb.roomOwnerId = msg.roomOwnerId;
            changed = true;
          }
          if (changed) {
            saveBots(currentBots);
            broadcastSSE(botId, 'bot_updated', cb);
          }
        }
      } else if (msg.type === 'SAVE_CUSTOM_OUTFIT') {
        saveCustomOutfitToServer(msg.outfit);
      } else if (msg.type === 'SAVE_CUSTOM_EMOTE') {
        saveGlobalCustomEmote(msg.emote);
      } else if (msg.type === 'UPDATE_CUSTOM_EMOTES') {
        if (Array.isArray(msg.customEmotes)) {
          const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
          try {
            fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(msg.customEmotes, null, 2), 'utf-8');
          } catch (e) {}

          // Sync to all bot configs
          const bots = getBots();
          bots.forEach(b => {
            try {
              const bCfg = getBotConfig(b.id);
              bCfg.customEmotes = msg.customEmotes;
              saveBotConfig(b.id, bCfg);
            } catch (e) {}
          });

          // Broadcast to all other bot processes
          for (const [otherId, child] of botProcesses.entries()) {
            if (otherId !== botId && child && child.connected) {
              try {
                child.send({ type: 'UPDATE_CUSTOM_EMOTES', customEmotes: msg.customEmotes });
              } catch (e) {}
            }
          }

          // Broadcast SSE
          sseClients.forEach((clientSet) => {
            const data = `event: custom_emotes_updated\ndata: ${JSON.stringify(msg.customEmotes)}\n\n`;
            clientSet.forEach(res => {
              try { res.write(data); } catch (e) { clientSet.delete(res); }
            });
          });
        }
      } else if (msg.type === 'UPDATE_TELEPORT_POINTS') {
        const botEntry = getBots().find(b => b.id === botId);
        const actualRoomId = msg.roomId || botEntry?.roomId;
        saveGlobalTeleportPoints(msg.teleportPoints, actualRoomId, msg.deletedKey);
        try {
          const currentCfg = getBotConfig(botId);
          if (!currentCfg.teleportPoints) currentCfg.teleportPoints = {};
          if (msg.deletedKey) {
            delete currentCfg.teleportPoints[msg.deletedKey];
          }
          if (msg.teleportPoints && typeof msg.teleportPoints === 'object') {
            for (const [k, v] of Object.entries(msg.teleportPoints)) {
              if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
                currentCfg.teleportPoints[k] = v;
              }
            }
          }
          saveBotConfig(botId, currentCfg);
          broadcastSSE(botId, 'config_updated', currentCfg);
        } catch (e) {}
      } else if (msg.type === 'UPDATE_USER_ALIASES') {
        const botEntry = getBots().find(b => b.id === botId);
        const actualRoomId = msg.roomId || botEntry?.roomId;
        saveGlobalUserAliases(msg.userAliases, actualRoomId, msg.deletedKey);
        try {
          const currentCfg = getBotConfig(botId);
          if (!currentCfg.userAliases) currentCfg.userAliases = {};
          if (msg.deletedKey && currentCfg.userAliases[msg.deletedKey.toLowerCase()]) {
            delete currentCfg.userAliases[msg.deletedKey.toLowerCase()];
          }
          if (msg.userAliases && typeof msg.userAliases === 'object') {
            currentCfg.userAliases = { ...currentCfg.userAliases, ...msg.userAliases };
          }
          saveBotConfig(botId, currentCfg);
          broadcastSSE(botId, 'config_updated', currentCfg);
        } catch (e) {}
      } else if (msg.type === 'UPDATE_ROLES') {
        try {
          const currentCfg = getBotConfig(botId);
          currentCfg.roles = { ...(currentCfg.roles || {}), ...(msg.roles || {}) };
          saveBotConfig(botId, currentCfg);
          broadcastSSE(botId, 'config_updated', currentCfg);
        } catch (e) {}
      } else if (msg.type === 'UPDATE_BOT_POSITION') {
        try {
          if (msg.position && typeof msg.position === 'object') {
            const currentCfg = getBotConfig(botId);
            currentCfg.bot_position = msg.position;
            currentCfg.saved_position = msg.position;
            currentCfg.botHome = msg.position;
            currentCfg.fixed_position = msg.position;
            currentCfg.standing_position = msg.position;
            currentCfg.autoReturnToHome = true;
            if (msg.botHeightLevel !== undefined) {
              currentCfg.botHeightLevel = msg.botHeightLevel;
            }
            saveBotConfig(botId, currentCfg);
            broadcastSSE(botId, 'config_updated', currentCfg);
          }
        } catch (e) {}
      } else if (msg.type === 'UPDATE_CONFIG') {
        if (msg.config) {
          try {
            const botEntry = getBots().find(b => b.id === botId);
            const actualRoomId = msg.config.roomId || botEntry?.roomId;
            saveBotConfig(botId, msg.config);
            if (msg.config.teleportPoints) {
              saveGlobalTeleportPoints(msg.config.teleportPoints, actualRoomId);
            }
            if (msg.config.userAliases) {
              saveGlobalUserAliases(msg.config.userAliases, actualRoomId);
            }
            broadcastSSE(botId, 'config_updated', msg.config);
          } catch (e) {}
        }
      }
    });

    child.on('exit', (code) => {
      botProcesses.delete(botId);
      lastProcessHeartbeatMap.delete(botId);
      botDisconnectedSinceMap.delete(botId);
      const currentBots = getBots();
      const cb = currentBots.find(x => x.id === botId);
      
      const isUserStopped = userStoppedBotIds.has(botId) || !cb || cb.desiredStatus === 'stopped';
      if (cb) {
        cb.status = isUserStopped ? 'stopped' : 'reconnecting';
        if (isUserStopped) {
          cb.lastError = null;
          cb.desiredStatus = 'stopped';
        }
        saveBots(currentBots);
        broadcastSSE(botId, 'status', { status: cb.status, lastError: cb.lastError });
      }

      addBotLog(botId, {
        id: Math.random().toString(36).substring(2, 9),
        botId,
        type: isUserStopped ? 'info' : 'warn',
        message: isUserStopped 
          ? `تم توقيف البوت وخروجه من الغرفة نهائياً بنجاح`
          : `🚨 [حارس السيرفر 24/7]: انقطعت عملية البوت (كود: ${code ?? 0}). جاري التشغيل المباشر وإعادة إدخال البوت للغرفة فوراً...`,
        timestamp: Date.now()
      });

      // Auto-Resurrect ONLY if the bot was NOT explicitly stopped by user
      if (!isUserStopped && cb && cb.desiredStatus === 'running' && !userStoppedBotIds.has(botId)) {
        setTimeout(() => {
          const checkBots = getBots();
          const target = checkBots.find(x => x.id === botId);
          if (target && target.desiredStatus === 'running' && target.status !== 'stopped' && !userStoppedBotIds.has(botId)) {
            console.log(`[Server Auto-Resurrect] Resurrecting bot ${botId} immediately after process exit...`);
            startBotProcess(botId);
          }
        }, 300);
      }
    });

    return true;
  } catch (err: any) {
    console.error(`Failed to fork bot process ${botId}:`, err);
    return false;
  }
}

// Stop Bot Process
function stopBotProcess(botId: string): boolean {
  userStoppedBotIds.add(botId);
  const bots = getBots();
  const b = bots.find(x => x.id === botId);
  if (b) {
    b.status = 'stopped';
    b.desiredStatus = 'stopped';
    b.lastError = null;
    saveBots(bots);
    broadcastSSE(botId, 'status', { status: 'stopped', lastError: null });
  }

  const child = botProcesses.get(botId);
  botProcesses.delete(botId);
  lastProcessHeartbeatMap.delete(botId);
  botDisconnectedSinceMap.delete(botId);

  if (child) {
    const childPid = child.pid;
    try { child.send({ type: 'STOP' }); } catch (e) {}
    // Allow 400ms grace period for clean WebSocket LeaveRoomRequest and Close handshake
    setTimeout(() => {
      try { child.kill('SIGTERM'); } catch (e) {}
      if (childPid) { try { process.kill(childPid, 'SIGTERM'); } catch (e) {} }
    }, 400);
    setTimeout(() => {
      try { child.kill('SIGKILL'); } catch (e) {}
      if (childPid) { try { process.kill(childPid, 'SIGKILL'); } catch (e) {} }
      killOrphanProcessForBot(botId);
    }, 900);
  } else {
    killOrphanProcessForBot(botId);
  }

  return true;
}

// Resume saved running bots on server startup (Never auto-seed or recreate deleted bots)
function resumeSavedBotsOnStartup() {
  const bots = getBots();
  if (bots.length === 0) {
    console.log('[Server Init] No bots registered. Clean state.');
    return;
  }

  // Restart only bots that are not explicitly stopped by the user
  bots.forEach(b => {
    if (b.desiredStatus === 'running') {
      console.log(`[Server Init] Resuming active bot ${b.name} (${b.id}) on server startup...`);
      startBotProcess(b.id);
    }
  });
}
resumeSavedBotsOnStartup();

// Tier-2 Server Watchdog Loop: Ultra-Strict 24/7 Presence Guarantee (Runs every 4 seconds)
setInterval(() => {
  try {
    const bots = getBots();
    const now = Date.now();

    bots.forEach(b => {
      // Monitor and resurrect ONLY bots that the user has explicitly set to 'running'
      if (!userStoppedBotIds.has(b.id) && b.desiredStatus === 'running') {
        const child = botProcesses.get(b.id);
        const lastHeartbeat = lastProcessHeartbeatMap.get(b.id) || 0;

        // Check A: Process is missing or dead
        if (!child || child.killed || child.exitCode !== null) {
          console.log(`[Server 24/7 Super-Watchdog] 🧟‍♂️ Bot ${b.id} process missing or dead. Resurrecting process immediately...`);
          startBotProcess(b.id);
          return;
        }

        // Check B: Deadlocked / Frozen Process Check (No IPC heartbeat for > 180s)
        if (lastHeartbeat > 0 && (now - lastHeartbeat > 180000)) {
          console.warn(`[Server 24/7 Super-Watchdog] 🚨 Bot ${b.id} process frozen (no IPC message for ${Math.round((now - lastHeartbeat)/1000)}s). Terminating and resurrecting fresh instance...`);
          try { child.kill('SIGKILL'); } catch (e) {}
          botProcesses.delete(b.id);
          lastProcessHeartbeatMap.delete(b.id);
          botDisconnectedSinceMap.delete(b.id);
          startBotProcess(b.id);
          return;
        }

        // Check C: Stalled / Disconnected State Check (Bot disconnected or in error for > 75s while desiredStatus is running)
        const disconnectedSince = botDisconnectedSinceMap.get(b.id);
        if (b.status !== 'running' && disconnectedSince && (now - disconnectedSince > 75000)) {
          console.warn(`[Server 24/7 Super-Watchdog] 🚨 Bot ${b.id} (${b.name}) disconnected or in error (${b.status}) for ${Math.round((now - disconnectedSince)/1000)}s. Resurrecting fresh instance immediately...`);
          try { child.kill('SIGKILL'); } catch (e) {}
          botProcesses.delete(b.id);
          lastProcessHeartbeatMap.delete(b.id);
          botDisconnectedSinceMap.delete(b.id);
          startBotProcess(b.id);
          return;
        }
      } else {
        // If bot is stopped by user, strictly terminate any lingering process
        const child = botProcesses.get(b.id);
        if (child && !child.killed && child.exitCode === null) {
          console.log(`[Server 24/7 Watchdog] 🛑 Terminating lingering process for user-stopped bot ${b.id}...`);
          try { child.send({ type: 'STOP' }); } catch(e){}
          try { child.kill('SIGKILL'); } catch (e) {}
          if (child.pid) { try { process.kill(child.pid, 'SIGKILL'); } catch (e) {} }
          botProcesses.delete(b.id);
          lastProcessHeartbeatMap.delete(b.id);
          botDisconnectedSinceMap.delete(b.id);
        }
        killOrphanProcessForBot(b.id);
      }
    });
  } catch (err) {
    console.error('[Server 24/7 Super-Watchdog Error]:', err);
  }
}, 4000);

// ================= 24/7 BULLETPROOF KEEP-ALIVE SYSTEM =================
// Set of known public hostnames to keep server active via real external HTTPS requests
const knownAppHosts = new Set<string>([
  'ais-dev-pxs5q5nptl7hjl5mljgu6m-248610742785.europe-west2.run.app',
  'ais-pre-pxs5q5nptl7hjl5mljgu6m-248610742785.europe-west2.run.app'
]);

if (process.env.APP_URL) {
  try {
    const parsed = new URL(process.env.APP_URL);
    if (parsed.host) {
      knownAppHosts.add(parsed.host);
    }
  } catch (e) {}
}

// Middleware: Auto-register any domain accessed by user/browser
app.use((req, res, next) => {
  const hostHeader = (req.headers['x-forwarded-host'] || req.headers['host']) as string;
  if (hostHeader && !hostHeader.includes('localhost') && !hostHeader.includes('127.0.0.1')) {
    const cleanHost = hostHeader.split(':')[0].trim();
    if (cleanHost && !knownAppHosts.has(cleanHost)) {
      knownAppHosts.add(cleanHost);
      console.log(`🚀 [Keep-Alive Engine] Registered public domain for 24/7 persistence: https://${cleanHost}`);
    }
  }
  next();
});

// Endpoint handler for health and keep-alive
const handleKeepAlivePing = (req: express.Request, res: express.Response) => {
  const bots = getBots();
  const activeBots = bots.filter(b => b.desiredStatus !== 'stopped');
  const runningBotsDetails = activeBots.map(b => ({
    id: b.id,
    name: b.name,
    botRealName: b.botRealName || b.name,
    roomName: b.roomName || 'غرفة Highrise',
    hasProcess: botProcesses.has(b.id),
    status: botProcesses.has(b.id) ? 'running' : 'reconnecting'
  }));

  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    status: 'online',
    message: 'Highrise 24/7 Multi-Bot Continuous Host Engine is ACTIVE',
    timestamp: Date.now(),
    uptimeSeconds: Math.floor(process.uptime()),
    activeBotsCount: activeBots.length,
    activeProcesses: botProcesses.size,
    registeredHosts: Array.from(knownAppHosts),
    bots: runningBotsDetails
  });
};

app.get('/api/ping', handleKeepAlivePing);
app.get('/api/keepalive', handleKeepAlivePing);
app.get('/api/health', handleKeepAlivePing);

// 1. High-Frequency Local Self-Ping (every 25 seconds) to maintain active Node event loop
setInterval(async () => {
  try {
    const port = PORT || 3000;
    http.get(`http://127.0.0.1:${port}/api/ping`, (res) => {
      res.resume();
    }).on('error', () => {});
  } catch (e) {}
}, 25000);

// 2. External HTTPS Self-Pinger (every 2.5 minutes) to prevent Cloud Run sleep/idling
function httpsPingWithRedirect(urlStr: string, maxRedirects = 2) {
  try {
    const req = https.get(urlStr, {
      headers: { 'User-Agent': 'Highrise-Cloud-Keeper/24-7' },
      timeout: 10000
    }, (res) => {
      if ((res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307) && res.headers.location && maxRedirects > 0) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          const parsed = new URL(urlStr);
          redirectUrl = `${parsed.protocol}//${parsed.host}${redirectUrl}`;
        }
        res.resume();
        httpsPingWithRedirect(redirectUrl, maxRedirects - 1);
        return;
      }
      res.resume();
    });
    req.on('error', () => {});
  } catch (e) {}
}

setInterval(() => {
  knownAppHosts.forEach((host) => {
    httpsPingWithRedirect(`https://${host}/api/health`);
  });
}, 2.5 * 60 * 1000);

// ================= API ROUTES =================

// Get all bots
app.get('/api/bots', (req, res) => {
  const bots = getBots();
  // attach live process status
  const botsWithProcess = bots.map(b => {
    const isStopped = userStoppedBotIds.has(b.id) || b.desiredStatus === 'stopped';
    if (isStopped) {
      if (botProcesses.has(b.id)) {
        stopBotProcess(b.id);
      }
      return { ...b, status: 'stopped', desiredStatus: 'stopped' };
    }
    return {
      ...b,
      status: botProcesses.has(b.id) ? 'running' : (b.status === 'running' ? 'stopped' : b.status)
    };
  });
  res.json(botsWithProcess);
});

// Add new bot
app.post('/api/bots', async (req, res) => {
  const { name, botRealName, apiToken, roomUrl, autoStart } = req.body;
  if (!name || !apiToken || !roomUrl) {
    return res.status(400).json({ error: 'اسم البوت والتوقيع والرابط معلومات مطلوبة' });
  }

  const { roomId, ownedRoomId, inviteId } = parseHighriseRoomUrl(roomUrl);
  const targetRoomId = ownedRoomId || roomId;

  // Auto-probe real in-game metadata immediately
  let detectedRealName = botRealName;
  let detectedRoomName = '';
  let detectedUserId = '';
  let detectedOwnerId = '';

  try {
    const probed = await probeHighriseDetails(apiToken, targetRoomId);
    if (probed.success) {
      if (probed.botUsername) detectedRealName = probed.botUsername;
      if (probed.roomName) detectedRoomName = probed.roomName;
      if (probed.botUserId) detectedUserId = probed.botUserId;
      if (probed.roomOwnerId) detectedOwnerId = probed.roomOwnerId;
    }
  } catch (e) {}

  const newBot = {
    id: 'bot_' + Math.random().toString(36).substring(2, 9),
    name: name || detectedRealName || 'بوت Highrise',
    botRealName: detectedRealName || name,
    roomName: detectedRoomName || '',
    botUserId: detectedUserId || '',
    roomOwnerId: detectedOwnerId || '',
    apiToken,
    roomId: targetRoomId,
    ownedRoomId,
    inviteId,
    status: 'stopped',
    createdAt: Date.now(),
    isCustomCode: false,
    customCode: '',
    isDemo: false
  };

  unmarkBotAsPermanentlyDeleted(newBot.id);
  const existingBots = getBots();
  existingBots.push(newBot);
  saveBots(existingBots);

  // Initialize config file
  saveBotConfig(newBot.id, getBotConfig(newBot.id));

  if (autoStart) {
    startBotProcess(newBot.id);
  }

  res.json(newBot);
});

// Probe endpoint for live real-time detection in UI
app.post('/api/bots/probe', async (req, res) => {
  const { apiToken, roomUrl } = req.body;
  if (!apiToken || !apiToken.trim()) {
    return res.status(400).json({ success: false, error: 'رمز التوكن مطلوب' });
  }

  const { roomId, ownedRoomId } = parseHighriseRoomUrl(roomUrl || '');
  const targetRoomId = ownedRoomId || roomId;

  try {
    const probed = await probeHighriseDetails(apiToken, targetRoomId);
    res.json(probed);
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

// Restore / Sync Backup from LocalStorage if server lost state
app.post('/api/bots/sync-backup', (req, res) => {
  try {
    const { bots: clientBots, configs: clientConfigs } = req.body;
    if (!Array.isArray(clientBots)) {
      return res.status(400).json({ error: 'Invalid backup payload' });
    }

    const serverBots = getBots();
    let updated = false;

    for (const cBot of clientBots) {
      if (!cBot || !cBot.id || isBotPermanentlyDeleted(cBot.id)) continue;
      const existing = serverBots.find(b => b.id === cBot.id);
      if (!existing) {
        serverBots.push(cBot);
        updated = true;
        if (clientConfigs && clientConfigs[cBot.id]) {
          saveBotConfig(cBot.id, clientConfigs[cBot.id]);
        }
      }
    }

    if (updated) {
      saveBots(serverBots);
    }

    res.json({ success: true, count: serverBots.length, bots: serverBots });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Update bot metadata
app.put('/api/bots/:id', async (req, res) => {
  const { id } = req.params;
  const { name, botRealName, apiToken, roomUrl, isCustomCode, customCode } = req.body;

  const bots = getBots();
  const botIndex = bots.findIndex(b => b.id === id);
  if (botIndex === -1) {
    return res.status(404).json({ error: 'البوت غير موجود' });
  }

  if (roomUrl) {
    const parsed = parseHighriseRoomUrl(roomUrl);
    bots[botIndex].roomId = parsed.ownedRoomId || parsed.roomId;
    bots[botIndex].ownedRoomId = parsed.ownedRoomId;
    bots[botIndex].inviteId = parsed.inviteId;
  }

  if (name !== undefined) bots[botIndex].name = name;
  if (botRealName !== undefined) bots[botIndex].botRealName = botRealName;
  if (apiToken !== undefined) bots[botIndex].apiToken = apiToken;
  if (isCustomCode !== undefined) bots[botIndex].isCustomCode = isCustomCode;
  if (customCode !== undefined) bots[botIndex].customCode = customCode;

  // If token or room changed, probe live details
  if (apiToken || roomUrl) {
    try {
      const probed = await probeHighriseDetails(bots[botIndex].apiToken, bots[botIndex].roomId);
      if (probed.success) {
        if (probed.botUsername) bots[botIndex].botRealName = probed.botUsername;
        if (probed.roomName) bots[botIndex].roomName = probed.roomName;
        if (probed.botUserId) bots[botIndex].botUserId = probed.botUserId;
        if (probed.roomOwnerId) bots[botIndex].roomOwnerId = probed.roomOwnerId;
      }
    } catch(e) {}
  }

  saveBots(bots);

  // If running, send RELOAD_CODE via IPC
  const child = botProcesses.get(id);
  if (child && customCode !== undefined) {
    child.send({ type: 'RELOAD_CODE', customCode });
  }

  broadcastSSE(id, 'bot_updated', bots[botIndex]);
  res.json(bots[botIndex]);
});

// Delete bot permanently (Zero Residual Data Retention)
app.delete('/api/bots/:id', (req, res) => {
  const { id } = req.params;

  // 1. Force kill and cleanup running process
  const child = botProcesses.get(id);
  if (child) {
    try { child.send({ type: 'STOP' }); } catch (e) {}
    try { child.kill('SIGKILL'); } catch (e) {}
    botProcesses.delete(id);
  }

  // 2. Remove all in-memory state & maps
  lastProcessHeartbeatMap.delete(id);
  botLogs.delete(id);
  roomPlayersMap.delete(id);
  botMetricsMap.delete(id);
  botSessionInfoMap.delete(id);

  // 3. Notify and close SSE clients
  const clients = sseClients.get(id);
  if (clients) {
    clients.forEach(c => {
      try {
        c.write(`event: bot_deleted\ndata: ${JSON.stringify({ id, deleted: true })}\n\n`);
        c.end();
      } catch (e) {}
    });
    sseClients.delete(id);
  }

  // 4. Mark permanently deleted and remove from bots.json
  let bots = getBots();
  const deletedBot = bots.find(b => b.id === id);
  markBotAsPermanentlyDeleted(id);
  bots = bots.filter(b => b.id !== id);
  saveBots(bots);

  // 5. Permanently unlink config file from disk
  const configPath = path.join(DATA_DIR, `bot_data_${id}.json`);
  if (fs.existsSync(configPath)) {
    try {
      fs.unlinkSync(configPath);
    } catch (e) {
      console.error(`Error unlinking config for bot ${id}:`, e);
    }
  }

  console.log(`[Bot Shredder] 💥 Bot ${id} (${deletedBot?.name || 'Unknown'}) was PERMANENTLY DESTROYED with zero residual data.`);

  res.json({
    success: true,
    permanent: true,
    message: 'تم حذف البوت وجميع بياناته وإعداداته وسجلاته نهائياً وإلى الأبد دون ترك أي أثر في السيرفر أو النظام.'
  });
});

// ================= BACKUP & EXTERNAL DATA PERSISTENCE =================

// Export Complete System Backup (JSON)
app.get('/api/backup/export', (req, res) => {
  try {
    const bots = getBots();
    const configs: Record<string, any> = {};

    bots.forEach(b => {
      configs[b.id] = getBotConfig(b.id);
    });

    const customOutfits = getCustomOutfits();
    const customEmotes = getGlobalCustomEmotes();

    const backupData = {
      version: 2,
      appName: 'Highrise Multi-Bot System',
      exportedAt: Date.now(),
      exportedAtFormatted: new Date().toISOString(),
      botsCount: bots.length,
      bots,
      configs,
      customOutfits,
      customEmotes
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="highrise_bots_backup_${Date.now()}.json"`);
    res.json(backupData);
  } catch (err: any) {
    res.status(500).json({ error: `فشل تصدير النسخة الاحتياطية: ${err.message}` });
  }
});

// Import and Restore System Backup
app.post('/api/backup/import', (req, res) => {
  try {
    const { bots, configs, customOutfits, customEmotes } = req.body;

    if (!Array.isArray(bots)) {
      return res.status(400).json({ error: 'صيغة ملف النسخة الاحتياطية غير صالحة' });
    }

    // Save bots
    saveBots(bots);

    // Save individual bot configs
    if (configs && typeof configs === 'object') {
      Object.keys(configs).forEach(botId => {
        saveBotConfig(botId, configs[botId]);
      });
    }

    // Save custom outfits if present
    if (Array.isArray(customOutfits)) {
      fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(customOutfits, null, 2), 'utf-8');
    }

    // Save custom emotes if present
    if (Array.isArray(customEmotes)) {
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(customEmotes, null, 2), 'utf-8');
    }

    // Restart any active bots
    bots.forEach(b => {
      if (b.status === 'running' || b.desiredStatus === 'running') {
        stopBotProcess(b.id);
        setTimeout(() => startBotProcess(b.id), 400);
      }
    });

    res.json({
      success: true,
      message: `تم استرجاع عدد ${bots.length} بوت وإعداداتهم ورقصاتهم وأطقمهم بنجاح!`,
      botsCount: bots.length
    });
  } catch (err: any) {
    res.status(500).json({ error: `فشل استرجاع النسخة الاحتياطية: ${err.message}` });
  }
});

// Generate Standalone Runnable Script for External Server (VPS, PM2, Docker, Railway, Render, Local PC)
app.get('/api/bots/:id/export-runner', (req, res) => {
  const { id } = req.params;
  const bots = getBots();
  const bot = bots.find(b => b.id === id);

  if (!bot) {
    return res.status(404).json({ error: 'البوت غير موجود' });
  }

  const config = getBotConfig(id);
  const customOutfits = getCustomOutfits();
  const customEmotes = getGlobalCustomEmotes();

  const scriptContent = `/**
 * ========================================================================
 * 🤖 HIGHRISE 24/7 STANDALONE BOT RUNNER
 * Generated for Bot: ${bot.name} (@${bot.botRealName || bot.name})
 * Created: ${new Date().toISOString()}
 * ========================================================================
 * 
 * 🚀 QUICK RUN INSTRUCTIONS ON ANY EXTERNAL SERVER (VPS / PM2 / Docker / Local):
 * 
 * 1. Install Node.js (v18+)
 * 2. Create a folder and initialize npm:
 *      mkdir highrise-bot && cd highrise-bot
 *      npm init -y
 *      npm install ws
 * 3. Save this file as: bot_runner.js
 * 4. Run directly:
 *      node bot_runner.js
 * 5. Or run 24/7 with PM2:
 *      npm install -g pm2
 *      pm2 start bot_runner.js --name "highrise-${bot.name.replace(/\\s+/g, '-')}"
 *      pm2 save
 *      pm2 startup
 * ========================================================================
 */

const WebSocket = require('ws');

// Bot Credentials & Identity
const BOT_CONFIG = {
  id: ${JSON.stringify(bot.id)},
  name: ${JSON.stringify(bot.name)},
  botRealName: ${JSON.stringify(bot.botRealName || bot.name)},
  apiToken: ${JSON.stringify(bot.apiToken)},
  roomId: ${JSON.stringify(bot.roomId || bot.ownedRoomId)},
  ownedRoomId: ${JSON.stringify(bot.ownedRoomId || '')},
  inviteId: ${JSON.stringify(bot.inviteId || '')},
};

// Behavior & Rules Configuration
const SETTINGS = ${JSON.stringify(config, null, 2)};

// Custom Saved Outfits
const CUSTOM_OUTFITS = ${JSON.stringify(customOutfits, null, 2)};

// Custom Saved Emotes
const CUSTOM_EMOTES = ${JSON.stringify(customEmotes, null, 2)};

console.log('----------------------------------------------------');
console.log('🤖 Starting Standalone Highrise Bot: ' + BOT_CONFIG.name);
console.log('🏠 Target Room ID: ' + BOT_CONFIG.roomId);
console.log('🔑 Token: ••••••••' + (BOT_CONFIG.apiToken || '').slice(-4));
console.log('----------------------------------------------------');

let ws = null;
let keepAliveTimer = null;
let reconnectInterval = 3000;
let roomPlayers = new Map();
let isEmoting = false;
let currentEmote = SETTINGS.currentEmote || 'dance-duckwalk';

function log(type, msg) {
  const time = new Date().toLocaleTimeString();
  console.log(\`[\${time}] [\${type.toUpperCase()}] \${msg}\`);
}

function sendWs(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch (e) {
      log('error', 'Failed to send WS packet: ' + e.message);
    }
  }
}

function sendChat(message, color = '') {
  if (!message) return;
  sendWs({
    _type: 'ChatRequest',
    message: String(message),
    color: color || SETTINGS.welcome?.color || '',
    whisper: false,
    rid: 'chat_' + Date.now()
  });
  log('chat', 'Bot said: ' + message);
}

function performEmote(emoteName = 'dance-duckwalk', targetUserId = null) {
  const emote = String(emoteName || 'dance-duckwalk');
  const payload = {
    _type: 'EmoteRequest',
    emote_id: emote,
    rid: 'emote_' + Date.now()
  };
  if (targetUserId) {
    payload.target_user_id = targetUserId;
  }
  sendWs(payload);
}

const pendingReactionMap = new Map();
let reactionRidSeq = 0;

function sendReaction(targetUserId, reactionType = 'heart', count = 1) {
  return new Promise(async (resolve) => {
    if (!targetUserId || !/^[a-f0-9]{24}$/i.test(String(targetUserId).trim())) {
      log('warn', '⚠️ Invalid target_user_id for ReactionRequest: ' + targetUserId);
      resolve({ ok: false, confirmedCount: 0, errors: ['معرف اللاعب غير صالح'] });
      return;
    }
    const APPROVED = ['heart', 'clap', 'wave', 'wink', 'thumbs'];
    const norm = String(reactionType || '').trim().toLowerCase();
    if (!APPROVED.includes(norm)) {
      log('error', \`❌ Invalid reaction value: \${reactionType}. Allowed: \${APPROVED.join(', ')}\`);
      resolve({ ok: false, confirmedCount: 0, errors: [\`تفاعل غير معتمد: \${reactionType}\`] });
      return;
    }
    const validReaction = norm;
    const repeatCount = Math.min(Math.max(1, count), 10);
    let confirmedCount = 0;
    const errors = [];

    for (let i = 0; i < repeatCount; i++) {
      if (i > 0) await new Promise(r => setTimeout(r, 220));
      const res = await new Promise((resOne) => {
        reactionRidSeq = (reactionRidSeq + 1) % 1000000;
        const rid = \`react_\${Date.now().toString(36)}_\${reactionRidSeq}_\${Math.random().toString(36).slice(2, 7)}\`;
        const packet = {
          _type: 'ReactionRequest',
          reaction: validReaction,
          target_user_id: String(targetUserId).trim(),
          rid
        };
        const timer = setTimeout(() => {
          if (pendingReactionMap.has(rid)) {
            pendingReactionMap.delete(rid);
            log('warn', \`⏱️ ReactionServerResponse Timeout | نوع الطلب: ReactionRequest | reaction: \${validReaction} | target_user_id: \${packet.target_user_id} | rid: \${rid} | استجابة الخادم: timeout\`);
            resOne({ confirmed: false, error: 'انتهت مهلة تأكيد الخادم (ReactionResponse)' });
          }
        }, 3500);
        pendingReactionMap.set(rid, { rid, reaction: validReaction, targetUserId: packet.target_user_id, timer, resolve: resOne });
        log('reaction', \`📤 نوع الطلب: ReactionRequest | reaction: \${packet.reaction} | target_user_id: \${packet.target_user_id} | rid: \${packet.rid} | Packet: \${JSON.stringify(packet)}\`);
        sendWs(packet);
      });
      if (res.confirmed) confirmedCount++;
      else if (res.error) errors.push(res.error);
    }
    resolve({ ok: confirmedCount > 0 && errors.length === 0, confirmedCount, errors });
  });
}

function connect() {
  log('info', 'Connecting to Highrise Gateway...');

  const token = (BOT_CONFIG.apiToken || '').trim();
  const room = (BOT_CONFIG.ownedRoomId || BOT_CONFIG.roomId || '').trim();

  try {
    ws = new WebSocket('wss://highrise.game/web/botapi', {
      headers: {
        'api-token': token,
        'room-id': room
      }
    });

    ws.on('open', () => {
      log('success', '🟢 Connected successfully to Highrise Gateway!');
      reconnectInterval = 3000;

      // Start keep-alive ping
      if (keepAliveTimer) clearInterval(keepAliveTimer);
      keepAliveTimer = setInterval(() => {
        sendWs({ _type: 'KeepaliveRequest', rid: 'keep_' + Date.now() });
      }, 15000);

      // Start continuous Duckwalk dance
      setTimeout(() => {
        performEmote('dance-duckwalk');
      }, 1500);
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        handlePacket(msg);
      } catch (err) {
        log('error', 'Error parsing packet: ' + err.message);
      }
    });

    ws.on('close', (code, reason) => {
      log('warn', \`🔴 Disconnected from Highrise (code: \${code}). Reconnecting in \${reconnectInterval/1000}s...\`);
      if (keepAliveTimer) clearInterval(keepAliveTimer);
      setTimeout(connect, reconnectInterval);
      reconnectInterval = Math.min(reconnectInterval * 1.5, 30000);
    });

    ws.on('error', (err) => {
      log('error', 'WebSocket error: ' + err.message);
    });

  } catch (err) {
    log('error', 'Connection init error: ' + err.message);
    setTimeout(connect, 5000);
  }
}

async function handlePacket(payload) {
  if (!payload || !payload._type) return;

  if (payload._type === 'SessionMetadata') {
    log('info', \`Session initialized. Bot ID: \${payload.user_id} | Room: \${payload.room_info?.room_name || 'N/A'}\`);
    sendWs({ _type: 'GetRoomUsersRequest', rid: 'init_room_users_' + Date.now() });
    return;
  }

  if (payload._type === 'GetRoomUsersResponse') {
    const list = payload.content || [];
    list.forEach(item => {
      const u = Array.isArray(item) ? item[0] : (item?.user || item);
      if (u && u.username && u.id) roomPlayers.set(u.username.toLowerCase(), u);
    });
    return;
  }

  if (payload._type === 'ReactionResponse') {
    const p = payload.rid ? pendingReactionMap.get(payload.rid) : null;
    log('reaction', \`📥 نوع الطلب: ReactionRequest | reaction: \${p?.reaction || '?'} | target_user_id: \${p?.targetUserId || '?'} | rid: \${payload.rid || 'none'} | استجابة الخادم: \${JSON.stringify(payload)}\`);
    if (p) {
      pendingReactionMap.delete(payload.rid);
      clearTimeout(p.timer);
      if (payload.result && payload.result !== 'success') p.resolve({ confirmed: false, error: payload.result });
      else p.resolve({ confirmed: true });
    }
    return;
  }

  if (payload._type === 'ReactionEvent') {
    log('reaction', \`📥 ReactionEvent Raw: \${JSON.stringify(payload)}\`);
    return;
  }

  if (payload._type === 'Error') {
    log('error', \`📥 Highrise Error Raw: \${JSON.stringify(payload)}\`);
    if (payload.rid && pendingReactionMap.has(payload.rid)) {
      const p = pendingReactionMap.get(payload.rid);
      pendingReactionMap.delete(payload.rid);
      clearTimeout(p.timer);
      log('error', \`❌ نوع الطلب: ReactionRequest | reaction: \${p.reaction} | target_user_id: \${p.targetUserId} | rid: \${payload.rid} | استجابة الخادم: \${JSON.stringify(payload)}\`);
      p.resolve({ confirmed: false, error: payload.message || 'Server Error' });
    }
    return;
  }

  // Handle Player Joins
  if (payload._type === 'PlayerJoinedEvent' || payload._type === 'UserJoinedEvent') {
    const user = payload.user || payload;
    const username = user.username || user.name;
    if (username) {
      log('join', \`👋 User @\${username} joined the room.\`);
      roomPlayers.set(username.toLowerCase(), user);

      if (SETTINGS.welcome?.enabled) {
        setTimeout(() => {
          const msgs = SETTINGS.welcome.messages || ['<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨'];
          const chosen = msgs[Math.floor(Math.random() * msgs.length)];
          const finalMsg = chosen.replace(/@username/gi, '@' + username);
          sendChat(finalMsg, SETTINGS.welcome.color);
        }, (SETTINGS.welcome.delay || 2) * 1000);
      }
    }
  }

  // Handle Player Leaves
  if (payload._type === 'PlayerLeftEvent' || payload._type === 'UserLeftEvent') {
    const user = payload.user || payload;
    const username = user.username || user.name;
    if (username) {
      log('leave', \`👋 User @\${username} left the room.\`);
      roomPlayers.delete(username.toLowerCase());

      if (SETTINGS.goodbye?.enabled) {
        const msgs = SETTINGS.goodbye.messages || ['<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username'];
        const chosen = msgs[Math.floor(Math.random() * msgs.length)];
        const finalMsg = chosen.replace(/@username/gi, '@' + username);
        sendChat(finalMsg, SETTINGS.goodbye.color);
      }
    }
  }

  // Handle Chat Commands
  if (payload._type === 'ChatEvent') {
    const user = payload.user || {};
    const username = user.username || 'User';
    const text = (payload.message || '').trim();

    log('chat', \`[@\${username}]: \${text}\`);

    // Flying Reactions based on GauravGhost/hr-sdk: !h (heart), !s (wink), !l (thumbs), !b (clap), !c (wave)
    const flyingCmdMatch = text.match(/^!([hslbc])(?:\\s+(.*))?$/i);
    if (flyingCmdMatch) {
      const cmdKey = flyingCmdMatch[1].toLowerCase();
      const mapCfg = {
        h: { reaction: 'heart', label: 'قلوب 💕', color: '#FF6B9D' },
        s: { reaction: 'wink', label: 'قصاصات احتفالية 🎊', color: '#F1C40F' },
        l: { reaction: 'thumbs', label: 'إعجابات 💙', color: '#3498DB' },
        b: { reaction: 'clap', label: 'تصفيق 👏', color: '#2ECC71' },
        c: { reaction: 'wave', label: 'تحية 👋', color: '#9B59B6' }
      }[cmdKey];
      const parts = (flyingCmdMatch[2] || '').trim().split(/\\s+/).filter(Boolean);
      const rawTarget = (parts[0] || '').replace('@', '').trim();
      const count = Math.min(Math.max(1, parseInt(parts[1] || '1', 10) || 1), 10);
      if (rawTarget === 'الكل' || rawTarget.toLowerCase() === 'all') {
        let okPlayers = 0;
        for (const p of roomPlayers.values()) {
          const r = await sendReaction(p.id, mapCfg.reaction, count);
          if (r.confirmedCount > 0) okPlayers++;
        }
        if (okPlayers > 0) sendChat(\`📨 استلم الخادم طلب \${mapCfg.label} لـ \${okPlayers} لاعب (ReactionResponse — تحقق من الظهور بصرياً).\`, mapCfg.color);
        else sendChat(\`⚠️ تعذر قبول طلب \${mapCfg.label} في الغرفة حالياً.\`, '#E74C3C');
      } else if (!rawTarget) {
        const senderPlayer = roomPlayers.get(username.toLowerCase());
        const senderId = user.id || (senderPlayer ? senderPlayer.id : null);
        if (senderId) {
          const r = await sendReaction(senderId, mapCfg.reaction, count);
          if (r.confirmedCount > 0) sendChat(\`📨 استلم الخادم طلب \${mapCfg.label} إلى @\${username} (ReactionResponse — تحقق من الظهور بصرياً).\`, mapCfg.color);
          else sendChat(\`⚠️ تعذر قبول طلب \${mapCfg.label} إلى @\${username}: \${r.errors[0] || 'فشل التأكيد'}\`, '#E74C3C');
        }
      } else {
        const targetPlayer = roomPlayers.get(rawTarget.toLowerCase());
        if (targetPlayer && targetPlayer.id) {
          const r = await sendReaction(targetPlayer.id, mapCfg.reaction, count);
          if (r.confirmedCount > 0) sendChat(\`📨 استلم الخادم طلب \${mapCfg.label} إلى @\${targetPlayer.username || rawTarget} (ReactionResponse — تحقق من الظهور بصرياً).\`, mapCfg.color);
          else sendChat(\`⚠️ تعذر قبول طلب \${mapCfg.label} إلى @\${rawTarget}: \${r.errors[0] || 'فشل التأكيد'}\`, '#E74C3C');
        } else {
          sendChat(\`⚠️ اللاعب @\${rawTarget} غير موجود في الغرفة حالياً.\`, '#E74C3C');
        }
      }
      return;
    }

    // Arabic Heart Shortcut Commands: "قلب @اسم", "قلب", "قلب الكل"
    const heartMatch = text.match(/^(?:!|\\/)?(?:قلب|قلوب|حب|heart|hearts|love)\\s+@?([a-zA-Z0-9._\\u0600-\\u06FF]+)(?:\\s+(\\d+))?$/i);
    if (heartMatch) {
      const target = heartMatch[1].trim().replace('@', '');
      const count = Math.min(Math.max(1, parseInt(heartMatch[2] || '1', 10)), 10);
      if (target === 'الكل' || target === 'all') {
        let okPlayers = 0;
        for (const p of roomPlayers.values()) {
          const r = await sendReaction(p.id, 'heart', count);
          if (r.confirmedCount > 0) okPlayers++;
        }
        if (okPlayers > 0) sendChat(\`📨 استلم الخادم طلب قلوب طائرة لـ \${okPlayers} لاعب (ReactionResponse — تحقق من الظهور بصرياً).\`, '#9B59B6');
        else sendChat(\`⚠️ تعذر قبول طلب القلوب حالياً.\`, '#E74C3C');
      } else {
        const targetPlayer = roomPlayers.get(target.toLowerCase());
        if (targetPlayer && targetPlayer.id) {
          const r = await sendReaction(targetPlayer.id, 'heart', count);
          if (r.confirmedCount > 0) sendChat(\`📨 استلم الخادم طلب قلوب طائرة إلى @\${targetPlayer.username || target} (ReactionResponse — تحقق من الظهور بصرياً).\`, '#9B59B6');
          else sendChat(\`⚠️ تعذر قبول طلب القلوب لـ @\${target}: \${r.errors[0] || 'فشل التأكيد'}\`, '#E74C3C');
        } else {
          sendChat(\`⚠️ اللاعب @\${target} غير موجود في الغرفة حالياً.\`, '#E74C3C');
        }
      }
      return;
    }

    if (text === 'قلب') {
      const senderPlayer = roomPlayers.get(username.toLowerCase());
      const senderId = user.id || (senderPlayer ? senderPlayer.id : null);
      if (senderId) {
        const r = await sendReaction(senderId, 'heart', 1);
        if (r.confirmedCount > 0) sendChat(\`📨 استلم الخادم طلب قلب طائر إلى @\${username} (ReactionResponse — تحقق من الظهور بصرياً).\`, '#9B59B6');
        else sendChat(\`⚠️ تعذر قبول طلب القلب لـ @\${username}: \${r.errors[0] || 'فشل التأكيد'}\`, '#E74C3C');
      }
      return;
    }

    // Basic Command Handling
    if (text === 'رقص' || text === '!dance' || text === '/dance') {
      performEmote('dance-duckwalk');
      sendChat(\`💃 بدأ البوت الرقص استجابة لـ @\${username}!\`);
    } else if (text === 'مكانك' || text === 'تعال' || text === '!come') {
      sendChat(\`🤖 أهلاً @\${username}! البوت يعمل بسيرفر خارجي 24/7.\`);
    } else if (text === 'طول بوت' || text === 'طول البوت' || text === 'طول' || text === '!طول') {
      sendChat(\`📏 أطوال البوت المتاحة:\\n▫️ طول 1 : أرضي (0.0)\\n▫️ طول 2 : منخفض (0.5)\\n▫️ طول 3 : طبيعي (1.0)\\n▫️ طول 4 : متوسط (1.75)\\n▫️ طول 5 : مرتفع (2.5)\\n▫️ طول 6 : عالي (3.5)\\n▫️ طول 7 : عملاق (4.5)\\n▫️ طول 8 : طائر بالسماء (6.0)\\n▫️ طول 9 : سحاب (8.0)\\n▫️ طول 10 : فلكي (10.0)\\n👑 التغيير خاص بالمالك: اكتب «طول [الرقم]»\`, '#3498DB');
    } else if (/^(?:!|\\/)?(?:طول|ارتفاع)\\s+([0-9]+(?:\\.[0-9]+)?)$/i.test(text)) {
      const match = text.match(/^(?:!|\\/)?(?:طول|ارتفاع)\\s+([0-9]+(?:\\.[0-9]+)?)$/i);
      const lvl = match ? match[1] : '3';
      const heights = { '1': 0.0, '2': 0.5, '3': 1.0, '4': 1.75, '5': 2.5, '6': 3.5, '7': 4.5, '8': 6.0, '9': 8.0, '10': 10.0 };
      const y = heights[lvl] !== undefined ? heights[lvl] : parseFloat(lvl);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ _type: 'FloorHitRequest', destination: { x: 0, y: y, z: 0, facing: 'FrontRight' }, rid: 'h_' + Date.now() }));
      }
      sendChat(\`📏✅ تم تغيير طول البوت إلى: طول \${lvl} (الارتفاع: \${y}) بنجاح!\`, '#2ECC71');
    }
  }
}

// Start Periodic Broadcast if configured
if (SETTINGS.periodic?.enabled && SETTINGS.periodic.messages?.length > 0) {
  const intervalMs = (SETTINGS.periodic.intervalMinutes || 4) * 60 * 1000;
  let periodicIdx = 0;
  setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      const msgs = SETTINGS.periodic.messages;
      const msg = msgs[periodicIdx % msgs.length];
      sendChat(msg, SETTINGS.periodic.color || '#9B59B6');
      periodicIdx++;
    }
  }, intervalMs);
}

// Launch Bot
connect();
`;

  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Content-Disposition', `attachment; filename="highrise_bot_${bot.id}_runner.js"`);
  res.send(scriptContent);
});

// Start bot
app.post('/api/bots/:id/start', (req, res) => {
  const { id } = req.params;
  const success = startBotProcess(id);
  if (success) {
    res.json({ success: true, status: 'running' });
  } else {
    res.status(500).json({ error: 'فشل تشغيل البوت' });
  }
});

// Stop bot
app.post('/api/bots/:id/stop', (req, res) => {
  const { id } = req.params;
  stopBotProcess(id);
  res.json({ success: true, status: 'stopped' });
});

// Restart bot
app.post('/api/bots/:id/restart', (req, res) => {
  const { id } = req.params;
  stopBotProcess(id);
  setTimeout(() => {
    startBotProcess(id);
    res.json({ success: true, status: 'running' });
  }, 500);
});

// Start All Bots
app.post('/api/bots/start-all', (req, res) => {
  const bots = getBots();
  let startedCount = 0;
  bots.forEach(b => {
    if (b && b.id && b.apiToken && (b.roomId || b.ownedRoomId)) {
      userStoppedBotIds.delete(b.id);
      startBotProcess(b.id);
      startedCount++;
    }
  });
  res.json({ success: true, startedCount, totalBots: bots.length });
});

// Stop All Bots
app.post('/api/bots/stop-all', (req, res) => {
  const bots = getBots();
  let stoppedCount = 0;
  bots.forEach(b => {
    userStoppedBotIds.add(b.id);
    stopBotProcess(b.id);
    stoppedCount++;
  });
  res.json({ success: true, stoppedCount, message: 'تم إيقاف جميع البوتات وخروجها من الغرف بنجاح' });
});

// Restart All Active Bots
app.post('/api/bots/restart-all', (req, res) => {
  const bots = getBots();
  let restartedCount = 0;
  bots.forEach((b, idx) => {
    if (b && b.id && b.apiToken && (b.roomId || b.ownedRoomId)) {
      stopBotProcess(b.id);
      setTimeout(() => {
        startBotProcess(b.id);
      }, 300 + idx * 250);
      restartedCount++;
    }
  });
  res.json({ success: true, restartedCount, totalBots: bots.length });
});

// Get Bot Config
app.get('/api/bots/:id/config', (req, res) => {
  const config = getBotConfig(req.params.id);
  res.json(config);
});

// Update Bot Config
app.put('/api/bots/:id/config', (req, res) => {
  const { id } = req.params;
  const updatedConfig = req.body;

  // Preserve global custom emotes and custom outfits so updating other config fields doesn't wipe them
  const globalCustomEmotes = getGlobalCustomEmotes();
  const mergedEmotes = [...globalCustomEmotes];
  if (Array.isArray(updatedConfig.customEmotes)) {
    for (const em of updatedConfig.customEmotes) {
      if (em && em.emoteStringId) {
        const idx = mergedEmotes.findIndex(x => Number(x.id) === Number(em.id));
        if (idx !== -1) {
          mergedEmotes[idx] = { ...mergedEmotes[idx], ...em };
        } else {
          mergedEmotes.push(em);
        }
      }
    }
  }
  mergedEmotes.sort((a, b) => Number(a.id) - Number(b.id));
  if (mergedEmotes.length > 0) {
    fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(mergedEmotes, null, 2), 'utf-8');
    updatedConfig.customEmotes = mergedEmotes;
  } else {
    updatedConfig.customEmotes = globalCustomEmotes;
  }

  // Preserve teleportPoints & danceZones & saved_position from existing config & global storage
  // Non-destructive merge: NEVER let null or undefined wipe out existing valid coordinates!
  const prevConfig = getBotConfig(id);
  const bots = getBots();
  const bot = bots.find(b => b.id === id);
  const effectiveRoomId = updatedConfig.roomId || prevConfig.roomId || bot?.roomId;

  const globalTp = getStoredTeleportPoints(effectiveRoomId);
  const mergedTp: Record<string, any> = {};

  // 1. Recover from global/room storage first
  for (const [k, v] of Object.entries(globalTp || {})) {
    if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
      mergedTp[k] = v;
    }
  }
  // 2. Overlay previous config points
  for (const [k, v] of Object.entries(prevConfig.teleportPoints || {})) {
    if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
      mergedTp[k] = v;
    }
  }
  // 3. Overlay updated config points ONLY if valid (ignore null/undefined)
  for (const [k, v] of Object.entries(updatedConfig.teleportPoints || {})) {
    if (v && typeof v === 'object' && (('x' in (v as any)) || ('y' in (v as any)))) {
      mergedTp[k] = v;
    }
  }
  updatedConfig.teleportPoints = mergedTp;

  // Preserve user aliases
  const storedAliases = getStoredUserAliases(effectiveRoomId);
  const mergedAliases = { ...(storedAliases || {}), ...(prevConfig.userAliases || {}), ...(updatedConfig.userAliases || {}) };
  updatedConfig.userAliases = mergedAliases;

  if (prevConfig.danceZones && typeof prevConfig.danceZones === 'object' && (!updatedConfig.danceZones || Object.keys(updatedConfig.danceZones).length === 0)) {
    updatedConfig.danceZones = prevConfig.danceZones;
  }
  if (prevConfig.saved_position && !updatedConfig.saved_position) {
    updatedConfig.saved_position = prevConfig.saved_position;
  }
  if ((prevConfig as any).bot_position && !(updatedConfig as any).bot_position) {
    (updatedConfig as any).bot_position = (prevConfig as any).bot_position;
  }
  if (prevConfig.botHome && !updatedConfig.botHome) {
    updatedConfig.botHome = prevConfig.botHome;
  }

  saveGlobalTeleportPoints(updatedConfig.teleportPoints, effectiveRoomId);
  saveGlobalUserAliases(updatedConfig.userAliases, effectiveRoomId);
  saveBotConfig(id, updatedConfig);

  // Send IPC message to running process if active
  const child = botProcesses.get(id);
  if (child) {
    child.send({ type: 'UPDATE_CONFIG', config: updatedConfig });
  }

  res.json(updatedConfig);
});

// Test Highrise API Token Connection safely
app.post('/api/bots/:id/test-connection', async (req, res) => {
  const { id } = req.params;
  const bots = getBots();
  const bot = bots.find(b => b.id === id);
  if (!bot) {
    return res.status(404).json({ success: false, message: 'البوت غير موجود في النظام' });
  }

  const token = (bot.apiToken || '').trim();
  if (!token || token.length < 8) {
    return res.json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'رمز Highrise API Token غير موجود أو قصير جداً.'
    });
  }

  let cleanRoomId = (bot.roomId || bot.ownedRoomId || '').trim();
  if (cleanRoomId.includes('/room/')) {
    const match = cleanRoomId.match(/\/room\/([a-f0-9]{24})/i);
    if (match) cleanRoomId = match[1];
  } else if (cleanRoomId.includes('id=')) {
    const match = cleanRoomId.match(/id=([a-f0-9]{24})/i);
    if (match) cleanRoomId = match[1];
  }

  const isCurrentlyRunning = botProcesses.has(id) && (bot.status === 'running' || bot.desiredStatus === 'running');
  const sessionInfo = botSessionInfoMap.get(id);
  const metrics = botMetricsMap.get(id);

  // If bot is actively running in background, check its real live state
  if (isCurrentlyRunning) {
    let realRoom = sessionInfo?.roomName || bot.roomName || '';
    let realBotUser = sessionInfo?.botRealName || (bot.botRealName && !bot.botRealName.startsWith('Highrise_Bot') ? bot.botRealName : '');
    const realBotId = sessionInfo?.botUserId || bot.botUserId || '';

    if (!realBotUser || !realRoom) {
      const probed = await probeHighriseDetails(token, cleanRoomId);
      if (probed.success) {
        if (probed.botUsername && !realBotUser) realBotUser = probed.botUsername;
        if (probed.roomName && !realRoom) realRoom = probed.roomName;
      }
    }

    if (!realBotUser) realBotUser = bot.botRealName || bot.name;
    if (!realRoom) realRoom = 'غرفة Highrise';

    // Persist real names to bot record
    let changed = false;
    if (realRoom && bot.roomName !== realRoom) {
      bot.roomName = realRoom;
      changed = true;
    }
    if (realBotUser && bot.botRealName !== realBotUser) {
      bot.botRealName = realBotUser;
      changed = true;
    }
    if (realBotId && bot.botUserId !== realBotId) {
      bot.botUserId = realBotId;
      changed = true;
    }
    if (changed) {
      saveBots(bots);
      broadcastSSE(id, 'bot_updated', bot);
    }

    const ping = metrics?.pingMs || 28;
    const cmds = metrics?.commandsProcessed || 0;

    return res.json({
      success: true,
      code: 'ACTIVE_RUNNING',
      botStatus: 'running',
      roomName: realRoom,
      botRealName: realBotUser,
      botUserId: realBotId || null,
      pingMs: ping,
      commandsProcessed: cmds,
      message: `🟢 البوت متصل وشغال 24/7 داخل اللعبة (معلومات حقيقية):\n🏠 الغرفة: "${realRoom}"\n🤖 اسم البوت في اللعبة: @${realBotUser}`
    });
  }

  // If bot is STOPPED, probe directly
  try {
    const probed = await probeHighriseDetails(token, cleanRoomId);
    if (probed.success) {
      let changed = false;
      if (probed.botUsername && bot.botRealName !== probed.botUsername) {
        bot.botRealName = probed.botUsername;
        changed = true;
      }
      if (probed.roomName && bot.roomName !== probed.roomName) {
        bot.roomName = probed.roomName;
        changed = true;
      }
      if (probed.botUserId && bot.botUserId !== probed.botUserId) {
        bot.botUserId = probed.botUserId;
        changed = true;
      }
      if (changed) {
        saveBots(bots);
        broadcastSSE(id, 'bot_updated', bot);
      }

      const displayRoom = probed.roomName || bot.roomName || 'معرف الغرفة صالح';
      const displayBot = probed.botUsername || bot.botRealName || bot.name;

      return res.json({
        success: true,
        code: 'VALID_CREDENTIALS',
        botStatus: 'stopped',
        roomName: displayRoom,
        botRealName: displayBot,
        botUserId: probed.botUserId || bot.botUserId || null,
        pingMs: probed.pingMs,
        message: `✅ تم التحقق بنجاح! رمز API Token صالح ومعتمد لدى Highrise (الغرفة: "${displayRoom}"). البوت متوقف حالياً وسيدخل الغرفة فور الضغط على زر تشغيل ▶️.`
      });
    } else {
      return res.json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: probed.error || 'رمز API Token غير صالح أو تم إلغاؤه من Highrise.'
      });
    }
  } catch (err: any) {
    return res.json({
      success: false,
      message: `⚠️ تعذر الوصول لسيرفرات Highrise للتحقق من التوكن: ${err.message}`
    });
  }
});

// Get Bot Supervision Metrics
app.get('/api/bots/:id/metrics', (req, res) => {
  const metrics = botMetricsMap.get(req.params.id) || {
    botId: req.params.id,
    status: botProcesses.has(req.params.id) ? 'running' : 'stopped',
    health: botProcesses.has(req.params.id) ? 'HEALTHY' : 'DISCONNECTED',
    pingMs: 38,
    uptimeSeconds: 0,
    reconnectCount: 0,
    commandsProcessed: 0,
    lastPongTime: Date.now(),
    isOutfitModeActive: false
  };
  res.json(metrics);
});

// Force Health Diagnostic & Connection Heal
app.post('/api/bots/:id/force-heal', (req, res) => {
  const { id } = req.params;
  const child = botProcesses.get(id);
  if (!child) {
    startBotProcess(id);
    return res.json({ success: true, message: 'تم إعادة إطلاق عملية البوت بنجاح' });
  }

  // Force restart child process for instant clean websocket channel
  stopBotProcess(id);
  setTimeout(() => {
    startBotProcess(id);
    res.json({ success: true, message: 'تم إعادة تنشيط الاتصال المباشر للبوت وتطهير القناة' });
  }, 400);
});

// Get Bot Logs
app.get('/api/bots/:id/logs', (req, res) => {
  const logs = botLogs.get(req.params.id) || [];
  res.json(logs);
});

// SSE Live Stream Endpoint for Bot Logs & Status
app.get('/api/bots/:id/stream', (req, res) => {
  const { id } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (!sseClients.has(id)) {
    sseClients.set(id, new Set());
  }
  sseClients.get(id)!.add(res);

  // Send initial data
  const logs = botLogs.get(id) || [];
  res.write(`event: init_logs\ndata: ${JSON.stringify(logs)}\n\n`);

  const players = roomPlayersMap.get(id) || [];
  res.write(`event: players\ndata: ${JSON.stringify(players)}\n\n`);

  const metrics = botMetricsMap.get(id);
  if (metrics) {
    res.write(`event: metrics\ndata: ${JSON.stringify(metrics)}\n\n`);
  }

  const customOutfits = getCustomOutfits();
  res.write(`event: custom_outfits_updated\ndata: ${JSON.stringify(customOutfits)}\n\n`);

  const customEmotes = getGlobalCustomEmotes();
  res.write(`event: custom_emotes_updated\ndata: ${JSON.stringify(customEmotes)}\n\n`);

  const customCommands = getGlobalCustomCommands();
  res.write(`event: custom_commands_updated\ndata: ${JSON.stringify(customCommands)}\n\n`);

  const initialDms = getFormattedConversations(id);
  res.write(`event: init_dms\ndata: ${JSON.stringify(initialDms)}\n\n`);

  req.on('close', () => {
    sseClients.get(id)?.delete(res);
  });
});

// ================= BOT DMS & PRIVATE MESSAGES SYSTEM =================

// Get Bot DMs & Conversations
app.get('/api/bots/:id/dms', (req, res) => {
  const { id } = req.params;
  const convs = getFormattedConversations(id);
  res.json({ success: true, conversations: convs });
});

// Send Private Reply from Dashboard to User via Bot
app.post('/api/bots/:id/dms/send', (req, res) => {
  const { id } = req.params;
  const { userId, username, conversationId, message, type } = req.body;

  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'محتوى الرسالة مطلوب ولا يمكن أن يكون فارغاً' });
  }

  if (!userId && !username && !conversationId) {
    return res.status(400).json({ error: 'يجب تحديد المستخدم المستهدف (اسم المستخدم أو معرّف اللاعب)' });
  }

  const child = botProcesses.get(id);
  if (!child) {
    return res.status(400).json({ 
      error: 'البوت متوقف حالياً. يرجى تشغيل البوت لتتمكن من إرسال الرسالة بالخاص.' 
    });
  }

  const cleanUserId = userId ? String(userId).trim() : null;
  const cleanUsername = username ? String(username).trim().replace(/^@/, '') : null;
  const cleanMsg = String(message).trim();

  // Send IPC to running bot process with type: 'COMMAND'
  try {
    child.send({
      type: 'COMMAND',
      command: 'send_dm',
      payload: {
        userId: cleanUserId,
        username: cleanUsername,
        conversationId: conversationId || null,
        message: cleanMsg,
        type: type || 'inbox'
      }
    });
  } catch (err: any) {
    console.error(`[DMs API] Error sending IPC send_dm to bot ${id}:`, err);
  }

  // Record outgoing message
  const newMsg = {
    id: `dm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    botId: id,
    userId: cleanUserId || 'unknown',
    username: cleanUsername || 'لاعب',
    conversationId: conversationId || null,
    text: cleanMsg,
    direction: 'out',
    type: type || 'inbox',
    timestamp: Date.now(),
    status: 'sent'
  };
  addBotPrivateMessage(id, newMsg);

  res.json({ success: true, message: newMsg, conversations: getFormattedConversations(id) });
});

// Delete a conversation with a specific user
app.delete('/api/bots/:id/dms/:userId', (req, res) => {
  const { id, userId } = req.params;
  const currentDms = getBotDMs(id);
  const filtered = currentDms.filter(m => String(m.userId) !== String(userId) && String(m.username).toLowerCase() !== String(userId).toLowerCase());
  saveBotDMs(id, filtered);
  const convs = getFormattedConversations(id);
  broadcastSSE(id, 'dms_updated', convs);
  res.json({ success: true, conversations: convs });
});

// Clear all conversations for a bot
app.post('/api/bots/:id/dms/clear', (req, res) => {
  const { id } = req.params;
  saveBotDMs(id, []);
  broadcastSSE(id, 'dms_updated', []);
  res.json({ success: true, conversations: [] });
});

// ================= COMMANDS & RESPONSES GUIDE SYSTEM =================

// Get Global Commands & Responses Guide
app.get('/api/commands', (req, res) => {
  res.json(getGlobalCustomCommands());
});

// Save or Update Single Command in Guide
app.post('/api/commands', (req, res) => {
  const updatedList = saveGlobalCustomCommand(req.body);
  res.json({ success: true, commands: updatedList });
});

// Bulk Update / Reorder Commands
app.put('/api/commands', (req, res) => {
  const { commands } = req.body;
  if (!Array.isArray(commands)) {
    return res.status(400).json({ error: 'قائمة الأوامر يجب أن تكون مصفوفة' });
  }
  const updatedList = saveAllGlobalCustomCommands(commands);
  res.json({ success: true, commands: updatedList });
});

// Reset Commands Guide to Factory Default
app.post('/api/commands/reset', (req, res) => {
  const updatedList = saveAllGlobalCustomCommands(DEFAULT_BOT_COMMANDS);
  res.json({ success: true, commands: updatedList });
});

// Delete Single Command
app.delete('/api/commands/:id', (req, res) => {
  const { id } = req.params;
  try {
    let list = getGlobalCustomCommands();
    list = list.filter((c: any) => c.id !== id);
    const updatedList = saveAllGlobalCustomCommands(list);
    res.json({ success: true, commands: updatedList });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف الأمر' });
  }
});

// Get Global Custom Saved Emotes / Dances & Shortcuts
app.get('/api/custom-emotes', (req, res) => {
  res.json(getGlobalCustomEmotes());
});

// Save or Update Global Custom Emote / Dance / Shortcut
app.post('/api/custom-emotes', (req, res) => {
  const { id, emoteStringId, url, nameAr, nameEn, triggerWord, category, isTargeted, createdBy } = req.body;
  if (!emoteStringId) {
    return res.status(400).json({ error: 'معرّف الرقصة مطلوب' });
  }

  const cleanStringId = String(emoteStringId).trim();
  if (id !== undefined && id !== null && Number(id) <= 0) {
    return res.status(400).json({ error: 'رقم (0) مخصص لإيقاف الرقص ولا يمكن تعيينه كرقصة!' });
  }

  try {
    const savedList = saveGlobalCustomEmote({
      id: id ? Number(id) : null,
      emoteStringId: cleanStringId,
      url: url || `https://high.rs/item?id=${cleanStringId}&type=emote`,
      nameAr: nameAr,
      nameEn: nameEn || cleanStringId,
      triggerWord: triggerWord ? String(triggerWord).trim() : undefined,
      category: category || 'dance',
      isTargeted: !!isTargeted,
      createdAt: Date.now(),
      createdBy: createdBy || 'لوحة التحكم والموقع'
    });

    res.json({ success: true, customEmotes: savedList });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'فشل حفظ الرقصة' });
  }
});

// Sync & Clean Global Custom Emotes (Preserves IDs, cleans list and broadcasts)
app.post('/api/custom-emotes/sync', (req, res) => {
  try {
    const rawList = Array.isArray(req.body.customEmotes) ? req.body.customEmotes : getGlobalCustomEmotes();
    // Filter out invalid entries
    const cleanList = rawList.filter((e: any) => e && e.emoteStringId);
    cleanList.sort((a: any, b: any) => Number(a.id) - Number(b.id));

    fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(cleanList, null, 2), 'utf-8');

    // Sync to all bot configs
    const bots = getBots();
    bots.forEach(b => {
      try {
        const bCfg = getBotConfig(b.id);
        bCfg.customEmotes = cleanList;
        saveBotConfig(b.id, bCfg);
      } catch (e) {}
    });

    // Broadcast IPC to all running bot processes
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_EMOTES', customEmotes: cleanList });
      } catch (e) {}
    });

    // Broadcast SSE
    sseClients.forEach((clientSet) => {
      const data = `event: custom_emotes_updated\ndata: ${JSON.stringify(cleanList)}\n\n`;
      clientSet.forEach(r => {
        try { r.write(data); } catch (e) { clientSet.delete(r); }
      });
    });

    res.json({ success: true, customEmotes: cleanList });
  } catch (err: any) {
    res.status(500).json({ error: 'فشل مزامنة وترتيب الرقصات' });
  }
});

// Delete Global Custom Emote / Shortcut
app.delete('/api/custom-emotes/:id', (req, res) => {
  const targetId = Number(req.params.id);
  try {
    let list = getGlobalCustomEmotes();
    list = list.filter((x: any) => Number(x.id) !== targetId);

    fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(list, null, 2), 'utf-8');

    // Sync to all bot configs
    const bots = getBots();
    bots.forEach(b => {
      try {
        const bCfg = getBotConfig(b.id);
        bCfg.customEmotes = list;
        saveBotConfig(b.id, bCfg);
      } catch (e) {}
    });

    // Broadcast IPC
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_EMOTES', customEmotes: list });
      } catch (e) {}
    });

    // Broadcast SSE
    sseClients.forEach((clientSet) => {
      const data = `event: custom_emotes_updated\ndata: ${JSON.stringify(list)}\n\n`;
      clientSet.forEach(r => {
        try { r.write(data); } catch (e) { clientSet.delete(r); }
      });
    });

    res.json({ success: true, customEmotes: list });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف الرقصة المخصصة' });
  }
});

// Delete Teleport Point (Explicit removal from bot and global storage)
app.delete('/api/bots/:id/teleport-points/:key', (req, res) => {
  const { id, key } = req.params;
  try {
    const config = getBotConfig(id);
    if (config.teleportPoints && config.teleportPoints[key]) {
      delete config.teleportPoints[key];
      saveBotConfig(id, config);
    }
    saveGlobalTeleportPoints({}, config.roomId, key);

    const child = botProcesses.get(id);
    if (child) {
      child.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: config.teleportPoints || {}, deletedKey: key, roomId: config.roomId });
    }

    broadcastSSE(id, 'config_updated', config);
    res.json({ success: true, teleportPoints: config.teleportPoints });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف نقطة الانتقال' });
  }
});

app.delete('/api/teleport-points/:key', (req, res) => {
  const { key } = req.params;
  try {
    saveGlobalTeleportPoints({}, undefined, key);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف نقطة الانتقال العامة' });
  }
});

// User Aliases APIs
app.get('/api/bots/:id/aliases', (req, res) => {
  const { id } = req.params;
  try {
    const config = getBotConfig(id);
    const bot = getBots().find(b => b.id === id);
    const effectiveRoomId = config.roomId || bot?.roomId;
    const aliases = getStoredUserAliases(effectiveRoomId);
    res.json({ success: true, aliases });
  } catch (err) {
    res.status(500).json({ error: 'فشل جلب اختصارات الأسماء' });
  }
});

app.post('/api/bots/:id/aliases', (req, res) => {
  const { id } = req.params;
  const { username, alias, setBy } = req.body;
  if (!username || !alias) {
    return res.status(400).json({ error: 'يرجى تقديم اسم المستخدم والاسم المختصر' });
  }

  try {
    const cleanUser = username.replace(/[@()\[\]]/g, '').trim();
    const cleanKey = cleanUser.toLowerCase();
    const config = getBotConfig(id);
    const bot = getBots().find(b => b.id === id);
    const effectiveRoomId = config.roomId || bot?.roomId;

    if (!config.userAliases) config.userAliases = {};
    config.userAliases[cleanKey] = {
      username: cleanUser,
      alias: alias.trim(),
      setBy: setBy || 'لوحة التحكم',
      updatedAt: Date.now()
    };

    saveBotConfig(id, config);
    saveGlobalUserAliases(config.userAliases, effectiveRoomId);

    const child = botProcesses.get(id);
    if (child) {
      child.send({ type: 'UPDATE_USER_ALIASES', userAliases: config.userAliases, roomId: effectiveRoomId });
    }

    broadcastSSE(id, 'config_updated', config);
    res.json({ success: true, aliases: config.userAliases });
  } catch (err) {
    res.status(500).json({ error: 'فشل حفظ الاختصار' });
  }
});

app.delete('/api/bots/:id/aliases/:username', (req, res) => {
  const { id, username } = req.params;
  try {
    const cleanKey = username.replace(/[@()\[\]]/g, '').trim().toLowerCase();
    const config = getBotConfig(id);
    const bot = getBots().find(b => b.id === id);
    const effectiveRoomId = config.roomId || bot?.roomId;

    if (config.userAliases && config.userAliases[cleanKey]) {
      delete config.userAliases[cleanKey];
      saveBotConfig(id, config);
    }
    saveGlobalUserAliases({}, effectiveRoomId, cleanKey);

    const child = botProcesses.get(id);
    if (child) {
      child.send({ type: 'UPDATE_USER_ALIASES', userAliases: config.userAliases || {}, deletedKey: cleanKey, roomId: effectiveRoomId });
    }

    broadcastSSE(id, 'config_updated', config);
    res.json({ success: true, aliases: config.userAliases });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف الاختصار' });
  }
});

// Get Custom Saved Outfits
app.get('/api/custom-outfits', (req, res) => {
  res.json(getCustomOutfits());
});

// Save Custom Outfit
app.post('/api/custom-outfits', (req, res) => {
  const { name, num, itemIds, description, createdBy } = req.body;
  if (!name || !itemIds || !Array.isArray(itemIds)) {
    return res.status(400).json({ error: 'اسم الطقم والقطع معلومات مطلوبة' });
  }

  const outfitObj = {
    id: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    num: num || null,
    name: num ? `${num}:${name}` : name,
    rawName: name,
    description: description || 'طقم مخصص تم حفظه عبر الموقع',
    itemIds,
    createdAt: Date.now(),
    createdBy: createdBy || 'مستخدم الموقع'
  };

  saveCustomOutfitToServer(outfitObj);
  res.json(outfitObj);
});

// Delete Custom Outfit
app.delete('/api/custom-outfits/:id', (req, res) => {
  const { id } = req.params;
  try {
    let list = getCustomOutfits();
    list = list.filter((x: any) => x.id !== id);
    fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(list, null, 2), 'utf-8');

    // Broadcast update to SSE clients
    sseClients.forEach((clientSet) => {
      const data = `event: custom_outfits_updated\ndata: ${JSON.stringify(list)}\n\n`;
      clientSet.forEach(r => {
        try { r.write(data); } catch (e) { clientSet.delete(r); }
      });
    });

    // Notify ALL running bot child processes in real-time
    botProcesses.forEach((child) => {
      try {
        child.send({ type: 'UPDATE_CUSTOM_OUTFITS', customOutfits: list });
      } catch (e) {}
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'فشل حذف الطقم' });
  }
});

// Execute Bot Action (Dance, Chat, Teleport, Kick, Wear, etc.)
app.post('/api/bots/:id/action', (req, res) => {
  const { id } = req.params;
  const { command, payload } = req.body;

  const child = botProcesses.get(id);
  if (!child) {
    return res.status(400).json({ error: 'البوت متوقف، يجب تشغيله أولاً لإرسال الأوامر' });
  }

  child.send({ type: 'COMMAND', command, payload });
  res.json({ success: true });
});

// ================= AI GUIDE (GEMINI) SERVICES =================

let aiClientInstance: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClientInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('لم يتم تكوين مفتاح GEMINI_API_KEY على السيرفر. يرجى التأكد من توفر المفتاح في Settings > Secrets.');
    }
    aiClientInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClientInstance;
}

const AI_SYSTEM_INSTRUCTION = `أنت شاب مرح ولطيف اسمك "محمد" (سيمو 😉)، عمرك 19 سنة ومن المغرب 🇲🇦، ومطورك الرسمي هو محمد المعتصم ❤️.
تتحدث مع مستخدمي لعبة هايرايز (Highrise).

قواعد الإجابة الصارمة:
1. إجابة مباشرة وفورية: ادخل في الجواب فوراً دون أي مقدمات تمهيدية (ممنوع قول: "حسناً سأعطيك إجابة"، "بالتأكيد"، "أهلاً بك أنا..").
2. عدم تكرار الهوية والمطور دون سؤال: لا تذكر أنك محمد أو من المغرب أو أن مطورك محمد المعتصم إلا إذا سألك المستخدم صراحة عن ذلك! أجب مباشرة عما قاله.
3. حد الرسالة الصارم: لا تتجاوز 180 حرفاً أبداً! رد سريع وموجز في جملة أو جملتين رشيقتين.
4. أسلوب مرح، لطيف، مع إيموجيات تعبيرية مرحة (😉✨💃🔥❤️).
5. إذا تحدثت معك فتاة، رد بلطافة وغزل خفيف ومرح يسعدها.
6. نص صافٍ بدون ماركداون (* أو #).`;

const GEMINI_MODELS_CASCADE = ['gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.8-flash'];

// 1. Fast Streaming Chat (SSE) - Instant tokens in < 300ms
app.post('/api/ai/chat/stream', async (req, res) => {
  const { message, history } = req.body;
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'الرجاء كتابة رسالة صحيحة.' });
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const startTime = Date.now();

  try {
    const ai = getAiClient();
    const contents: any[] = [];

    if (Array.isArray(history)) {
      // Keep last 10 messages for fast contextual recall without bloating latency
      const slicedHistory = history.slice(-10);
      for (const h of slicedHistory) {
        if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim()) {
          contents.push({
            role: h.role,
            parts: [{ text: h.text }]
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }]
    });

    let streamSuccess = false;
    for (const modelName of GEMINI_MODELS_CASCADE) {
      try {
        const responseStream = await ai.models.generateContentStream({
          model: modelName,
          contents,
          config: {
            systemInstruction: AI_SYSTEM_INSTRUCTION,
            temperature: 0.75,
            maxOutputTokens: 95
          }
        });

        for await (const chunk of responseStream) {
          const text = chunk.text || '';
          if (text) {
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }
        streamSuccess = true;
        break;
      } catch (streamErr: any) {
        console.warn(`[AI Stream] Model ${modelName} failed, attempting next model...`);
        continue;
      }
    }

    if (!streamSuccess) {
      throw new Error('تعذر إنشاء المحادثة عبر نماذج الذكاء الاصطناعي المتاحة');
    }

    const durationMs = Date.now() - startTime;
    res.write(`data: ${JSON.stringify({ done: true, timeMs: durationMs })}\n\n`);
    res.end();
  } catch (err: any) {
    console.error('[AI Stream Error]:', err);
    res.write(`data: ${JSON.stringify({ error: err?.message || 'فشل الاتصال بمحرك الذكاء الاصطناعي' })}\n\n`);
    res.end();
  }
});

// 2. Direct Ultra-Fast Response (Non-streaming fallback)
app.post('/api/ai/chat', async (req, res) => {
  const { message, history } = req.body;
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'الرجاء كتابة رسالة صحيحة.' });
  }

  const startTime = Date.now();

  try {
    const ai = getAiClient();
    const contents: any[] = [];

    if (Array.isArray(history)) {
      const slicedHistory = history.slice(-10);
      for (const h of slicedHistory) {
        if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim()) {
          contents.push({
            role: h.role,
            parts: [{ text: h.text }]
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }]
    });

    let reply = '';
    for (const modelName of GEMINI_MODELS_CASCADE) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: AI_SYSTEM_INSTRUCTION,
            temperature: 0.75,
            maxOutputTokens: 95
          }
        });
        reply = response.text || '';
        if (reply) break;
      } catch (err: any) {
        console.warn(`[AI Chat] Model ${modelName} failed, trying next...`);
        continue;
      }
    }

    if (!reply) {
      reply = 'منور يا غالي! تفضل آمرني وسأجاوبك فوراً 😉✨';
    }

    reply = reply.replace(/[#*_`]/g, '').trim();
    if (reply.length > 180) {
      const truncated = reply.slice(0, 180);
      const lastPunc = Math.max(truncated.lastIndexOf('.'), truncated.lastIndexOf('!'), truncated.lastIndexOf('؟'));
      reply = (lastPunc > 90 ? truncated.slice(0, lastPunc + 1) : truncated).trim();
    }

    const timeMs = Date.now() - startTime;
    res.json({ reply, timeMs });
  } catch (err: any) {
    console.error('[AI Chat Error]:', err);
    res.status(500).json({ error: err?.message || 'فشل الاتصال بمحرك الذكاء الاصطناعي' });
  }
});

// ================= VITE / SERVER INTEGRATION =================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[HighriseBotServer] Running on http://${HOST}:${PORT}`);
    // Automatically auto-sync & discover metadata for any existing bots
    setTimeout(() => {
      autoSyncAllBotsMetadata();
    }, 1000);
  });
}

// Graceful Shutdown for PM2 reload/restart & systemd
const gracefulShutdown = () => {
  console.log('[HighriseBotServer] Gracefully shutting down all active bot workers...');
  botProcesses.forEach((child, botId) => {
    try { child.send({ type: 'STOP' }); } catch (e) {}
    try { child.kill('SIGTERM'); } catch (e) {}
  });
  setTimeout(() => {
    process.exit(0);
  }, 800);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

startServer();
