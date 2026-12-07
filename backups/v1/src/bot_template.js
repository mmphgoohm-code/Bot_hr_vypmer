/**
 * Highrise Multi-Bot Engine Worker Process
 * Runs as an independent child process via IPC.
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import WebSocket from 'ws';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { DEFAULT_CUSTOM_EMOTES } from './constants/defaultEmotes.ts';
import { isPaidHighriseEmote } from './constants/emotes.ts';

const botId = process.argv[2];
if (!botId) {
  console.error('[BotWorker] Error: No bot ID provided as argument.');
  process.exit(1);
}

const DATA_DIR = path.join(process.cwd(), 'data');
const BOT_DATA_PATH = path.join(DATA_DIR, `bot_data_${botId}.json`);
const BOTS_PATH = path.join(DATA_DIR, 'bots.json');
const DELETED_BOTS_PATH = path.join(DATA_DIR, 'deleted_bot_ids.json');
const JAILED_USERS_PATH = path.join(DATA_DIR, `jailed_${botId}.json`);
const BOT_DMS_PATH = path.join(DATA_DIR, `bot_dms_${botId}.json`);

function isPermanentlyDeletedBot() {
  if (String(botId).toLowerCase().includes('molta9a_arab')) return true;
  try {
    if (fs.existsSync(DELETED_BOTS_PATH)) {
      const deletedList = JSON.parse(fs.readFileSync(DELETED_BOTS_PATH, 'utf-8'));
      if (Array.isArray(deletedList)) {
        const set = new Set(deletedList.map(s => String(s).toLowerCase().trim()));
        if (set.has(String(botId).toLowerCase().trim())) return true;
      }
    }
  } catch (e) {}
  return false;
}

if (isPermanentlyDeletedBot()) {
  console.log(`[BotWorker ${botId}] Bot is permanently deleted. Exiting process immediately.`);
  process.exit(0);
}

// Extreme Sky Jail Coordinates (Exceeds game boundaries, blocks scroll & lock above room mesh)
const SKY_JAIL_POSITION = {
  x: 0,
  y: 999999,
  z: 0,
  facing: 'FrontRight'
};

// Memory State
const botProcessStartTime = Date.now();
let botMeta = null;
let wsClient = null;
let keepAliveInterval = null;
let reconnectTimer = null;
let isIntentionallyStopped = false;
let currentEquippedItemIds = [];
let activeColorPalettes = { skin: 0, hair: 0, eyebrow: 0, eye: 0, mouth: 0 };
let botInventoryIds = null;
let lastSentOutfitRequest = null;
let botConfig = {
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
    spiritualOwnerUsername: 'XZRZo_oBANX', // المالك الروحي الأول (Level 5)
    spiritualOwners: ['XZRZo_oBANX', 'M.h_a.me.d_O_O'], // الملاك الروحيون الرسميون للبوت (Level 5)
    ownerUsername: 'OwnerUser',            // مالك الغرفة (Level 4)
    admins: [],                            // مشرفين الغرفة (Level 3)
    vips: []                               // أعضاء VIP (Level 2)
  },
  teleportPoints: {
    down: null, // { x, y, z, facing }
    up: null,   // { x, y, z, facing }
    up2: null,  // { x, y, z, facing }
    vip: null   // { x, y, z, facing }
  },
  botHome: null,
  saved_position: null,
  autoReturnToHome: false,
  zeroGravityEnabled: false,
  isSilenced: false,
  danceZones: {},
  currentEmote: 0,
  isEmoteLooping: false
};

let roomPlayers = new Map();
let temporaryBansMap = new Map(); // usernameLower -> expireTimestampMs
let periodicTimer = null;
let emoteLoopTimer = null;
let botDirectConversationsTimer = null;
let connectedAtTime = Date.now();
let currentSessionInfo = {
  roomName: '',
  botUserId: '',
  botRealUsername: '',
  roomOwnerId: '',
  roomOwnerUsername: '',
  roomModeratorIds: new Set(),
  roomModeratorUsernames: new Set()
};
let customScriptHandlers = {
  onChat: [],
  onJoin: [],
  onLeave: []
};

// ============================================================================
// 💬 PRIVATE MESSAGES ENGINE (نظام إدارة رسائل الخاص والمحادثات المباشرة)
// ============================================================================
const privateMessagesStore = [];
// Map storing userId -> conversationId, and vice-versa, and lowercase username -> conversationId
const userConversationMap = new Map();

function recordPrivateMessage({ userId, username, conversationId, text, direction, type, timestamp = Date.now() }) {
  if (!text || !String(text).trim()) return;
  const cleanText = String(text).trim();
  const cleanUsername = username ? String(username).trim().replace(/^@/, '') : 'لاعب';
  const cleanUserId = userId ? String(userId).trim() : 'unknown';

  if (cleanUserId && cleanUserId !== 'unknown' && conversationId) {
    userConversationMap.set(String(cleanUserId), String(conversationId));
    userConversationMap.set(String(conversationId), String(cleanUserId));
  }
  if (cleanUsername && cleanUsername !== 'لاعب' && cleanUsername !== 'البوت' && conversationId) {
    userConversationMap.set(cleanUsername.toLowerCase(), String(conversationId));
  }

  const msgObj = {
    id: 'dm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    botId: botId || null,
    userId: cleanUserId,
    username: cleanUsername,
    senderId: direction === 'out' ? (botMeta?.botUserId || botId) : cleanUserId,
    senderUsername: direction === 'out' ? (botMeta?.botRealName || 'البوت') : cleanUsername,
    conversationId: conversationId ? String(conversationId) : null,
    text: cleanText,
    direction: direction || 'in',
    type: type || 'inbox',
    timestamp: timestamp || Date.now(),
    status: 'delivered'
  };

  privateMessagesStore.push(msgObj);
  if (privateMessagesStore.length > 500) {
    privateMessagesStore.shift();
  }

  // Persist directly to disk data file
  try {
    let currentDms = [];
    if (fs.existsSync(BOT_DMS_PATH)) {
      try {
        const raw = fs.readFileSync(BOT_DMS_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) currentDms = parsed;
      } catch (e) {}
    }
    currentDms.push(msgObj);
    if (currentDms.length > 1000) currentDms.shift();
    fs.writeFileSync(BOT_DMS_PATH, JSON.stringify(currentDms, null, 2), 'utf-8');
  } catch (e) {}

  // Broadcast to parent server process via IPC
  try {
    if (process.send) {
      process.send({
        type: 'PRIVATE_MESSAGE_RECEIVED',
        botId: botId,
        message: msgObj
      });
    }
  } catch (err) {}
}

// ============================================================================
// 🛡️ CHAT COMMAND CRASH PROTECTION & ANTI-FLOOD SHIELD (نظام درع الحماية الشامل)
// ============================================================================

// 1. Text Sanitizer & Length/Unicode Guard
function sanitizeChatInput(rawMessage) {
  if (!rawMessage || typeof rawMessage !== 'string') return '';
  // Limit to 500 characters max to prevent buffer attacks & ReDoS while allowing rich gradient tags
  let clean = rawMessage.slice(0, 500);
  // Remove null bytes, control characters, and zero-width joiners/spaces that break JSON/parsers
  clean = clean.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B-\u200D\uFEFF]/g, '');
  return clean.trim();
}

// Convert Eastern Arabic / Persian numerals (٠١٢٣٤٥٦٧٨٩) to standard ASCII digits (0-9)
function normalizeArabicNumerals(str) {
  if (!str || typeof str !== 'string') return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  let res = str;
  for (let i = 0; i < 10; i++) {
    res = res.replaceAll(arabicDigits[i], String(i)).replaceAll(persianDigits[i], String(i));
  }
  return res;
}

// Complete Arabic text and diacritics normalizer for robust command recognition
function normalizeArabicCommand(str) {
  if (!str || typeof str !== 'string') return '';
  let res = normalizeArabicNumerals(str);
  // Strip Highrise color tags (<#HEX>, <color=...>, </color>) and rich text tags
  res = res.replace(/<#[a-fA-F0-9]{3,8}>/gi, '').replace(/<\/?(?:color|b|i|u|size)(?:=[^>]*)?>/gi, '');
  // Remove diacritics / tashkeel
  res = res.replace(/[\u064B-\u065F\u0670]/g, '');
  // Remove all tatweel / kashida (ـ)
  res = res.replace(/[\u0640]+/g, '');
  // Normalize Alif variations (أ, إ, آ, ٱ -> ا)
  res = res.replace(/[أإآٱ]/g, 'ا');
  // Normalize Teh Marbuta (ة -> ه)
  res = res.replace(/ة/g, 'ه');
  // Normalize Yaa / Alif Maqsura (ى -> ي)
  res = res.replace(/ى/g, 'ي');
  // Normalize decorative/Persian Kaf and Raa (ڪ, ک -> ك | ࢪ -> ر)
  res = res.replace(/[ڪک]/g, 'ك').replace(/[ࢪ]/g, 'ر');
  return res.trim();
}

// 2. High-Performance Non-Blocking Rate Limiter (يدعم استيعاب أكثر من 150+ أمر/دقيقة)
const userCommandTimestamps = new Map(); // usernameLower -> [timestamps]
const userCooldownWarningMap = new Map(); // usernameLower -> lastWarningTimestamp

// Periodic garbage collection for user timestamps to prevent memory leaks in crowded rooms
setInterval(() => {
  const now = Date.now();
  for (const [user, stamps] of userCommandTimestamps.entries()) {
    const valid = stamps.filter(t => now - t < 10000);
    if (valid.length === 0) {
      userCommandTimestamps.delete(user);
    } else {
      userCommandTimestamps.set(user, valid);
    }
  }
  for (const [user, lastWarn] of userCooldownWarningMap.entries()) {
    if (now - lastWarn > 30000) {
      userCooldownWarningMap.delete(user);
    }
  }
}, 15000);

function isUserCommandSpamming(username, roleLevel) {
  if (!username) return false;
  const cleanUser = username.replace('@', '').trim().toLowerCase();
  
  // Spiritual Owner (5), Room Owner (4), and Admins (3) have unlimited instant throughput
  if (roleLevel >= 3) return false;

  const now = Date.now();
  // Support high command bursts (up to 40 commands in 2.5 seconds window for regular & VIP users)
  const maxCommandsPerWindow = roleLevel >= 2 ? 50 : 35;
  const windowMs = 2500;

  let timestamps = userCommandTimestamps.get(cleanUser) || [];
  timestamps = timestamps.filter(t => now - t < windowMs);

  if (timestamps.length >= maxCommandsPerWindow) {
    const lastWarn = userCooldownWarningMap.get(cleanUser) || 0;
    if (now - lastWarn > 5000) {
      userCooldownWarningMap.set(cleanUser, now);
      sendChatMessage(`⏳ عفواً @${username}، تم استلام كمية ضخمة من الأوامر. يرجى التمهل قليلاً.`, '#E67E22');
      sendLog('warn', `🛡️ [درع الحماية]: تم تقنين سيل الأوامر السريعة للاعب @${username}.`);
    }
    return true;
  }

  timestamps.push(now);
  userCommandTimestamps.set(cleanUser, timestamps);
  return false;
}

function safeSendWebSocket(payload) {
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) return false;
  try {
    const packetStr = typeof payload === 'string' ? payload : JSON.stringify(payload);
    wsClient.send(packetStr);
    return true;
  } catch (err) {
    sendLog('warn', `⚠️ [WebSocket]: خطأ في إرسال حزمة: ${err?.message}`);
    return false;
  }
}

// 4. Command Execution Sandbox Runner (Safe Execution Boundary)
function safeExecuteCommand(commandName, sender, executorFn) {
  try {
    const result = executorFn();
    if (result && typeof result.then === 'function') {
      result.catch((asyncErr) => {
        sendLog('warn', `🛡️ [درع الأوامر]: تم احتواء خطأ غير متزامن في أمر "${commandName}" من @${sender}: ${asyncErr?.message || asyncErr}`);
      });
    }
  } catch (syncErr) {
    sendLog('warn', `🛡️ [درع الأوامر]: تم احتواء خطأ متزامن في أمر "${commandName}" من @${sender}: ${syncErr?.message || syncErr}`);
    try {
      sendChatMessage(`⚠️ تعذر استكمال الأمر (${commandName}) لوجود تعارض لحظي.`, '#E74C3C');
    } catch (e) {}
  }
}

// 👑 Helper to identify Spiritual Owners (Level 5) - XZRZo_oBANX and M.h_a.me.d_O_O (Admin Rouhy)
function isSpiritualOwner(username, userId = null) {
  if (!username && !userId) return false;
  const clean = String(username || '').replace(/[@()\[\]:]/g, '').trim().toLowerCase();
  const normalized = clean.replace(/[._]/g, '');
  if (
    clean === 'xzrzo_obanx' || 
    clean === 'xzrzoobanx' || 
    clean === 'm.h_a.me.d_o_o' || 
    normalized === 'xzrzoobanx' || 
    normalized === 'mhamedoo' ||
    clean === 'ادمن روحي' ||
    clean === 'الادمن الروحي' ||
    clean === 'ادمن_روحي' ||
    clean === 'المالك الروحي' ||
    clean === 'مالك روحي' ||
    clean.includes('ادمن روحي') ||
    clean.includes('الادمن الروحي') ||
    clean.includes('روحي') ||
    clean.includes('xzrzo')
  ) return true;
  if (userId && (String(userId).trim() === '63b7d984f9a6a9504638b59a' || String(userId).trim() === '6a7764a30dd713626b1e02b0')) return true;
  if (typeof userAliases !== 'undefined' && userAliases) {
    if (userAliases[clean] && userAliases[clean].username && isSpiritualOwner(userAliases[clean].username)) return true;
    for (const [k, v] of Object.entries(userAliases)) {
      if (v && v.alias && v.alias.trim().toLowerCase() === clean && (k === 'xzrzo_obanx' || isSpiritualOwner(k))) return true;
    }
  }
  const configOwner = String(botConfig?.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').replace(/[@()\[\]:]/g, '').trim().toLowerCase();
  if (clean === configOwner) return true;
  const spiritualList = botConfig?.roles?.spiritualOwners || ['XZRZo_oBANX', 'M.h_a.me.d_O_O'];
  if (Array.isArray(spiritualList) && spiritualList.some(s => {
    const sClean = String(s).replace(/[@()\[\]:]/g, '').trim().toLowerCase();
    return sClean === clean || sClean.replace(/[._]/g, '') === normalized;
  })) return true;
  return false;
}

// 🛡️ Spiritual Protection & Immunity Helper (حصانة المالك الروحي والمحميين)
function isUserProtectedBySpiritual(targetUsername, targetUserId = null) {
  if (!targetUsername && !targetUserId) return false;
  const cleanTarget = String(targetUsername || '').replace('@', '').trim().toLowerCase();

  // 1. Spiritual Owner identity (Level 5 / XZRZo_oBANX & M.h_a.me.d_O_O & Admin Rouhy)
  if (isSpiritualOwner(cleanTarget, targetUserId)) return true;

  try {
    const roleLevel = getPlayerRoleLevel(cleanTarget, targetUserId);
    if (roleLevel === 5) return true;
  } catch (e) {}

  // 2. Check persistent protected users list (granted protection by Spiritual Owner)
  const protectedList = botConfig?.protectedUsers || [];
  if (Array.isArray(protectedList)) {
    if (protectedList.some(u => String(u).replace('@', '').trim().toLowerCase() === cleanTarget)) {
      return true;
    }
    if (targetUserId && protectedList.some(u => String(u).trim() === String(targetUserId).trim())) {
      return true;
    }
  }

  // 3. Check live room player flags
  if (typeof roomPlayers !== 'undefined' && roomPlayers.has(cleanTarget)) {
    const p = roomPlayers.get(cleanTarget);
    if (p && (p.isProtected || p.protectedBySpiritual)) return true;
  }

  return false;
}

// 5. Moderation Immunity & Hierarchy Guard
function canModerateTarget(actorUsername, actorRole, targetUsername) {
  if (!targetUsername) return false;
  const cleanActor = (actorUsername || '').replace('@', '').trim().toLowerCase();
  const cleanTarget = targetUsername.replace('@', '').trim().toLowerCase();
  const targetRole = getPlayerRoleLevel(cleanTarget);

  // 1. Absolute Ironclad Immunity: Spiritual Owner, Room Owner, and Admin Rouhy can NEVER be jailed or moderated
  if (
    cleanTarget === 'xzrzo_obanx' || 
    cleanTarget === 'xzrzoobanx' || 
    cleanTarget === 'm.h_a.me.d_o_o' || 
    cleanTarget === 'ادمن روحي' || 
    cleanTarget === 'الادمن الروحي' || 
    cleanTarget === 'ادمن_روحي' || 
    cleanTarget === 'المالك الروحي' ||
    cleanTarget === 'مالك روحي' ||
    cleanTarget.includes('روحي') ||
    cleanTarget.includes('xzrzo') ||
    isSpiritualOwner(cleanTarget) ||
    targetRole >= 4
  ) {
    sendLog('warn', `🛡️ [درع الحصانة]: تم منع محاولة إدارة/طرد/سجن/كتم ضد المالك والأدمن الروحي (${cleanTarget}) من قِبل @${actorUsername}`);
    return false;
  }

  // 1.5. Never moderate users protected by Spiritual Owner
  if (isUserProtectedBySpiritual(cleanTarget)) {
    sendLog('warn', `🛡️ [درع الحصانة]: اللاعب (${cleanTarget}) محمي من قِبل المالك الروحي ولا يمكن إدارته.`);
    return false;
  }

  // 2. An actor cannot moderate someone with higher or equal role (unless Spiritual Owner)
  if (actorRole < 5 && actorRole <= targetRole) {
    sendLog('warn', `🛡️ [درع الحصانة]: الرتبة (${actorRole}) لا تكفي لتنفيذ إجراء ضد (${cleanTarget} - رتبة ${targetRole})`);
    return false;
  }

  return true;
}

// Position and Teleport Helpers
function formatPosNumber(val) {
  const n = Number(val);
  if (isNaN(n) || Math.abs(n) < 0.00001) return 0;
  return Math.round(n * 100) / 100;
}

function normalizeFacing(f) {
  if (!f) return 'FrontRight';
  const str = String(f).toLowerCase();
  if (str.includes('left') && str.includes('back')) return 'BackLeft';
  if (str.includes('right') && str.includes('back')) return 'BackRight';
  if (str.includes('left')) return 'FrontLeft';
  if (str.includes('right')) return 'FrontRight';
  if (str === 'back') return 'BackRight';
  return 'FrontRight';
}

function resolveRealUserId(targetUserId, targetUsername) {
  if (targetUserId && String(targetUserId).trim().length > 0 && !String(targetUserId).startsWith('usr_')) {
    return String(targetUserId).trim();
  }
  if (targetUsername) {
    const resolved = typeof resolveUserFromInput === 'function' ? resolveUserFromInput(targetUsername) : targetUsername;
    const clean = String(resolved).replace(/[@()\[\]]/g, '').trim().toLowerCase();
    const p = roomPlayers.get(clean) || Array.from(roomPlayers.values()).find(x => x.username && x.username.toLowerCase() === clean);
    if (p && p.id && String(p.id).trim().length > 0 && !String(p.id).startsWith('usr_')) {
      return String(p.id).trim();
    }
  }
  return null;
}

// Fallback API lookup for real Highrise MongoDB User ID
async function resolveUserIdFromWebAPI(username) {
  if (!username) return null;
  const resolved = typeof resolveUserFromInput === 'function' ? resolveUserFromInput(username) : username;
  const clean = String(resolved).replace(/[@()\[\]]/g, '').trim();
  try {
    const token = botMeta?.apiToken || '';
    const res = await fetch(`https://webapi.highrise.game/users?username=${encodeURIComponent(clean)}&limit=1`, {
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'User-Agent': 'Highrise-Bot-Client/1.0'
      }
    });
    if (res.ok) {
      const data = await res.json();
      const foundId = data?.users?.[0]?.user_id || data?.user?.id || data?.users?.[0]?.id;
      if (foundId) {
        const existing = roomPlayers.get(clean.toLowerCase());
        if (existing) existing.id = foundId;
        return foundId;
      }
    }
  } catch (e) {}
  return null;
}

function getUserCurrentPosition(username) {
  if (username) {
    const resolved = typeof resolveUserFromInput === 'function' ? resolveUserFromInput(username) : username;
    const clean = String(resolved).replace(/[@()\[\]]/g, '').trim().toLowerCase();
    const p = roomPlayers.get(clean) || Array.from(roomPlayers.values()).find(x => x.username && x.username.toLowerCase() === clean);
    if (p && p.position && typeof p.position.x !== 'undefined') {
      return {
        x: formatPosNumber(p.position.x),
        y: formatPosNumber(p.position.y),
        z: formatPosNumber(p.position.z),
        facing: normalizeFacing(p.position.facing)
      };
    }
  }
  // Fallback to bot's home position or default
  if (botConfig.botHome && typeof botConfig.botHome.x !== 'undefined') {
    return {
      x: formatPosNumber(botConfig.botHome.x),
      y: formatPosNumber(botConfig.botHome.y),
      z: formatPosNumber(botConfig.botHome.z),
      facing: normalizeFacing(botConfig.botHome.facing)
    };
  }
  return { x: 0, y: 0, z: 0, facing: 'FrontRight' };
}

function teleportUserToPosition(targetUserId, targetUsername, x, y, z, facing = 'FrontRight') {
  const realId = resolveRealUserId(targetUserId, targetUsername);
  const nx = formatPosNumber(x);
  const ny = formatPosNumber(y);
  const nz = formatPosNumber(z);
  const f = normalizeFacing(facing);

  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) {
    sendLog('warn', `⚠️ تعذر إرسال أمر النقل لـ @${targetUsername || 'لاعب'}: القناة غير متصلة.`);
    return false;
  }

  // If real Highrise ID is missing, request fresh room users list and avoid sending invalid packet
  if (!realId) {
    sendLog('warn', `⚠️ تعذر إيجاد معرف اللاعب الحقيقي لـ @${targetUsername}. جاري طلب تحديث قائمة اللاعبين...`);
    try {
      safeSendWebSocket({ _type: 'GetRoomUsersRequest', rid: 'fetch_users_for_tp_' + Date.now() }, true);
    } catch (e) {}
    return false;
  }

  try {
    const rid = 'tp_' + Date.now();
    // Highrise Official Protocol: TeleportRequest with destination: { x, y, z, facing }
    safeSendWebSocket({
      _type: 'TeleportRequest',
      user_id: String(realId),
      destination: {
        x: Number(nx),
        y: Number(ny),
        z: Number(nz),
        facing: String(f)
      },
      rid: rid
    }, true);

    if (targetUsername) {
      const clean = targetUsername.replace('@', '').trim().toLowerCase();
      const existing = roomPlayers.get(clean);
      if (existing) {
        existing.position = { x: nx, y: ny, z: nz, facing: f };
        updateRoomPlayers();
      }
    }
    return true;
  } catch (err) {
    sendLog('error', `خطأ في إرسال حزمة الانتقال: ${err.message}`);
    return false;
  }
}

// ============================================================================
// 🪙 GOLD TIPPING & GO GOLD ENGINE (محرك إهداء الذهب وتوزيع عملات القولد الحقيقية)
// ============================================================================
let botWalletCache = { gold: 0, bubbles: 0, lastUpdated: 0 };
const pendingTipRequests = new Map(); // rid -> { targetUserId, targetUsername, senderUsername, startedAt: number }
let isDistributingGold = false;

function tipGoldToUser(targetUserId, targetUsername, senderUsername) {
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) {
    sendLog('error', `⚠️ تعذر إرسال القولد: الاتصال بسيرفر Highrise غير نشط.`);
    sendChatMessage(`⚠️ تعذر إرسال القولد إلى @${targetUsername}: الاتصال باللعبة غير نشط حالياً.`, '#E74C3C');
    return false;
  }

  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (!realId) {
    sendLog('warn', `⚠️ تعذر الحصول على معرف اللاعب الحقيقي لـ @${targetUsername} لإرسال الذهب.`);
    sendChatMessage(`⚠️ تعذر إرسال الذهب إلى @${targetUsername}: لم يتم العثور على معرّف اللاعب الحقيقي!`, '#E74C3C');
    return false;
  }

  const cleanTarget = String(targetUsername || '').replace('@', '').trim();
  const rid = `tip_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

  pendingTipRequests.set(rid, {
    targetUserId: String(realId),
    targetUsername: cleanTarget,
    senderUsername: senderUsername || 'مالك الغرفة',
    startedAt: Date.now()
  });

  const tipPayload = {
    _type: 'TipUserRequest',
    user_id: String(realId),
    gold_bar: 'gold_bar_1',
    rid: rid
  };

  const sent = safeSendWebSocket(tipPayload, true);
  if (sent) {
    sendLog('info', `🪙 جاري إرسال 1 قولد ذهبي حقيقي (gold_bar_1) إلى @${cleanTarget} (ID: ${realId})...`);
  }
  return sent;
}

async function handleGoGoldCommand(sender, senderUserId, targetParam) {
  const roleLevel = getPlayerRoleLevel(sender, senderUserId);
  const isOwner = isUserOwnerOrSpiritual(sender, senderUserId) || roleLevel >= 4;

  if (!isOwner) {
    sendChatMessage(`⚠️ عفواً يا @${sender}، أمر توزيع الذهب (go gold) مخصص حصرياً لمالك الغرفة والمالك الروحي فقط! 👑`, '#E74C3C');
    sendLog('warn', `🛡️ حاول @${sender} استخدام أمر (go gold) دون امتلاك صلاحية مالك الغرفة.`);
    return;
  }

  if (isDistributingGold) {
    sendChatMessage(`⏳ هناك عملية توزيع قولد جارية حالياً في الغرفة، يرجى الانتظار حتى تكتمل!`, '#F39C12');
    return;
  }

  // Request fresh wallet balance from Highrise server
  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    safeSendWebSocket({ _type: 'GetWalletRequest', rid: 'wallet_refresh_' + Date.now() }, true);
  }

  // 1. If target username specified ("go gold @username" or "go gold username")
  if (targetParam && targetParam.trim()) {
    const cleanTarget = targetParam.trim().replace('@', '').toLowerCase();

    let targetPlayer = roomPlayers.get(cleanTarget);
    if (!targetPlayer) {
      for (const [, p] of roomPlayers.entries()) {
        if (p.username && p.username.toLowerCase() === cleanTarget) {
          targetPlayer = p;
          break;
        }
      }
    }

    if (!targetPlayer) {
      sendChatMessage(`⚠️ اللاعب @${targetParam} غير متواجد حالياً في الغرفة! يجب أن يكون متواجداً لإهدائه القولد.`, '#E74C3C');
      return;
    }

    if (currentSessionInfo.botUserId && String(targetPlayer.id) === String(currentSessionInfo.botUserId)) {
      sendChatMessage(`🤖 أنا البوت، لا يمكنني إهداء القولد لنفسي! 😅`, '#F39C12');
      return;
    }

    sendChatMessage(`🪙👑 أمر مالك الغرفة (@${sender}): جاري إهداء 1 قولد ذهبي حقيقي إلى @${targetPlayer.username}... 🎁✨`, '#F1C40F');
    tipGoldToUser(targetPlayer.id, targetPlayer.username, sender);
    return;
  }

  // 2. If no target specified ("go gold"): distribute 1 gold to each player present in the room!
  const eligiblePlayers = Array.from(roomPlayers.values()).filter(p => {
    if (!p || !p.id) return false;
    if (currentSessionInfo.botUserId && String(p.id) === String(currentSessionInfo.botUserId)) return false;
    if (currentSessionInfo.botRealUsername && p.username && p.username.toLowerCase() === currentSessionInfo.botRealUsername.toLowerCase()) return false;
    return true;
  });

  if (eligiblePlayers.length === 0) {
    sendChatMessage(`⚠️ لا يوجد لاعبون متواجدون في الغرفة حالياً لتوزيع الذهب عليهم!`, '#E74C3C');
    return;
  }

  isDistributingGold = true;
  sendChatMessage(`🪙👑 [أمر مالك الغرفة @${sender}]: جاري إهداء 1 قولد ذهبي حقيقي لكل متواجد في الغرفة (${eligiblePlayers.length} لاعبين)... 🎁✨`, '#F1C40F');
  sendLog('info', `🪙 [Go Gold] بدء توزيع 1 قولد لكل لاعب في الغرفة (${eligiblePlayers.length} مستلم) بطلب من @${sender}`);

  let index = 0;
  function processNextTip() {
    if (index >= eligiblePlayers.length) {
      isDistributingGold = false;
      sendChatMessage(`🎉✨ اكتملت عملية توزيع الذهب بنجاح! تم إرسال 1 قولد حقيقي لكل متواجد 🥳🪙`, '#2ECC71');
      sendLog('info', `🪙 [Go Gold] اكتمل توزيع الذهب على جميع المتواجدين.`);
      return;
    }

    const player = eligiblePlayers[index];
    index++;

    tipGoldToUser(player.id, player.username, sender);

    if (index < eligiblePlayers.length) {
      setTimeout(processNextTip, 1600);
    } else {
      setTimeout(() => {
        isDistributingGold = false;
        sendChatMessage(`🎉✨ اكتملت عملية توزيع الذهب بنجاح! تم إرسال 1 قولد حقيقي لكل متواجد 🥳🪙`, '#2ECC71');
        sendLog('info', `🪙 [Go Gold] اكتمل توزيع الذهب على جميع المتواجدين.`);
      }, 1800);
    }
  }

  setTimeout(processNextTip, 400);
}

// ============================================================================
// 🪙 PERIODIC 5-MINUTE GOLD DISTRIBUTION ENGINE (نظام التوزيع الدوري للذهب كل 5 دقائق)
// "go gold 0" to start, "no gold 0" to stop, stops automatically on insufficient funds
// Automatically distributes 1 gold to ALL attendees present in the room every 5 minutes!
// ============================================================================
let periodicGoldIntervalId = null;
let periodicGoldActive = false;
let periodicGoldStartedBy = 'مالك الغرفة';
let periodicGoldNextRunTime = 0;
let isPeriodicDistributing = false;

function saveBotConfigPersistently() {
  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}
  try {
    if (process.send) {
      process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig });
    }
  } catch (e) {}
}

function stopPeriodicGold(sender, senderUserId, isOutOfGold = false) {
  if (!periodicGoldActive && !periodicGoldIntervalId) {
    if (!isOutOfGold && sender) {
      sendChatMessage(`ℹ️ نظام التوزيع الدوري للذهب (go gold 0) متوقف بالفعل حالياً.`, '#F39C12');
    }
    return;
  }

  if (!isOutOfGold && sender) {
    const roleLevel = getPlayerRoleLevel(sender, senderUserId);
    const isOwner = isUserOwnerOrSpiritual(sender, senderUserId) || roleLevel >= 4;
    if (!isOwner) {
      sendChatMessage(`⚠️ عفواً يا @${sender}، إيقاف التوزيع الدوري للذهب (no gold 0) مخصص حصرياً لمالك الغرفة والمالك الروحي! 👑`, '#E74C3C');
      return;
    }
  }

  if (periodicGoldIntervalId) {
    clearInterval(periodicGoldIntervalId);
    periodicGoldIntervalId = null;
  }
  periodicGoldActive = false;
  periodicGoldNextRunTime = 0;
  isPeriodicDistributing = false;

  if (botConfig) {
    botConfig.periodicGold = false;
    saveBotConfigPersistently();
  }

  if (isOutOfGold) {
    sendChatMessage(`⚠️🚨 [تنبيه نفاد الذهب]: لقد نفد رصيد الذهب بالكامل من محفظة البوت وغير قادر على الإرسال! 🪙❌ تم إيقاف نظام التوزيع الدوري (go gold 0) تلقائياً.`, '#E74C3C');
    sendLog('error', `🪙 [Go Gold 0] تم إيقاف التوزيع الدوري تلقائياً بسبب نفاد رصيد الذهب من محفظة البوت.`);
  } else {
    sendChatMessage(`🛑 [أمر مالك الغرفة @${sender}]: تم إيقاف نظام توزيع الذهب الدوري (no gold 0) بنجاح. 👑`, '#E74C3C');
    sendLog('info', `🪙 [Go Gold 0] تم إيقاف نظام التوزيع الدوري للذهب بواسطة @${sender}`);
  }
}

function distributeNextPeriodicGold() {
  if (!periodicGoldActive || isPeriodicDistributing) return;

  // Check if cached gold is zero
  if (botWalletCache.lastUpdated > 0 && botWalletCache.gold < 1) {
    stopPeriodicGold(null, null, true);
    return;
  }

  // Request fresh wallet balance from Highrise server
  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    safeSendWebSocket({ _type: 'GetWalletRequest', rid: 'wallet_periodic_' + Date.now() }, true);
  }

  // Find all present human players in the room excluding the bot itself
  const allPresent = Array.from(roomPlayers.values()).filter(p => {
    if (!p || !p.id) return false;
    if (currentSessionInfo.botUserId && String(p.id) === String(currentSessionInfo.botUserId)) return false;
    if (currentSessionInfo.botRealUsername && p.username && p.username.toLowerCase() === currentSessionInfo.botRealUsername.toLowerCase()) return false;
    return true;
  });

  if (allPresent.length === 0) {
    sendChatMessage(`⏳ [توزيع الذهب الدوري]: لا يوجد لاعبون متواجدون في الغرفة حالياً. سيتم التوزيع مجدداً خلال 5 دقائق...`, '#F39C12');
    sendLog('info', `🪙 [Go Gold 0] لم يتم العثور على لاعبين في الغرفة حالياً لإهدائهم قولد.`);
    periodicGoldNextRunTime = Date.now() + 5 * 60 * 1000;
    return;
  }

  periodicGoldNextRunTime = Date.now() + 5 * 60 * 1000;
  isPeriodicDistributing = true;

  sendChatMessage(`🪙🎁✨ [توزيع الذهب الدوري - كل 5 دقائق]: حان وقت الجائزة! جاري توزيع 1 قولد ذهبي حقيقي لكل الحاضرين (${allPresent.length} حاضرين) بالتساوي من محفظة البوت 🥳🪙... (التوزيعة القادمة بعد 5 دقائق ⏳)`, '#F1C40F');
  sendLog('info', `🪙 [Go Gold 0] بدء دورة توزيع 1 قولد لكل الحاضرين في الغرفة (${allPresent.length} لاعبين) كل 5 دقائق.`);

  let index = 0;
  function processPeriodicRound() {
    if (!periodicGoldActive) {
      isPeriodicDistributing = false;
      return;
    }

    if (index >= allPresent.length) {
      isPeriodicDistributing = false;
      sendChatMessage(`🎉✨ اكتملت دورة توزيع الذهب الدوري بنجاح! استلم جميع الحاضرين (${allPresent.length} لاعبين) 1 قولد ذهبي 🥳🪙`, '#2ECC71');
      sendLog('info', `🪙 [Go Gold 0] اكتمل توزيع 1 قولد لكل الحاضرين (${allPresent.length} حاضرين).`);
      return;
    }

    if (botWalletCache.lastUpdated > 0 && botWalletCache.gold < 1) {
      isPeriodicDistributing = false;
      stopPeriodicGold(null, null, true);
      return;
    }

    const player = allPresent[index];
    index++;

    tipGoldToUser(player.id, player.username, periodicGoldStartedBy);

    if (index < allPresent.length) {
      setTimeout(processPeriodicRound, 1600);
    } else {
      setTimeout(() => {
        isPeriodicDistributing = false;
        sendChatMessage(`🎉✨ اكتملت دورة توزيع الذهب الدوري بنجاح! استلم جميع الحاضرين (${allPresent.length} لاعبين) 1 قولد ذهبي 🥳🪙`, '#2ECC71');
        sendLog('info', `🪙 [Go Gold 0] اكتمل توزيع 1 قولد لكل الحاضرين (${allPresent.length} حاضرين).`);
      }, 1800);
    }
  }

  setTimeout(processPeriodicRound, 500);
}

function startPeriodicGold(sender, senderUserId) {
  const roleLevel = getPlayerRoleLevel(sender, senderUserId);
  const isOwner = isUserOwnerOrSpiritual(sender, senderUserId) || roleLevel >= 4;

  if (!isOwner) {
    sendChatMessage(`⚠️ عفواً يا @${sender}، أمر تفعيل التوزيع الدوري للذهب (go gold 0) مخصص حصرياً لمالك الغرفة والمالك الروحي فقط! 👑`, '#E74C3C');
    sendLog('warn', `🛡️ حاول @${sender} استخدام أمر (go gold 0) دون امتلاك صلاحية مالك الغرفة.`);
    return;
  }

  if (periodicGoldActive) {
    const remainingMs = Math.max(0, periodicGoldNextRunTime - Date.now());
    const remMin = Math.ceil(remainingMs / (60 * 1000));
    sendChatMessage(`⏳ نظام التوزيع الدوري للذهب (go gold 0) يعمل بالفعل حالياً! يتم توزيع 1 قولد لكل الحاضرين كل 5 دقائق (التوزيعة التالية خلال ${remMin} دقيقة تقريباً). للإيقاف اكتب: no gold 0`, '#F39C12');
    return;
  }

  if (botWalletCache.lastUpdated > 0 && botWalletCache.gold < 1) {
    sendChatMessage(`⚠️ تعذر تفعيل التوزيع الدوري: رصيد الذهب في محفظة البوت 0 (نفد القولد بالكامل)! 🪙❌`, '#E74C3C');
    return;
  }

  periodicGoldActive = true;
  periodicGoldStartedBy = sender || 'مالك الغرفة';
  if (botConfig) {
    botConfig.periodicGold = true;
    saveBotConfigPersistently();
  }

  sendChatMessage(`🪙⏰✨ [أمر مالك الغرفة @${sender}]: تم تفعيل نظام توزيع الذهب الدوري بنجاح! 🎁 سيعطي البوت كل 5 دقائق 1 قولد ذهبي حقيقي لكل الحاضرين في الغرفة بالتساوي! ⏳ (للإيقاف اكتب: no gold 0)`, '#F1C40F');
  sendLog('info', `🪙 [Go Gold 0] تم تفعيل التوزيع الدوري (1 قولد لكل الحاضرين كل 5 دقائق) بواسطة @${sender}`);

  // Distribute the first round immediately, then every 5 minutes
  distributeNextPeriodicGold();

  if (periodicGoldIntervalId) clearInterval(periodicGoldIntervalId);
  periodicGoldIntervalId = setInterval(distributeNextPeriodicGold, 5 * 60 * 1000);
}

// Extract destination or clicked coordinates with support for 3D elevation (stairs, high floors, floating platforms, descending to ground)
function extractClickDestinationCoordinates(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const uObj = payload.user || {};

  // 1. Check direct object candidates with x and z coordinates (priority order)
  const candidateObjects = [
    payload.destination,
    payload.target_position,
    payload.coordinates,
    payload.indicator,
    payload.coords,
    payload.anchor_position,
    payload.hit_position,
    payload.click_position,
    payload.position,
    payload.location,
    payload.point,
    uObj.destination,
    uObj.target_position,
    uObj.coordinates,
    uObj.indicator,
    uObj.position
  ];

  for (const obj of candidateObjects) {
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      if (typeof obj.x !== 'undefined' && !isNaN(Number(obj.x))) {
        const x = Number(obj.x);
        const y = typeof obj.y !== 'undefined' ? Number(obj.y) : (typeof payload.y !== 'undefined' ? Number(payload.y) : 0);
        const z = typeof obj.z !== 'undefined' ? Number(obj.z) : (typeof payload.z !== 'undefined' ? Number(payload.z) : 0);
        if (!isNaN(x) && !isNaN(z)) {
          return {
            x: formatPosNumber(x),
            y: formatPosNumber(isNaN(y) ? 0 : y),
            z: formatPosNumber(z),
            facing: normalizeFacing(obj.facing || payload.facing || uObj.facing || 'FrontRight')
          };
        }
      }
    } else if (Array.isArray(obj) && obj.length >= 2) {
      const x = Number(obj[0]);
      let y = 0;
      let z = 0;
      if (obj.length >= 3) {
        y = Number(obj[1]);
        z = Number(obj[2]);
      } else {
        z = Number(obj[1]);
      }
      if (!isNaN(x) && !isNaN(z)) {
        return {
          x: formatPosNumber(x),
          y: formatPosNumber(isNaN(y) ? 0 : y),
          z: formatPosNumber(z),
          facing: normalizeFacing(payload.facing || uObj.facing || 'FrontRight')
        };
      }
    }
  }

  // 2. Direct root coordinates check
  if (typeof payload.x !== 'undefined' && typeof payload.z !== 'undefined' && !isNaN(Number(payload.x)) && !isNaN(Number(payload.z))) {
    return {
      x: formatPosNumber(payload.x),
      y: formatPosNumber(typeof payload.y !== 'undefined' ? payload.y : 0),
      z: formatPosNumber(payload.z),
      facing: normalizeFacing(payload.facing || 'FrontRight')
    };
  }

  return null;
}

// Recent Zero-Gravity Instant Teleport Debounce Cache (userKey -> { x, y, z, time })
const lastZeroGravityTeleportMap = new Map();

function handleZeroGravityInstantTeleport(payload) {
  if (!botConfig.zeroGravityEnabled) return;
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) return;

  const uObj = payload.user || {};
  const uname = uObj.username || payload.username;
  const uid = uObj.id || uObj.user_id || payload.user_id || payload.id;
  if (!uname && !uid) return;

  const cleanPosName = (uname || '').toLowerCase();

  // 1. Skip if this is the bot itself
  if (currentSessionInfo.botUserId && String(uid) === String(currentSessionInfo.botUserId)) return;
  if (currentSessionInfo.botRealUsername && cleanPosName === currentSessionInfo.botRealUsername.toLowerCase()) return;
  if (botMeta?.botRealName && cleanPosName === botMeta.botRealName.toLowerCase()) return;

  // 2. Skip if user is jailed in sky jail
  if (activeJailedUsers.has(cleanPosName)) return;

  // 3. Extract 3D target coordinates across any floor, height, altitude (up / down)
  const targetCoord = extractClickDestinationCoordinates(payload);
  if (!targetCoord) return;

  const nx = targetCoord.x;
  const ny = targetCoord.y;
  const nz = targetCoord.z;

  // Skip invalid/extreme sky jail coordinates
  if (ny >= 900000) return;

  // 4. Retrieve Current User Position before this click
  const playerInRoom = roomPlayers.get(cleanPosName) || Array.from(roomPlayers.values()).find(p => p.username && p.username.toLowerCase() === cleanPosName);
  let curPos = null;
  if (playerInRoom?.position && typeof playerInRoom.position.y !== 'undefined') {
    curPos = playerInRoom.position;
  } else if (payload.origin && typeof payload.origin.y !== 'undefined') {
    curPos = payload.origin;
  } else if (payload.from_position && typeof payload.from_position.y !== 'undefined') {
    curPos = payload.from_position;
  } else if (payload.user && payload.user.position && typeof payload.user.position.y !== 'undefined') {
    curPos = payload.user.position;
  }

  // 5. Smart Same-Floor vs Elevation-Change Check (فحص الطابق والارتفاع):
  // إذا كان المستخدم في طابق محدد (مثلاً الطابق الثاني أو الأرضي) وضغط على أي نقطة داخل نفس الطابق (فارق الارتفاع الرأسي < 0.6):
  // يقوم البوت بإلغاء ميزة النقل الفوري ليمشي ويتحرك اللاعب إلى تلك النقطة بشكل طبيعي تماماً دون نقله بالبوت.
  // أما إذا ضغط على فوق أو تحت (أي علو أو نزول لطابق أو منصة أخرى بفارق رأسي >= 0.6):
  // ينقله البوت فورياً (Zero-Gravity Instant Teleport).
  if (curPos && typeof curPos.y !== 'undefined' && !isNaN(Number(curPos.y))) {
    const curY = formatPosNumber(curPos.y);
    const targetY = formatPosNumber(ny);
    const verticalDelta = Math.abs(targetY - curY);

    if (verticalDelta < 0.6) {
      // نفس الطابق الحالي: إلغاء النقل والسماح بالحركة والمشي الطبيعي بحرية
      return;
    }
  } else {
    // إذا لم يكن موقع اللاعب مسجلاً مسبقاً، نسجل مكانه الحالي دون نقله عشوائياً حتى يحدد وجهته
    if (playerInRoom) {
      playerInRoom.position = { x: nx, y: ny, z: nz, facing: targetCoord.facing };
    }
    return;
  }

  // 6. Anti-looping / Distance Check:
  // If destination is practically identical to where they already stand (within 0.25 units), no need to teleport
  if (curPos) {
    const distToCur = Math.sqrt(Math.pow(curPos.x - nx, 2) + Math.pow(curPos.y - ny, 2) + Math.pow(curPos.z - nz, 2));
    if (distToCur < 0.25) {
      return; // Already standing right here
    }
  }

  // 7. Anti-echo check (if we just teleported them to this exact spot within 250ms)
  const now = Date.now();
  const lastTp = lastZeroGravityTeleportMap.get(cleanPosName);
  if (lastTp) {
    const isSameSpot = Math.abs(lastTp.x - nx) < 0.1 && Math.abs(lastTp.y - ny) < 0.1 && Math.abs(lastTp.z - nz) < 0.1;
    if (isSameSpot && (now - lastTp.time < 250)) {
      return;
    }
  }

  // Determine intelligent facing direction towards the target
  let nFacing = targetCoord.facing;
  if (curPos) {
    const dx = nx - (curPos.x || 0);
    const dz = nz - (curPos.z || 0);
    if (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05) {
      if (dx >= 0 && dz >= 0) nFacing = 'FrontRight';
      else if (dx < 0 && dz >= 0) nFacing = 'FrontLeft';
      else if (dx >= 0 && dz < 0) nFacing = 'BackRight';
      else nFacing = 'BackLeft';
    }
  }

  // Update debounce cache with new destination
  lastZeroGravityTeleportMap.set(cleanPosName, { x: nx, y: ny, z: nz, time: now });

  // 8. Instantly Teleport Player across floors / vertical elevations!
  const realUid = resolveRealUserId(uid, uname) || (roomPlayers.get(cleanPosName)?.id);
  if (realUid) {
    teleportUserToPosition(realUid, uname, nx, ny, nz, nFacing);
    const fromY = curPos ? formatPosNumber(curPos.y) : 0;
    const dirTxt = ny > fromY ? 'صعوداً (فوق ⬆️)' : 'نزولاً (تحت ⬇️)';
    sendLog('info', `🚀 [انتقال فوري بين الطوابق] تم نقل @${uname} ${dirTxt} من علو (${fromY}) إلى علو (${ny}).`);
  }
}

function muteUserInRoom(targetUserId, targetUsername, durationSeconds = 300) {
  const executeMute = (validId) => {
    if (!validId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;
    safeSendWebSocket({
      _type: 'ModerateRoomRequest',
      user_id: String(validId),
      moderation_action: 'mute',
      moderate_action: 'mute',
      action_length: durationSeconds,
      rid: 'mod_mute_' + Date.now()
    }, true);
    sendLog('info', `🔇 تم إرسال حزمة الكتم (Mute) لـ @${targetUsername || validId} إلى سيرفر Highrise.`);
  };

  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (realId) {
    executeMute(realId);
  } else if (targetUsername) {
    resolveUserIdFromWebAPI(targetUsername).then(id => {
      if (id) executeMute(id);
    });
  }
}

function unmuteUserInRoom(targetUserId, targetUsername) {
  const executeUnmute = (validId) => {
    if (!validId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;
    safeSendWebSocket({
      _type: 'ModerateRoomRequest',
      user_id: String(validId),
      moderation_action: 'unban',
      moderate_action: 'unban',
      action_length: 0,
      rid: 'mod_unmute_' + Date.now()
    }, true);
    sendLog('info', `🔊 تم إرسال حزمة إلغاء الكتم/الحظر (Unmute) لـ @${targetUsername || validId} إلى سيرفر Highrise.`);
  };

  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (realId) {
    executeUnmute(realId);
  } else if (targetUsername) {
    resolveUserIdFromWebAPI(targetUsername).then(id => {
      if (id) executeUnmute(id);
    });
  }
}

function emoteTargetUser(targetUserId, targetUsername, emoteStringId) {
  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (wsClient && wsClient.readyState === WebSocket.OPEN && realId) {
    safeSendWebSocket({
      _type: 'EmoteRequest',
      target_user_id: realId,
      emote_id: emoteStringId,
      rid: 'emote_target_' + Date.now()
    });
  }
}

function botWalkToPosition(x, y, z, facing = 'FrontRight') {
  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    const validFacing = ['BackLeft', 'BackRight', 'FrontLeft', 'FrontRight'];
    const normFacing = validFacing.includes(facing) ? facing : 'FrontRight';
    safeSendWebSocket({
      _type: 'FloorHitRequest',
      destination: {
        x: formatPosNumber(x),
        y: formatPosNumber(y),
        z: formatPosNumber(z),
        facing: normFacing
      },
      rid: 'walk_' + Date.now()
    });
  }
}

// 📍 Restore Bot To Saved Home / Headquarters Coordinates Naturally (No jarring teleport effects)
function restoreBotToSavedHomePosition(isSilent = false) {
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) return;
  if (!botConfig.autoReturnToHome) return;

  const home = botConfig.botHome || botConfig.saved_position;
  if (!home || typeof home.x === 'undefined' || (home.x === 0 && home.y === 0 && home.z === 0 && !home.isSet)) return;

  const nx = formatPosNumber(home.x);
  const ny = formatPosNumber(home.y);
  const nz = formatPosNumber(home.z);
  const facing = normalizeFacing(home.facing);

  if (!isSilent) {
    sendLog('info', `📍 [موقع المقر]: توجه البوت بسلاسة إلى موقعه المحدد (X: ${nx} | Y: ${ny} | Z: ${nz} | ${facing})`);
  }

  // Move naturally via native FloorHitRequest (Smooth movement without jarring teleport flashes)
  botWalkToPosition(nx, ny, nz, facing);
}

// ==========================================
// 📏 BOT HEIGHT / ELEVATION PRESETS & CONTROLLER
// ==========================================
const BOT_HEIGHT_LEVELS = {
  '1': { y: 0.0, name: 'أرضي / قزم', desc: 'مستوى الأرض المباشر (0.0)' },
  '2': { y: 0.5, name: 'منخفض', desc: 'علو نصف بلوكة (0.5)' },
  '3': { y: 1.0, name: 'طبيعي', desc: 'علو بلوكة طبيعية (1.0)' },
  '4': { y: 1.75, name: 'متوسط', desc: 'علو متوسط (1.75)' },
  '5': { y: 2.5, name: 'مرتفع', desc: 'علو ملحوظ (2.5)' },
  '6': { y: 3.5, name: 'عالي', desc: 'علو فوق الرؤوس (3.5)' },
  '7': { y: 4.5, name: 'عملاق', desc: 'علو شاهق (4.5)' },
  '8': { y: 6.0, name: 'طائر بالسماء', desc: 'طيران بارتفاع الغرفة (6.0)' },
  '9': { y: 8.0, name: 'سحاب', desc: 'ارتفاع سحابي فائق (8.0)' },
  '10': { y: 10.0, name: 'فلكي', desc: 'أعلى نقطة بالروم (10.0)' }
};

function displayBotHeightOptions(sender) {
  const lines = [
    '📏 أطوال وارتفاعات البوت المتاحة للتغيير:',
    '▫️ طول 1 : أرضي / قزم (0.0)',
    '▫️ طول 2 : منخفض (0.5)',
    '▫️ طول 3 : طبيعي (1.0)',
    '▫️ طول 4 : متوسط (1.75)',
    '▫️ طول 5 : مرتفع (2.5)',
    '▫️ طول 6 : عالي (3.5)',
    '▫️ طول 7 : عملاق (4.5)',
    '▫️ طول 8 : طائر بالسماء (6.0)',
    '▫️ طول 9 : سحاب (8.0)',
    '▫️ طول 10 : فلكي (10.0)',
    '👑 التغيير خاص بمالك الغرفة والمالك الروحي: اكتب «طول [الرقم]» (مثال: طول 3)'
  ];
  sendChatMessage(lines.join('\n'), '#3498DB');
  sendLog('info', `📏 قام @${sender} بطلب عرض قائمة أطوال البوت المتاحة.`);
}

function handleBotHeightChange(sender, senderUserId, param) {
  const roleLevel = getPlayerRoleLevel(sender, senderUserId);
  const isOwner = isUserOwnerOrSpiritual(sender, senderUserId) || roleLevel >= 4;

  if (!isOwner) {
    sendChatMessage(`⚠️ عفواً يا @${sender}، أمر تغيير طول وارتفاع البوت مخصص حصرياً لمالك الغرفة والمالك الروحي فقط! 👑`, '#E74C3C');
    sendLog('warn', `🛡️ حاول @${sender} تغيير طول البوت دون امتلاك صلاحية مالك الغرفة أو المالك الروحي.`);
    return;
  }

  const cleanParam = String(param || '').trim();
  let targetY = null;
  let levelName = '';
  let levelKey = '';

  if (BOT_HEIGHT_LEVELS[cleanParam]) {
    targetY = BOT_HEIGHT_LEVELS[cleanParam].y;
    levelName = BOT_HEIGHT_LEVELS[cleanParam].name;
    levelKey = cleanParam;
  } else if (/^[0-9]+(?:\.[0-9]+)?$/.test(cleanParam)) {
    const num = parseFloat(cleanParam);
    targetY = isNaN(num) ? 1.0 : num;
    levelName = `مخصص (${targetY})`;
    levelKey = cleanParam;
  } else if (/^(?:عادي|طبيعي|normal)$/i.test(cleanParam)) {
    targetY = 1.0;
    levelName = 'طبيعي';
    levelKey = '3';
  } else if (/^(?:قزم|ارضي|أرضي|low)$/i.test(cleanParam)) {
    targetY = 0.0;
    levelName = 'أرضي / قزم';
    levelKey = '1';
  } else if (/^(?:عملاق|عالي|high)$/i.test(cleanParam)) {
    targetY = 4.5;
    levelName = 'عملاق';
    levelKey = '7';
  } else if (/^(?:طائر|طيران|سماء|fly)$/i.test(cleanParam)) {
    targetY = 6.0;
    levelName = 'طائر بالسماء';
    levelKey = '8';
  } else {
    displayBotHeightOptions(sender);
    return;
  }

  // Determine current X, Z, and facing
  let currentX = 0;
  let currentZ = 0;
  let currentFacing = 'FrontRight';

  if (currentSessionInfo.botRealUsername) {
    const p = roomPlayers.get(currentSessionInfo.botRealUsername.toLowerCase());
    if (p && p.position && typeof p.position.x !== 'undefined') {
      currentX = formatPosNumber(p.position.x);
      currentZ = formatPosNumber(p.position.z);
      currentFacing = normalizeFacing(p.position.facing);
    }
  }
  if (!currentX && !currentZ && botConfig.botHome && typeof botConfig.botHome.x !== 'undefined') {
    currentX = formatPosNumber(botConfig.botHome.x);
    currentZ = formatPosNumber(botConfig.botHome.z);
    currentFacing = normalizeFacing(botConfig.botHome.facing);
  }

  const newPos = {
    x: formatPosNumber(currentX),
    y: formatPosNumber(targetY),
    z: formatPosNumber(currentZ),
    facing: normalizeFacing(currentFacing)
  };

  botConfig.botHome = newPos;
  botConfig.saved_position = newPos;
  botConfig.fixed_position = newPos;
  botConfig.standing_position = newPos;
  botConfig.botHeightLevel = levelKey;
  botConfig.autoReturnToHome = true;

  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (process.send) {
    process.send({
      type: 'UPDATE_BOT_POSITION',
      position: newPos,
      botHeightLevel: levelKey,
      roomId: botConfig.roomId
    });
  }

  // Move bot physically via FloorHitRequest and TeleportRequest
  botWalkToPosition(newPos.x, newPos.y, newPos.z, newPos.facing);
  const realBotId = currentSessionInfo.botUserId || botMeta?.botId;
  if (realBotId) {
    teleportUserToPosition(realBotId, currentSessionInfo.botRealUsername || botMeta?.botRealName || 'Bot', newPos.x, newPos.y, newPos.z, newPos.facing);
  }

  // Update roomPlayers local cache
  if (currentSessionInfo.botRealUsername) {
    const p = roomPlayers.get(currentSessionInfo.botRealUsername.toLowerCase());
    if (p) {
      p.position = { ...newPos };
      updateRoomPlayers();
    }
  }

  sendChatMessage(`📏✅ تم تغيير طول البوت بنجاح إلى: [طول ${levelKey}] - ${levelName} (الارتفاع: ${newPos.y})! ✨`, '#2ECC71');
  sendLog('info', `📏 تم تغيير طول وارتفاع البوت بواسطة @${sender} إلى المستوى ${levelKey} (Y: ${newPos.y})`);
}

const activeJailedUsers = new Map();

function loadJailedUsers() {
  try {
    activeJailedUsers.clear();
    if (fs.existsSync(JAILED_USERS_PATH)) {
      const data = JSON.parse(fs.readFileSync(JAILED_USERS_PATH, 'utf-8'));
      if (data && typeof data === 'object') {
        for (const [k, v] of Object.entries(data)) {
          if (k && v) {
            activeJailedUsers.set(k.toLowerCase(), v);
          }
        }
      }
    }
    if (botConfig.jailedUsers && typeof botConfig.jailedUsers === 'object') {
      for (const [k, v] of Object.entries(botConfig.jailedUsers)) {
        if (k && v && !activeJailedUsers.has(k.toLowerCase())) {
          activeJailedUsers.set(k.toLowerCase(), v);
        }
      }
    }

    // 👑 HARDCODED ABSOLUTE IMMUNITY FOR SPIRITUAL OWNERS, ROOM OWNER & ADMIN ROUHY
    const immuneSpiritualUsers = [
      'xzrzo_obanx', 'xzrzoobanx', 'm.h_a.me.d_o_o', 'mhame_doo',
      'ادمن روحي', 'الادمن الروحي', 'ادمن_روحي', 'المالك الروحي', 'مالك روحي', '3',
      '63b7d984f9a6a9504638b59a', '6a7764a30dd713626b1e02b0'
    ];
    let purgedAny = false;
    for (const [k] of activeJailedUsers.entries()) {
      if (
        immuneSpiritualUsers.includes(k) ||
        isSpiritualOwner(k) ||
        k === '3' ||
        k.includes('روحي') ||
        k.includes('xzrzo') ||
        k.replace(/[._]/g, '') === 'xzrzoobanx' ||
        k.replace(/[._]/g, '') === 'mhamedoo'
      ) {
        activeJailedUsers.delete(k);
        purgedAny = true;
      }
    }
    immuneSpiritualUsers.forEach(u => {
      if (activeJailedUsers.has(u)) {
        activeJailedUsers.delete(u);
        purgedAny = true;
      }
    });
    if (botConfig.roles?.ownerUsername && activeJailedUsers.has(botConfig.roles.ownerUsername.toLowerCase())) {
      activeJailedUsers.delete(botConfig.roles.ownerUsername.toLowerCase());
      purgedAny = true;
    }
    if (botConfig.jailedUsers && typeof botConfig.jailedUsers === 'object') {
      for (const k of Object.keys(botConfig.jailedUsers)) {
        if (
          immuneSpiritualUsers.includes(k) ||
          isSpiritualOwner(k) ||
          k.includes('روحي') ||
          k.includes('xzrzo')
        ) {
          delete botConfig.jailedUsers[k];
          purgedAny = true;
        }
      }
    }
    if (purgedAny) {
      saveJailedUsers();
    }

    if (activeJailedUsers.size > 0) {
      sendLog('info', `⛓️ تم تحميل قائمة السجناء المحفوظين (${activeJailedUsers.size} مستخدم في سجن السماء).`);
    }
  } catch (err) {
    sendLog('error', `فشل تحميل قائمة السجناء: ${err.message}`);
  }
}

function saveJailedUsers() {
  try {
    const obj = {};
    for (const [k, v] of activeJailedUsers.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(JAILED_USERS_PATH, JSON.stringify(obj, null, 2), 'utf-8');
    botConfig.jailedUsers = obj;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}
  } catch (err) {
    sendLog('error', `فشل حفظ قائمة السجناء: ${err.message}`);
  }
}

function jailUserInRoom(targetUserId, targetUsername, senderName = 'الإدارة') {
  if (!targetUsername) return false;
  const cleanTarget = targetUsername.replace(/[@()\[\]{}:'"]/g, '').trim().toLowerCase();
  const normalizedTarget = cleanTarget.replace(/[._]/g, '');
  
  // 👑 Absolute immunity for Spiritual Owners, Admin Rouhy, and Room Owner
  const immuneUsers = [
    'xzrzo_obanx', 'xzrzoobanx', 'm.h_a.me.d_o_o', 'mhame_doo',
    'ادمن روحي', 'الادمن الروحي', 'ادمن_روحي', 'المالك الروحي', 'مالك روحي'
  ];
  if (
    immuneUsers.includes(cleanTarget) || 
    normalizedTarget === 'xzrzoobanx' ||
    normalizedTarget === 'mhamedoo' ||
    cleanTarget.includes('روحي') ||
    cleanTarget.includes('xzrzo') ||
    isUserOwnerOrSpiritual(cleanTarget, targetUserId) ||
    isSpiritualOwner(cleanTarget, targetUserId) ||
    String(targetUserId).trim() === '63b7d984f9a6a9504638b59a' ||
    String(targetUserId).trim() === '6a7764a30dd713626b1e02b0'
  ) {
    sendLog('warn', `👑🛡️ تم رفض سجن @${targetUsername}: المالك الروحي والأدمن الروحي لديه حصانة أبدية مطلقة من السجن.`);
    return false;
  }
  const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);
  const realId = resolveRealUserId(targetUserId, targetUsername) || (targetPlayer ? targetPlayer.id : null);

  // Capture user's exact position prior to imprisonment (ensuring it's not already in sky)
  let prevPos = { x: 0, y: 0, z: 0, facing: 'FrontRight' };
  if (targetPlayer && targetPlayer.position && typeof targetPlayer.position.x !== 'undefined' && targetPlayer.position.y < 900000) {
    prevPos = {
      x: formatPosNumber(targetPlayer.position.x),
      y: formatPosNumber(targetPlayer.position.y),
      z: formatPosNumber(targetPlayer.position.z),
      facing: normalizeFacing(targetPlayer.position.facing)
    };
  } else {
    const currentPos = getUserCurrentPosition(cleanTarget);
    if (currentPos && currentPos.y < 900000) {
      prevPos = currentPos;
    }
  }

  const record = {
    userId: realId,
    username: targetUsername.replace('@', '').trim(),
    prevPosition: prevPos,
    jailedAt: Date.now(),
    jailedBy: senderName
  };

  activeJailedUsers.set(cleanTarget, record);
  saveJailedUsers();

  const sendSkyTp = () => {
    const validUid = realId || resolveRealUserId(null, targetUsername) || (roomPlayers.get(cleanTarget)?.id);
    if (validUid) {
      teleportUserToPosition(validUid, targetUsername, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
    }
  };

  sendSkyTp();
  setTimeout(sendSkyTp, 250);
  setTimeout(sendSkyTp, 800);

  sendLog('warn', `⛓️ تم سجن @${targetUsername} في أقصى نقطة بالسماء (Y: ${SKY_JAIL_POSITION.y}) بواسطة @${senderName} مع حفظ موقعه السابق (X: ${prevPos.x} | Y: ${prevPos.y} | Z: ${prevPos.z}).`);
  return true;
}

function unjailUserInRoom(targetUsername, senderName = 'الإدارة') {
  if (!targetUsername) return false;
  const cleanTarget = targetUsername.replace(/[@()\[\]{}:'"]/g, '').trim().toLowerCase();
  const normalizedTarget = cleanTarget.replace(/[._]/g, '');

  const isSpiritual = Boolean(
    isSpiritualOwner(cleanTarget) ||
    cleanTarget === 'xzrzo_obanx' ||
    cleanTarget === 'xzrzoobanx' ||
    cleanTarget === 'm.h_a.me.d_o_o' ||
    cleanTarget === 'ادمن روحي' ||
    cleanTarget === 'الادمن الروحي' ||
    cleanTarget === 'ادمن_روحي' ||
    cleanTarget === 'المالك الروحي' ||
    cleanTarget === 'مالك روحي' ||
    cleanTarget.includes('روحي') ||
    cleanTarget.includes('xzrzo') ||
    normalizedTarget === 'xzrzoobanx' ||
    normalizedTarget === 'mhamedoo'
  );

  // If Spiritual Owner or Admin Rouhy, always purge all keys and ensure teleported down to ground
  if (isSpiritual) {
    activeJailedUsers.delete('xzrzo_obanx');
    activeJailedUsers.delete('xzrzoobanx');
    activeJailedUsers.delete('m.h_a.me.d_o_o');
    activeJailedUsers.delete('ادمن روحي');
    activeJailedUsers.delete('الادمن الروحي');
    activeJailedUsers.delete('ادمن_روحي');
    activeJailedUsers.delete('المالك الروحي');
    activeJailedUsers.delete('مالك روحي');
    activeJailedUsers.delete('63b7d984f9a6a9504638b59a');
    activeJailedUsers.delete('6a7764a30dd713626b1e02b0');
    activeJailedUsers.delete(cleanTarget);
    saveJailedUsers();

    const targetPlayer = roomPlayers.get('xzrzo_obanx') || roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => isSpiritualOwner(p.username));
    const realId = resolveRealUserId(null, 'XZRZo_oBANX') || (targetPlayer ? targetPlayer.id : null) || '63b7d984f9a6a9504638b59a';
    if (realId) {
      teleportUserToPosition(realId, targetPlayer?.username || 'XZRZo_oBANX', 0, 0, 0, 'FrontRight');
      setTimeout(() => teleportUserToPosition(realId, targetPlayer?.username || 'XZRZo_oBANX', 0, 0, 0, 'FrontRight'), 300);
    }
    sendLog('info', `🕊️ تم تأكيد تحرير الأدمن الروحي @${targetUsername} وإنزاله من السماء بواسطة @${senderName}.`);
    return { success: true, restorePos: { x: 0, y: 0, z: 0, facing: 'FrontRight' } };
  }

  if (!activeJailedUsers.has(cleanTarget)) {
    return false;
  }

  const record = activeJailedUsers.get(cleanTarget);
  let restorePos = { x: 0, y: 0, z: 0, facing: 'FrontRight' };
  if (record && record.prevPosition && typeof record.prevPosition.y !== 'undefined' && record.prevPosition.y < 900000) {
    restorePos = {
      x: formatPosNumber(record.prevPosition.x),
      y: formatPosNumber(record.prevPosition.y),
      z: formatPosNumber(record.prevPosition.z),
      facing: normalizeFacing(record.prevPosition.facing)
    };
  }

  activeJailedUsers.delete(cleanTarget);
  saveJailedUsers();

  const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);
  const realId = record?.userId || resolveRealUserId(null, targetUsername) || (targetPlayer ? targetPlayer.id : null);

  const sendRestoreTp = () => {
    const validUid = realId || resolveRealUserId(null, targetUsername) || (roomPlayers.get(cleanTarget)?.id);
    if (validUid) {
      teleportUserToPosition(validUid, targetUsername, restorePos.x, restorePos.y, restorePos.z, restorePos.facing);
    }
  };

  sendRestoreTp();
  setTimeout(sendRestoreTp, 300);

  sendLog('info', `🕊️ تم تحرير @${targetUsername} من السجن وإعادته إلى موقعه السابق (X: ${restorePos.x} | Y: ${restorePos.y} | Z: ${restorePos.z}) بواسطة @${senderName}.`);
  return { success: true, restorePos };
}

function kickUserFromRoom(targetUserId, targetUsername) {
  const executeKick = (validId) => {
    if (!validId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;
    safeSendWebSocket({
      _type: 'ModerateRoomRequest',
      user_id: String(validId),
      moderation_action: 'kick',
      moderate_action: 'kick',
      action_length: null,
      rid: 'mod_kick_' + Date.now()
    }, true);
    sendLog('info', `👢 تم إرسال حزمة الطرد الفوري (Kick) لـ @${targetUsername || validId} إلى سيرفر Highrise.`);

    if (targetUsername) {
      roomPlayers.delete(targetUsername.toLowerCase());
      updateRoomPlayers();
    }
  };

  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (realId) {
    executeKick(realId);
  } else if (targetUsername) {
    resolveUserIdFromWebAPI(targetUsername).then(id => {
      if (id) {
        executeKick(id);
      } else {
        sendLog('warn', `⚠️ تعذر إيجاد المعرف الرقمي للاعب @${targetUsername} لتنفيذ الطرد.`);
      }
    });
  }
}

function banUserFromRoom(targetUserId, targetUsername, durationSeconds = 300) {
  const unbanTime = Date.now() + (durationSeconds * 1000);
  if (targetUsername) {
    temporaryBansMap.set(targetUsername.toLowerCase(), unbanTime);
  }

  const executeBan = (validId) => {
    if (!validId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;
    safeSendWebSocket({
      _type: 'ModerateRoomRequest',
      user_id: String(validId),
      moderation_action: 'ban',
      moderate_action: 'ban',
      action_length: durationSeconds,
      rid: 'mod_ban_' + Date.now()
    }, true);
    sendLog('info', `🚫 تم إرسال حزمة الحظر (Ban) لـ @${targetUsername || validId} (${durationSeconds}s) إلى سيرفر Highrise.`);

    if (targetUsername) {
      roomPlayers.delete(targetUsername.toLowerCase());
      updateRoomPlayers();
    }
  };

  const realId = resolveRealUserId(targetUserId, targetUsername);
  if (realId) {
    executeBan(realId);
  } else if (targetUsername) {
    resolveUserIdFromWebAPI(targetUsername).then(id => {
      if (id) {
        executeBan(id);
      } else {
        sendLog('warn', `⚠️ تعذر إيجاد المعرف الرقمي للاعب @${targetUsername} لتنفيذ الحظر.`);
      }
    });
  }
}

// Emote Natural Duration Helper (Ensures all Highrise dance animations complete 100% full cycle)
function getEmoteDurationMs(emoteId) {
  if (!emoteId) return 12000;
  const str = String(emoteId).toLowerCase().trim();
  
  const knownDurations = {
    'dance-duckwalk': 12000,
    'dance-kpop': 9000,
    'dance-kpop2': 11000,
    'dance-tiktok2': 11000,
    'dance-tiktok8': 11000,
    'dance-tiktok9': 11500,
    'dance-tiktok10': 11000,
    'dance-shoppingcart': 12500,
    'dance-floss': 11000,
    'dance-russian': 11000,
    'dance-breakdance': 15500,
    'dance-breakdance2': 15000,
    'dance-salsa': 12000,
    'dance-salsa2': 12000,
    'dance-disco': 11000,
    'dance-tango': 11000,
    'dance-smoothwalk': 10500,
    'dance-macarena': 12500,
    'dance-vogueing': 12000,
    'dance-vogue2': 12000,
    'dance-aerobics': 10000,
    'dance-blackpink': 11000,
    'dance-hiphop': 12000,
    'dance-hiphop2': 12000,
    'dance-gangnam': 11500,
    'dance-belly': 12500,
    'dance-marshmello': 11000,
    'dance-robot': 11500,
    'dance-pennywise': 11000,
    'dance-zombie': 11000,
    'dance-zombie2': 11000,
    'dance-dubstep': 11000,
    'dance-techno': 11000,
    'dance-party': 11000,
    'dance-club': 11000,
    'dance-rockstar': 11500,
    'dance-weird': 11000,
    'dance-groove': 11000,
    'dance-samba': 11000,
    'dance-flamenco': 12000,
    'dance-waltz': 12000,
    'dance-ballet': 11000,
    'dance-reggaeton': 11500,
    'dance-swing': 11000,
    'dance-krump': 11000,
    'dance-hyped2': 11000,
    'dance-cheerleader': 11000,
    'dance-shuffle': 10500,
    'dance-ghost': 11000,
    'dance-frog': 10000,
    'dance-bunny': 10000,
    'dance-creep': 10500,
    'dance-charge': 10000,
    'dance-firespin': 11000,
    'dance-royale': 12000,
    'idle-dance-casual': 10000,
    'idle-loop-sitfloor': 15000,
    'emote-wave': 4000,
    'emote-hello': 4000,
    'emote-clap': 4000,
    'emote-kiss': 4000,
    'emote-kissing': 4000,
    'emote-kicking': 4000,
    'emote-death': 6000,
    'emote-hug': 4500,
    'emote-laughing': 4500,
    'emote-sad': 4500,
    'emote-thumbsup': 4000,
    'emote-point2': 4000,
    'emote-flex': 4000,
    'emote-bow': 4000,
    'emote-confused': 4500,
    'emote-facepalm': 4500,
    'emote-pose1': 4500,
    'emote-pose3': 4500,
    'emote-pose5': 4500,
    'emote-pose7': 4500,
    'emote-pose8': 4500,
    'emote-peace': 4000,
    'emote-think': 4500,
    'emote-angry': 4500,
    'emote-dab': 4000,
    'emote-jump': 4500,
    'emote-heart': 4500,
    'emote-salute': 4000,
    'emote-sleepy': 4500,
    'emote-hot': 4500,
    'emote-float': 5000,
    'emote-teleporting': 5000,
    'emote-shy': 4500,
    'emote-tired': 4500,
    'emote-yes': 3500,
    'emote-no': 3500,
    'emote-curtsy': 4000,
    'emote-snowball': 4500,
    'emote-hero': 5000,
    'emote-cutey': 4500,
    'emote-swordfight': 5000,
    'emote-energyball': 5000,
    'emote-giggle': 4000,
    'emote-boxer': 4500,
    'emote-headstand': 5000,
    'idle_layingdown2': 9500,
    'dance-smoothwalk': 10500,
    'dance-tiktok8': 11000,
    'dance-orangejustice': 10000,
    'emote-flexing': 5000,
    'emote-collab-tea-left': 8000,
    'idle-floorsleeping': 10000,
    'idle-toilet': 8000,
    'sit-open': 9500,
    'idle-loop-sad': 9000,
    'dance-touch': 10000,
    'idle-loop-happy': 9000,
    'dance-tiktok11': 11000,
    'idle-uwu': 7000,
    'emote-ascension': 8000,
    'idle-loop-annoyed': 8000,
    'dance-tiktok9': 11500,
    'dance-duckwalk': 12000,
    'dance-pinguin': 11000,
    'emote-model': 7000,
    'dance-employee': 10000,
    'idle_singing': 10000,
    'emote-ascension-alt2': 8000,
    'emote-threadexchange-star': 7500,
    'emote-adoringfans': 7500,
    'emote-ascension-alt1': 8000,
    'dance-fruity': 10000,
    'idle-hero': 8000,
    'emote-slap': 4500,
    'emote-gravity': 8000,
    'dance-metal': 10500,
    'idle-howl': 8000,
    'emote-snake': 7500,
    'emoji-punch': 5000,
    'emote-gangnam': 10500,
    'emoji-halo': 5000,
    'idle-posh': 8000,
    'emote-stargazer': 8000,
    'emote-gordonshuffle': 9500
  };

  if (knownDurations[str]) return knownDurations[str];
  if (str.startsWith('dance-') || str.startsWith('idle-dance')) return 11000;
  if (str.startsWith('idle-') || str.startsWith('idle_')) return 9000;
  return 6000;
}

// Send Highrise Reactions (Disabled / Removed per user request)
function sendReactionToUser(targetUserId, targetUsername = null, reactionType = 'heart', count = 1) {
  // Reactions system disabled per user request
  return false;
}

// ============================================================================
// ============================================================================
// 🤖 GEMINI AI CHAT ENGINE (المحادثة التفاعلية الحقيقية الفورية بالذكاء الاصطناعي)
// ============================================================================
const activeAiUsers = new Map(); // username.toLowerCase() -> { history: [], lastActive: number, isGenerating: boolean, queue: [] }
let geminiAiClient = null;
let isRoomAiChatEnabled = Boolean(botConfig?.aiChatEnabled);
let isBotSilenced = Boolean(botConfig?.isSilenced);

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!geminiAiClient && apiKey && apiKey.trim().length > 0) {
    try {
      geminiAiClient = new GoogleGenAI({
        apiKey: apiKey.trim(),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });
    } catch (e) {
      console.error('[Gemini AI] Initialization error:', e);
    }
  }
  return geminiAiClient;
}

function splitTextIntoChunks(text, maxChunkLen = 210) {
  const clean = String(text || '').replace(/\r?\n+/g, ' ').replace(/[#*_`]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChunkLen) return [clean];

  const chunks = [];
  let remaining = clean;

  while (remaining.length > 0) {
    if (remaining.length <= maxChunkLen) {
      chunks.push(remaining.trim());
      break;
    }

    let splitIdx = -1;
    const puncts = ['. ', '! ', '؟ ', '، ', ' - ', ': '];
    for (const p of puncts) {
      const idx = remaining.lastIndexOf(p, maxChunkLen);
      if (idx > 50) {
        splitIdx = idx + p.length;
        break;
      }
    }

    if (splitIdx === -1) {
      const spaceIdx = remaining.lastIndexOf(' ', maxChunkLen);
      if (spaceIdx > 50) {
        splitIdx = spaceIdx + 1;
      } else {
        splitIdx = maxChunkLen;
      }
    }

    const chunk = remaining.substring(0, splitIdx).trim();
    if (chunk) chunks.push(chunk);
    remaining = remaining.substring(splitIdx).trim();
  }

  return chunks;
}

function sendFullAiChatMessage(username, fullReply) {
  const chunks = splitTextIntoChunks(fullReply, 210);
  if (chunks.length === 0) return;

  chunks.forEach((chunk, index) => {
    if (index === 0) {
      sendChatMessage(`🤖 @${username}: ${chunk}`, '#9B59B6');
    } else {
      setTimeout(() => {
        sendChatMessage(`🤖 @${username}: ${chunk}`, '#9B59B6');
      }, index * 450);
    }
  });
}

const GEMINI_MODELS_CASCADE = [
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.8-flash'
];

async function callGeminiWithCascade(client, requestConfig, timeoutMs = 15000) {
  let lastError = null;
  for (const modelName of GEMINI_MODELS_CASCADE) {
    let timer = null;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`AI generation timeout (${timeoutMs}ms)`)), timeoutMs);
      });
      const generatePromise = client.models.generateContent({
        ...requestConfig,
        model: modelName
      });
      const response = await Promise.race([generatePromise, timeoutPromise]);
      if (timer) clearTimeout(timer);
      const rawText = response?.text || response?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const reply = String(rawText || '').trim();
      if (reply) {
        return { text: reply, model: modelName };
      }
    } catch (err) {
      if (timer) clearTimeout(timer);
      lastError = err;
      const snippet = (err?.message || String(err)).slice(0, 100);
      console.warn(`[Gemini Engine] Model ${modelName} returned error (${snippet}), trying next model in cascade...`);
      continue;
    }
  }
  throw lastError || new Error('فشلت جميع نماذج الذكاء الاصطناعي');
}

// Cleanup inactive AI sessions older than 20 minutes
setInterval(() => {
  const now = Date.now();
  for (const [user, data] of activeAiUsers.entries()) {
    if (now - data.lastActive > 20 * 60 * 1000) {
      activeAiUsers.delete(user);
    }
  }
}, 60 * 1000);

// ============================================================================
// 🧠 BOT COMMANDS KNOWLEDGE BASE (كتالوج وفهم جميع أوامر البوت الحالية والمستقبلية)
// ============================================================================
function getBotCommandsKnowledgeBase() {
  const customList = (typeof getGlobalCustomCommands === 'function') ? getGlobalCustomCommands() : [];
  const configCustom = botConfig?.customCommands || [];
  const customEmotes = (typeof getGlobalCustomEmotes === 'function') ? getGlobalCustomEmotes() : [];
  const outfits = botConfig?.outfits || [];

  let customCommandsDesc = '';
  const allCustom = [...customList, ...configCustom];
  if (allCustom.length > 0) {
    const seenTriggers = new Set();
    const uniqueCustom = [];
    for (const c of allCustom) {
      if (!c) continue;
      const trig = c.command || (Array.isArray(c.triggers) ? c.triggers[0] : c.trigger) || c.name || '';
      if (trig && !seenTriggers.has(trig.toLowerCase())) {
        seenTriggers.add(trig.toLowerCase());
        uniqueCustom.push(c);
      }
    }
    if (uniqueCustom.length > 0) {
      customCommandsDesc = '\n\nأوامر وردود مخصصة إضافية مبرمجة في البوت:\n' + uniqueCustom.slice(0, 50).map(c => {
        const mainCmd = c.command || (Array.isArray(c.triggers) ? c.triggers[0] : c.trigger) || c.name || '';
        const aliases = [
          ...(Array.isArray(c.triggers) ? c.triggers.slice(1) : []),
          ...(Array.isArray(c.aliases) ? c.aliases : [])
        ].filter(Boolean);
        const aliasesStr = aliases.length > 0 ? ` (أو: ${aliases.slice(0, 3).join(' / ')})` : '';
        const desc = c.description || c.nameAr || c.title || c.responseTemplate || 'أمر مخصص';
        return `- أمر: "${mainCmd}"${aliasesStr} -> الوظيفة: ${desc}`;
      }).join('\n');
    }
  }

  let customEmotesDesc = '';
  if (customEmotes.length > 0) {
    const emoteListSummary = customEmotes.slice(0, 45).map(e => {
      const shortcut = e.triggerWord ? ` (اختصار: "${e.triggerWord}")` : '';
      return `#${e.id}: ${e.nameAr || e.nameEn || e.emoteStringId}${shortcut}`;
    }).join(' | ');
    customEmotesDesc = `\n\nرقصات واختصارات مسجلة بالبوت:\n${emoteListSummary}\n(لتشغيل أي رقصة يكتب اللاعب رقمها أو كلمتها، ولإيقاف الرقص يكتب 0)`;
  }

  let outfitsDesc = '';
  if (outfits.length > 0) {
    outfitsDesc = '\n\nأطقم وسكنات البوت المحفوظة:\n' + outfits.map((o, idx) => {
      return `- طقم ${idx + 1}: "${o.name || ('طقم ' + (idx + 1))}" (أمر ارتدائه: طقم ${idx + 1})`;
    }).join('\n');
  }

  return `
قائمة وكتالوج أوامر بوت Highrise الشاملة والمبرمجة:

1. أوامر الرقص والحركيات (Dances & Emotes):
- أمر إيقاف الرقص فوراً: "0" (صفر) أو "توقف" أو "وقف" أو "stop" أو "رقص 0" أو "loop 0" (يقوم فوراً وبشكل قاطع بإيقاف أي رقصة عادية أو رقصة مستمرة لوب).
- تشغيل رقصة برقمها: كتابة رقم الرقصة مباشرة في الشات من 1 إلى 130+ (مثال: 4 للرقص، 79 للعناق، 7 للقبلة، 18 للجلوس، 45 للاستلقاء، 25 للتشجيع، 78 للضحك، 50 للتصفيق، 1 للتلويح، 2 للسامبا).
- تكرار الرقصة بلا توقف (Loop): "loop [رقم]" أو "لوب [رقم]" أو "تكرار [رقم]" (مثال: loop 4) - ولإيقافها يكتب اللاعب دائماً: 0 أو توقف.
- قائمة الرقصات: "رقصات" أو "dances" أو "قائمة الرقصات" (يعرض جميع الرقصات المتاحة وأرقامها).
- رقص عشوائي / رقصني: "رقصني" أو "ارقص معي" (يختار رقصة عشوائية للاعب).
- رقص الجميع: "رقص الجميع" أو "ارقصوا" أو "الكل يرقص" أو "dance all" أو "party" (يجعل جميع المتواجدين في الغرفة يرقصون معاً).
- ترقيص لاعب محدد: "رقص @اسم_اللاعب [رقم]" (يرقص اللاعب المحدد بالرقم المختار).
- اختصارات سريعة للحركات:
  • "عناق" أو "ضم" أو "hug" -> رقصة العناق رقم 79.
  • "قبلة" أو "بوسة" أو "kiss" -> رقصة القبلة رقم 7.
  • "جلوس" أو "اقعد" أو "sit" -> رقصة الجلوس رقم 18.
  • "انبطاح" أو "انبطح" أو "lay" -> رقصة الاستلقاء رقم 45.
  • "تشجيع" أو "شجع" أو "cheer" -> رقصة التشجيع رقم 25.
  • "ضحك" أو "هههه" أو "laugh" أو "giggle" -> رقصة الضحك رقم 78.
- تعيين رقصة جديدة برقمها: "تعيين رقصة [رقم] [رابط أو معرف الرقصة]" (لحفظ الرقصة لجميع البوتات).
- تعيين اختصار سريع لرقصة: "تعيين اختصار رقصة [كلمة] [رابط أو معرف]" (لتشغيل الرقصة عند كتابة الكلمة).
- ترقيص تلقائي عند الدخول: "ترقيص_تلقائي" أو "autodance" (لتفعيل أو تعطيل ترقيص الزائرين عند دخول الغرفة).

2. مناطق ونقاط الرقص التلقائية (Dance Zones):
- "تعيين منطقة رقص [رقم]": ينشئ نقطة رقص أوتوماتيكية دائرية عند موقع اللاعب الحالي؛ أي شخص يقف في هذه النقطة يرقص تلقائياً حلقة لا نهائية من رقصات غير مكررة، ويتوقف فور خروجه أو حذف النقطة.
- "الغاء منطقة رقص [رقم]": لحذف نقطة رقص محددة وتوقيف اللاعبين بداخلها.
- "حذف كل مناطق الرقص": مسح جميع نقاط الرقص من الغرفة بالكامل وإيقاف الرقص.
- "مناطق الرقص": عرض قائمة بجميع نقاط الرقص النشطة وإحداثياتها.

3. الانتقال والنقاط وإلغاء الجاذبية (Teleport & Gravity):
- "تحت" أو "down": انتقال فوري لنقطة تحت.
- "فوق" أو "up": انتقال فوري لنقطة فوق 1.
- "فوق 2" أو "up 2": انتقال فوري لنقطة فوق 2.
- "vip": انتقال فوري لصالة كبار الشخصيات VIP (للأعضاء والمشرفين والمالك).
- "تعيين نقطة [تحت / فوق / فوق 2 / vip]": حفظ مكان اللاعب الحالي كنقطة انتقال معينة.
- "الغاء تعيين نقطة [تحت / فوق / فوق 2 / vip]": حذف نقطة انتقال.
- "سحب @اسم_اللاعب" أو "هات @اسم_اللاعب" أو "pull": سحب اللاعب فوراً لموقعك (للـ VIP والمشرفين).
- "انقل @اسم_اللاعب [تحت / فوق / vip / سجن]": نقل لاعب معين لتلك النقطة.
- "on" أو "تفعيل الجاذبية" أو "ازالة الجاذبية": تفعيل وضع انعدام الجاذبية والانتقال الفوري عند الضغط على أي علو أو نزول بين الطوابق، مع إتاحة المشي الطبيعي داخل نفس الطابق (للمشرفين والمالك).
- "off" أو "تعطيل الجاذبية" أو "الغاء الجاذبية": إلغاء الانتقال الفوري بالكامل والعودة للجاذبية والمشي الطبيعي في كل الغرفة.

4. موقع البوت وملازمته:
- "تعال" أو "الحقني" أو "come" أو "follow": جعل البوت يمشي ويتبع اللاعب لمكانه.
- "ارجع" أو "مكانك" أو "home": عودة البوت لمقره وموقعه الأساسي المحفوظ.
- "احفظ" أو "احفظ مكانك" أو "تثبيت البوت": حفظ وتثبيت مكان البوت الحالي كمقر دائم.

5. الذهب والمحفظة (Gold & Wallet):
- "go gold": إهداء 1 قولد ذهبي حقيقي لجميع المتواجدين في الغرفة بالتساوي من رصيد البوت (للمالك).
- "go gold @اسم_اللاعب": إهداء 1 قولد للاعب محدد من رصيد البوت.
- "go gold 0": تفعيل نظام التوزيع الدوري (1 قولد لشخص كل 5 دقائق بدون تكرار حتى ينتهي الجميع).
- "no gold 0": إيقاف نظام توزيع الذهب الدوري.
- "محفظة" أو "ذهب" أو "فلوس" أو "رصيد" أو "wallet": فحص رصيد البوت ومحفظته من الذهب.

6. السكنات والأزياء (Outfits & Clothing):
- "طقم [رقم]" أو "لبس طقم [رقم]": ارتداء طقم أو سكن معين من أطقم البوت المحفوظة (مثال: طقم 1، طقم 2، طقم 4).
- "احفظ طقم [اسم/رقم]": حفظ المظهر والملابس الحالية للبوت كسكن جديد برقم أو اسم.
- "اطقم" أو "ازياء" أو "دليل الاطقم" أو "سكنات": عرض دليل السكنات والأطقم المحفوظة للبوت.
- "البس :[رابط القطعة]": إلباس البوت قطعة محددة برابطها أو معرّفها من Highrise.
- "خلع [اسم/رقم القطعة أو الكل]": خلع قطعة معينة من ملابس البوت.
- "تنعش" أو "refresh" أو "heal": إعادة تنشيط وتحديث ألوان وطقم البوت.

7. الإشراف والإدارة والحماية (Moderation):
- "طرد @اسم_اللاعب" أو "kick": طرد لاعب من الغرفة (أو "طرد نفسي" / "طردي").
- "حظر @اسم_اللاعب" أو "ban": حظر لاعب لمدة 5 دقائق من الغرفة.
- "كتم @اسم_اللاعب [المدة بالثواني]" أو "اسكت @اسم_اللاعب" أو "mute": كتم لاعب من التحدث في الشات.
- "فك كتم @اسم_اللاعب" أو "تكلم @اسم_اللاعب" أو "unmute": إلغاء كتم اللاعب.
- "سجن @اسم_اللاعب" أو "jail": سجن اللاعب في سجن السماء ومنعه من الحركة وسحب الشاشة.
- "تحرير @اسم_اللاعب" أو "فك سجن @اسم_اللاعب" أو "unjail" أو "free": إطلاق سراح اللاعب المسجون وإعادته لموقعه.
- "تعيين نقطة سجن": تحديد موقع سجن السماء في الغرفة.
- "مشرف @اسم_اللاعب": ترقية لاعب إلى رتبة مشرف الغرفة.
- "الغاء مشرف @اسم_اللاعب": تنزيل المشرف وسحب الرتبة.
- "vip @اسم_اللاعب": منح رتبة وأهلية VIP للاعب العادي للصعود لنقطة VIP.
- "no vip @اسم_اللاعب" أو "الغاء vip @اسم_اللاعب": إلغاء أهلية ورتبة VIP فوراً عن اللاعب ومنعه من الصعود لنقطة VIP.
- "تحديث المشرفين" أو "sync roles": مزامنة رتب الغرفة والمشرفين من سيرفر Highrise.
- "كف @اسم_اللاعب" أو "slap": صفع لاعب بكف مرح.

8. تفاعلات البوت التلقائية بالحركات (Auto Emotes):
- عند كتابة علامة استفهام "؟" أو "?" في أي جملة، يقوم البوت بترقيص المستخدم تلقائياً رقصة التفكير (emote-think) لمرة واحدة.
- عند كتابة أي كلمة ترحيب أو شكر ("ولكم" / "تو" / "ty" / "welcome" / "wlc")، يقوم البوت بترقيص المستخدم تلقائياً رقصة التحية (emote-hello) لمرة واحدة بدون تكرار.

9. معلومات عامة واستعلامات والذكاء الاصطناعي:
- "اوامر" أو "دليل الاوامر" أو "commands" أو "help": عرض دليل أوامر البوت.
- "احصائيات" أو "حالة" أو "stats": إحصائيات البوت والبينغ ووقت التشغيل وعدد الأوامر.
- "اللاعبين" أو "players": قائمة المتواجدين حالياً في الغرفة.
- "رتبتي" أو "من انا" أو "myrole": معرفة رتبتك وصلاحياتك الحالية.
- "الرتب" أو "roles": معرفة المالك الروحي (@XZRZo_oBANX)، مالك الغرفة، والمشرفين.
- "AI" أو "ذكاء": تفعيل وضع الذكاء الاصطناعي في شات الغرفة أو السؤال المباشر: "AI [سؤالك]".
- "NO AI" أو "الغاء AI": إيقاف وضع الذكاء الاصطناعي في شات الغرفة.

9. التواصل مع المطور أو الإدارة:
- مطور ومبرمج البوت الرسمي هو: محمد المعتصم (مع الملاك الروحيين @XZRZo_oBANX و @M.h_a.me.d_O_O) ❤️🇲🇦
- إذا طلب المستخدم مساعدة من مطور، أو أدمن/مشرف، أو واجه عطلاً/مشكلة، أو سأل عن شيء غير معروف، اذكر له أن المطور الرسمي هو محمد المعتصم.
${customCommandsDesc}
${customEmotesDesc}
${outfitsDesc}
`;
}

async function handleAiChatResponse(username, promptText, senderUserId) {
  const userKey = username.toLowerCase();
  let session = activeAiUsers.get(userKey);
  if (!session) {
    session = {
      history: [],
      lastActive: Date.now(),
      isGenerating: false,
      queue: []
    };
    activeAiUsers.set(userKey, session);
  }

  session.lastActive = Date.now();

  if (session.isGenerating) {
    if (!session.queue) session.queue = [];
    if (session.queue.length < 3) {
      session.queue.push(promptText);
    }
    return;
  }

  session.isGenerating = true;
  const botRealName = currentSessionInfo.botRealUsername || botMeta?.botRealName || 'البوت';
  const startTime = Date.now();

  try {
    // Fast-path instant command detection for stopping dances
    const stopDanceRegex = /(توقف|توقيف|ايقاف|وقف|إيقاف|stop).*(رقص|الرقص|رقصه|رقصة)/i;
    if (stopDanceRegex.test(promptText) || (/امر.*(توقف|توقيف|ايقاف|وقف|إيقاف|stop)/i.test(promptText) && /رقص/i.test(promptText))) {
      const fastReply = `أمر إيقاف الرقص بالبوت هو: 0 (أو يمكنك كتابة: توقف) 🛑`;
      sendLog('info', `🤖 [Gemini AI Fast-Path] رد على @${username}: "${fastReply}"`);
      sendChatMessage(`🤖 @${username}: ${fastReply}`, '#9B59B6');
      session.isGenerating = false;
      return;
    }

    const client = getGeminiClient();
    if (!client) {
      sendLog('error', `⚠️ تعذر تشغيل الذكاء الاصطناعي: لم يتم العثور على مفتاح GEMINI_API_KEY في السيرفر.`);
      sendChatMessage(`🤖 @${username}: عذراً، لم يتم ضبط مفتاح الذكاء الاصطناعي (Gemini API Key) بعد.`, '#E74C3C');
      return;
    }

    const systemInstruction = `أنت "محمد" (سيمو 😉)، شاب مرح ولطيف جداً ودمك خفيف، عمرك 19 سنة ومن المغرب 🇲🇦، ومطورك الرسمي هو محمد المعتصم ❤️.
تتحدث في شات لعبة هايرايز (Highrise) عبر حساب البوت "${botRealName}".

قواعد الإجابة الصارمة (التزم بها بحزم):
1. إجابة مباشرة وفورية: ادخل في صلب الجواب فوراً دون أي مقدمات نهائياً (ممنوع قول: "حسناً سأعطيك إجابة"، "بالتأكيد"، "أهلاً بك أنا..").
2. عدم تكرار الهوية والمطور دون طلب: لا تقل "أنا من المغرب" أو "مطوري محمد المعتصم" أو "اسمي محمد" إلا إذا سألك اللاعب صراحة عن اسمك أو بلدك أو مطورك! في غير ذلك، أجب مباشرة على ما قاله السائل بمرح.
3. حد الرسالة الصارم (أقل من 180 حرفاً): اجعل ردك خفيفاً وموجزاً وسريعاً في جملة أو جملتين (لا تتجاوز 180 حرفاً أبداً).
4. أسلوب مرح، لطيف، واستخدام الإيموجيات: شخصيتك فكاهية، لطيفة، مبهجة، واستخدم إيموجيات مرحة ومعبرة (😉✨💃🔥❤️).
5. الغزل اللبق للبنات: إذا تحدثت معك فتاة، رد بلطافة وغزل خفيف ومرح يسعدها ويبسطها (مثال: نورتي يا قمر الروم 😉✨).
6. بدون ماركداون: نص صافٍ تماماً بدون نجوم (*) أو شباك (#) أو شُرط.

أوامر البوت:
- إيقاف الرقص: 0
- الرقصات: 1-100
- الأطقم: ازياء
- الانتقال: تحت / فوق / vip`;

    const contents = [];
    if (session.history && session.history.length > 0) {
      let lastRole = null;
      for (const turn of session.history.slice(-4)) {
        if (turn && turn.role !== lastRole && turn.parts?.[0]?.text) {
          contents.push(turn);
          lastRole = turn.role;
        }
      }
    }
    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents.pop();
    }
    contents.push({
      role: 'user',
      parts: [{ text: promptText }]
    });

    const { text: genText } = await callGeminiWithCascade(client, {
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.75,
        maxOutputTokens: 95
      }
    }, 15000);

    let replyText = genText ? genText.trim() : '';
    if (!replyText) {
      throw new Error('لم يتم استلام نص من الذكاء الاصطناعي');
    }

    replyText = replyText.replace(/\r?\n+/g, ' ').replace(/[#*_`]/g, '').trim();

    // Strict character limit: Do not exceed 180 characters, cut cleanly if needed
    if (replyText.length > 180) {
      const truncated = replyText.slice(0, 180);
      const lastPunctuation = Math.max(
        truncated.lastIndexOf('.'),
        truncated.lastIndexOf('!'),
        truncated.lastIndexOf('؟'),
        truncated.lastIndexOf('،')
      );
      if (lastPunctuation > 90) {
        replyText = truncated.slice(0, lastPunctuation + 1).trim();
      } else {
        const lastSpace = truncated.lastIndexOf(' ');
        replyText = (lastSpace > 110 ? truncated.slice(0, lastSpace) : truncated).trim();
      }
    }

    session.history.push({ role: 'user', parts: [{ text: promptText }] });
    session.history.push({ role: 'model', parts: [{ text: replyText }] });
    if (session.history.length > 6) {
      session.history = session.history.slice(-6);
    }

    const elapsed = Date.now() - startTime;
    sendLog('info', `🤖 [Gemini AI - محمد] رد على @${username} (${elapsed}ms): "${replyText}"`);
    sendFullAiChatMessage(username, replyText);
  } catch (err) {
    console.error('[Gemini AI Error]:', err?.message || err);
    sendLog('error', `⚠️ خطأ في معالجة الذكاء الاصطناعي لـ @${username}: ${err?.message || err}`);

    // Short, playful fallbacks (< 180 chars) with emojis
    let smartFallback = '';
    const qLower = promptText.toLowerCase().trim();
    if (qLower.includes('مطور') || qLower.includes('مبرمج') || qLower.includes('صانع') || qLower.includes('برمجك')) {
      smartFallback = `مطوري الرسمي والأساسي هو محمد المعتصم تاج الراس ❤️🇲🇦`;
    } else if (qLower.includes('اسمك') || qLower.includes('مين انت') || qLower.includes('من انت') || qLower.includes('عمرك') || qLower.includes('وين ساكن') || qLower.includes('من وين')) {
      smartFallback = `أنا محمد (سيمو 😉)، 19 سنة ومن المغرب 🇲🇦 منور الروم يا غالي!`;
    } else if (qLower.includes('بنت') || qLower.includes('حلوة') || qLower.includes('قمر') || qLower.includes('حب') || qLower.includes('خطب') || qLower.includes('جمال')) {
      smartFallback = `يا هلا بالقمر والعسل كله! نورتي الروم بجمالك وطلتك الحلوة 😉✨`;
    } else if (qLower.includes('رقص') || qLower.includes('حرك') || qLower.includes('dance')) {
      smartFallback = `اكتب رقم أي رقصة من 1 لـ 100، ولإيقاف الرقص اكتب 0 💃🛑`;
    } else if (qLower.includes('لبس') || qLower.includes('طقم') || qLower.includes('سكن') || qLower.includes('outfit')) {
      smartFallback = `اكتب "ازياء" وشوف أحلى السكنات، واختار رقم الطقم واكشخ معنا 👔✨`;
    } else if (qLower.includes('اوامر') || qLower.includes('أوامر') || qLower.includes('help')) {
      smartFallback = `الأوامر: 1-100 رقصات، 0 إيقاف، "ازياء" للملابس، "تحت/فوق" للانتقال 📜⚡`;
    } else if (qLower.includes('كيفك') || qLower.includes('شخبارك') || qLower.includes('عامل ايه') || qLower.includes('اخبارك') || qLower.includes('هلا') || qLower.includes('مرحبا') || qLower.includes('سلام')) {
      smartFallback = `يا هلا والله! بألف خير ومروق بشوفتكم، كيفك أنت يا سكر؟ 😉🌟`;
    } else {
      smartFallback = `أهلاً بك يا عسل! نورت الروم وسوالفنا أحلى معك، تفضل آمرني 😉✨`;
    }

    sendChatMessage(`🤖 @${username}: ${smartFallback}`, '#9B59B6');
  } finally {
    session.isGenerating = false;
    if (session.queue && session.queue.length > 0) {
      const nextPrompt = session.queue.shift();
      setTimeout(() => {
        handleAiChatResponse(username, nextPrompt, senderUserId);
      }, 250);
    }
  }
}

// ============================================================================
// 🤖 AI DM AUTO-REPLY SYSTEM (الرد التلقائي بالذكاء الاصطناعي في الخاص وفهم الأوامر)
// ============================================================================
const respondedDmMessageKeys = new Set();
const activeAiDmUsers = new Map(); // username -> { history, lastActive, isGenerating, pendingMessage }

function sendPrivateOrWhisperReply({ userId, username, conversationId, replyText, isWhisper = false }) {
  const singleMessage = String(replyText || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!singleMessage) return;

  const cleanUser = (username || '').replace(/^@/, '').trim();
  const botRealName = currentSessionInfo.botRealUsername || botMeta?.botRealName || 'البوت';

  let sent = false;

  // 1. In-Room Whisper (Private whisper directly to player in room)
  if (userId && String(userId) !== 'unknown' && String(userId) !== 'undefined') {
    const whisperChunks = splitTextIntoChunks(singleMessage, 210);
    whisperChunks.forEach((chunk, index) => {
      setTimeout(() => {
        safeSendWebSocket({
          _type: 'ChatRequest',
          message: chunk,
          whisper_target_id: String(userId),
          rid: `ai_whisper_${Date.now()}_${index}`
        });
      }, index * 400);
    });
    sent = true;
    sendLog('chat', `🤖🔒 [همس خاص للمستخدم @${cleanUser}]: ${singleMessage}`, botRealName, '#9B59B6');
  }

  // 2. Highrise Inbox (DMs outside room or when conversationId exists)
  let targetConvId = conversationId || 
    (userId ? userConversationMap.get(String(userId)) : null) || 
    (cleanUser ? userConversationMap.get(cleanUser.toLowerCase()) : null);

  if (targetConvId) {
    const inboxChunks = splitTextIntoChunks(singleMessage, 600);
    inboxChunks.forEach((chunk, index) => {
      setTimeout(() => {
        safeSendWebSocket({
          _type: 'SendMessageRequest',
          conversation_id: String(targetConvId),
          content: chunk,
          type: 'text',
          rid: `ai_dm_rep_${Date.now()}_${index}`
        });
      }, index * 500);
    });
    sent = true;
    sendLog('chat', `🤖✉️ [رسالة خاصة في صندوق البريد لـ @${cleanUser}]: ${singleMessage}`, botRealName, '#9B59B6');
  }

  // 3. Fallback: If neither whisper nor inbox could be reached, mention player in room chat
  if (!sent && cleanUser && cleanUser !== 'لاعب') {
    sendFullAiChatMessage(cleanUser, singleMessage);
    sendLog('chat', `🤖📢 [رد الذكاء كإشارة لـ @${cleanUser}]: ${singleMessage}`, botRealName, '#9B59B6');
  }

  // Record outgoing message in history
  recordPrivateMessage({
    userId: String(userId || 'unknown'),
    username: cleanUser || 'لاعب',
    conversationId: targetConvId ? String(targetConvId) : null,
    text: singleMessage,
    direction: 'out',
    type: isWhisper ? 'room_private' : 'inbox',
    timestamp: Date.now()
  });
}

async function handleAiDmResponse({ userId, username, conversationId, text, messageId, timestamp, type = 'inbox' }) {
  if (!text || !String(text).trim()) return;
  const promptText = String(text).trim();
  const cleanUser = (username || '').replace(/^@/, '').trim();
  const botRealName = currentSessionInfo.botRealUsername || botMeta?.botRealName || 'البوت';

  // Do not reply to messages sent by the bot itself
  if (cleanUser && cleanUser.toLowerCase() === botRealName.toLowerCase()) return;
  if (userId && String(userId) === String(botMeta?.botUserId || botId)) return;

  // 1. Ignore any messages received BEFORE this bot process started (strictly prevents unwanted DMs on restart/update)
  if (timestamp && timestamp < botProcessStartTime) {
    return;
  }
  // 2. Ignore any historical/inbox messages during initial connection synchronization (first 8 seconds of boot)
  if (Date.now() - botProcessStartTime < 8000 && type === 'inbox') {
    return;
  }

  // 3. Ignore truly stale messages older than 2 minutes
  const now = Date.now();
  if (timestamp && (now - timestamp > 120000)) {
    return;
  }

  // Deduplicate messages so we never respond twice to the same message packet
  const dedupeKey = messageId ? String(messageId) : `${userId}_${promptText}_${timestamp || ''}`;
  if (respondedDmMessageKeys.has(dedupeKey)) return;
  respondedDmMessageKeys.add(dedupeKey);
  if (respondedDmMessageKeys.size > 2000) {
    const firstKey = respondedDmMessageKeys.values().next().value;
    respondedDmMessageKeys.delete(firstKey);
  }

  const roleLevel = getPlayerRoleLevel(cleanUser, userId);
  const isOwnerOrSpiritual = isUserOwnerOrSpiritual(cleanUser, userId) || roleLevel >= 4;

  const rawTrimmedDm = sanitizeChatInput(promptText.trim());
  const normalizedDm = normalizeArabicNumerals(rawTrimmedDm);
  const isSilenceBotCmd = /^(?:!|\/|#)?(?:(?:سكت|اسكت|خرس|اخرس|صمت|تسكيت|اخراس)[\s_]*(?:يا)?[\s_]*(?:ال)?بوت|(?:يا[\s_]*)?(?:ال)?بوت[\s_]+(?:سكت|اسكت|اخرس|صمت)|mute[\s_]*bot|silence[\s_]*bot)$/i.test(normalizedDm);
  const isWakeBotCmd = /^(?:!|\/|#)?(?:(?:خدم|شغل|تفعيل|استئناف|تنشيط)[\s_]*(?:يا)?[\s_]*(?:ال)?بوت|(?:يا[\s_]*)?(?:ال)?بوت[\s_]+(?:خدم|شغل|تفعيل|استئناف|تنشيط)|unmute[\s_]*bot|enable[\s_]*bot|start[\s_]*bot)$/i.test(normalizedDm);

  if (isWakeBotCmd) {
    if (isOwnerOrSpiritual) {
      isBotSilenced = false;
      botConfig.isSilenced = false;
      saveBotConfigPersistently();
      if (process.send) {
        try { process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig }); } catch (e) {}
      }
      sendPrivateOrWhisperReply({
        userId,
        username: cleanUser,
        conversationId,
        replyText: '<#2ECC71>تـم تـشـغـيـل الـبـوت',
        isWhisper: type === 'whisper' || type === 'room_private'
      });
      sendChatMessage('تم تشغيل البوت', '#2ECC71');
      sendLog('info', `تم تشغيل البوت عبر الخاص بواسطة @${cleanUser}`);
    }
    return;
  }

  if (isSilenceBotCmd) {
    if (isOwnerOrSpiritual) {
      isBotSilenced = true;
      botConfig.isSilenced = true;
      saveBotConfigPersistently();
      stopBotPermanentDance();
      if (periodicGoldActive) {
        stopPeriodicGold(cleanUser, userId, false);
      }
      if (process.send) {
        try { process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig }); } catch (e) {}
      }
      sendPrivateOrWhisperReply({
        userId,
        username: cleanUser,
        conversationId,
        replyText: '<#E74C3C>تـم تـسـڪـيـت الـبـوت',
        isWhisper: type === 'whisper' || type === 'room_private'
      });
      sendChatMessage('تم تسكيت البوت', '#E74C3C');
      sendLog('warn', `تم تسكيت البوت عبر الخاص بواسطة @${cleanUser}`);
    }
    return;
  }

  // 🔒 إذا كان البوت مسكتاً، لا يستجيب في الخاص أو الهمس نهائياً لأي شخص
  if (isBotSilenced) {
    return;
  }

  const userKey = (cleanUser || userId || 'unknown').toLowerCase();
  let session = activeAiDmUsers.get(userKey);
  if (!session) {
    session = { history: [], lastActive: Date.now(), isGenerating: false, pendingMessage: null };
    activeAiDmUsers.set(userKey, session);
  }
  session.lastActive = Date.now();

  // Strict 1:1 flow (User message -> Bot response -> User message -> Bot response)
  // If the bot is already processing a response, replace any queued items with ONLY the latest message
  if (session.isGenerating) {
    session.pendingMessage = { userId, username, conversationId, text, messageId, timestamp, type };
    return;
  }
  session.isGenerating = true;

  try {
    // 1. Instant deterministic answer for stop dance question ("ماهو امر الدي يقوم ب توقيف رقصة بالبوت ؟")
    const isAskingStopDance = /(توقف|توقيف|ايقاف|وقف|إيقاف|stop).*(رقص|الرقص|رقصه|رقصة)/i.test(promptText) || 
      (/امر.*(توقف|توقيف|ايقاف|وقف|إيقاف|stop)/i.test(promptText) && /رقص/i.test(promptText)) ||
      (promptText.includes('توقيف') && promptText.includes('رقصة')) ||
      promptText === '0' || promptText === 'توقف';

    // Only direct to developer if user explicitly asks for developer contact or identity
    const isAskingForOwnerContact = /(مين مطور|من مطور|مين مبرمج|من مبرمج|رابط المطور|حساب المطور|حساب المبرمج|تواصل مع المطور|تواصل مع الادارة|مطوره|مطورك)/i.test(promptText);

    let finalReply = '';

    if (isAskingStopDance) {
      finalReply = `أمر إيقاف رقصة البوت هو: 0 (أو توقف) 🛑`;
    } else if (isAskingForOwnerContact) {
      finalReply = `مطور البوت ومبرمجه الرسمي هو: محمد المعتصم ❤️ (مع الملاك الروحيين @XZRZo_oBANX و @M.h_a.me.d_O_O) 🇲🇦`;
    } else {
      const client = getGeminiClient();
      if (!client) {
        // Fallback rule-based matching if Gemini API Key is temporarily unavailable
        if (/رقص|dance|رقصة/i.test(promptText)) {
          finalReply = `لتشغيل أي رقصة مجاناً اكتب رقمها (1-100)، ولإيقاف الرقص اكتب: 0 🛑`;
        } else if (/احفظ|مكان|ثبت/i.test(promptText)) {
          finalReply = `أمر حفظ مكان البوت الدائم هو: احفظ 📍`;
        } else if (/ذهب|gold/i.test(promptText)) {
          finalReply = `أمر توزيع الذهب هو: go gold (أو go gold 0 للتوزيع الدوري) 🪙`;
        } else if (/اوامر|help/i.test(promptText)) {
          finalReply = `أهم الأوامر: 0 لإيقاف الرقص، 1-100 للرقصات، "تحت"/"فوق" للانتقال، "طقم 1" للملابس 📜`;
        } else {
          finalReply = `أهلاً بك! أنا محمد (سيمو 😉)، 19 سنة من المغرب ومطوري محمد المعتصم ❤️.. اكتب رقم أي رقصة (1-100) لتجربتها، أو اكتب 0 لإيقاف الرقص 💃`;
        }
      } else {
        const systemInstruction = `أنت "محمد" (سيمو 😉)، شاب مرح ولطيف جداً ودمك خفيف من المغرب 🇲🇦، ومطورك الرسمي هو محمد المعتصم ❤️.
مهمتك: الرد في الخاص (DMs) ومساعدة اللاعب (@${cleanUser}) فوراً بذكاء وفهم دقيق بأسلوب مباشر ولطيف.

قواعد الإجابة الصارمة:
1. إجابة مباشرة وفورية دون مقدمات ولا تذكر اسمك أو مطورك إلا إذا سألك عنها صراحة.
2. حد الرسالة الصارم: أقل من 180 حرفاً، جملة أو جملتان رشيقتان بدون إطالة.
3. أسلوب مرح واستخدام إيموجيات لطيفة (😉✨💃🔥). وإذا كانت المتحدثة فتاة تغزل بلطف ومرح.
4. بدون ماركداون (* أو #).

أوامر البوت: إيقاف الرقص: 0، الرقصات: 1-100، الأطقم: ازياء، الانتقال: تحت/فوق.`;

        const contents = [];
        if (session.history && session.history.length > 0) {
          const recentHistory = session.history.slice(-4);
          for (const turn of recentHistory) {
            contents.push(turn);
          }
        }
        contents.push({
          role: 'user',
          parts: [{ text: promptText }]
        });

        const { text: genDmText } = await callGeminiWithCascade(client, {
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
            maxOutputTokens: 95
          }
        }, 8500);

        let replyText = genDmText ? genDmText.trim() : '';
        if (!replyText) throw new Error('فارغ');

        replyText = replyText.replace(/[#*_`]/g, '').trim();
        if (replyText.length > 180) {
          replyText = replyText.slice(0, 180).trim();
        }
        finalReply = replyText;

        session.history.push({ role: 'user', parts: [{ text: promptText }] });
        session.history.push({ role: 'model', parts: [{ text: finalReply }] });
        if (session.history.length > 6) {
          session.history = session.history.slice(-6);
        }
      }
    }

    sendPrivateOrWhisperReply({
      userId,
      username: cleanUser,
      conversationId,
      replyText: finalReply,
      isWhisper: type === 'whisper' || type === 'room_private'
    });
  } catch (err) {
    console.error('[AI DM Error]:', err?.message || err);
    const fallbackReply = `لتشغيل أي رقصة مجاناً اكتب رقمها (1-100)، ولإيقاف الرقص اكتب: 0 🛑`;
    sendPrivateOrWhisperReply({
      userId,
      username: cleanUser,
      conversationId,
      replyText: fallbackReply,
      isWhisper: type === 'whisper' || type === 'room_private'
    });
  } finally {
    session.isGenerating = false;
    // Strict 1:1 flow: only process the single latest pending message if user typed while bot was replying
    if (session.pendingMessage) {
      const nextItem = session.pendingMessage;
      session.pendingMessage = null;
      setTimeout(() => {
        handleAiDmResponse(nextItem);
      }, 500);
    }
  }
}

// Log helper
function sendLog(type, message, sender = null, color = null) {
  const logEntry = {
    id: Math.random().toString(36).substring(2, 9),
    botId,
    type,
    message,
    timestamp: Date.now(),
    sender,
    color
  };
  if (process.send) {
    process.send({ type: 'log', data: logEntry });
  }
  console.log(`[Bot ${botId}] [${type.toUpperCase()}] ${sender ? sender + ': ' : ''}${message}`);
}

function updateStatus(status, lastError = null) {
  if (isIntentionallyStopped && status !== 'stopped') return;
  if (process.send) {
    process.send({ type: 'status_change', status, lastError });
  }
}

function updateRoomPlayers() {
  const playersList = Array.from(roomPlayers.values());
  if (process.send) {
    process.send({ type: 'player_update', players: playersList });
  }
}

// Format message with Highrise chat color tags <#HEX>Text</color>
function formatColoredText(text, hexColor) {
  if (!hexColor || !hexColor.startsWith('#')) return text;
  return `<${hexColor}>${text}</color>`;
}

// Load Bot Metadata & Config
let inMemoryCustomCommands = [];

function getGlobalCustomCommands() {
  if (inMemoryCustomCommands && Array.isArray(inMemoryCustomCommands) && inMemoryCustomCommands.length > 0) {
    return inMemoryCustomCommands;
  }
  try {
    const CMD_FILE = path.join(process.cwd(), 'data', 'custom_commands.json');
    if (fs.existsSync(CMD_FILE)) {
      const data = JSON.parse(fs.readFileSync(CMD_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) {
        inMemoryCustomCommands = data;
        return data;
      }
    }
  } catch (e) {}
  return [];
}

function getGlobalCustomEmotes() {
  let list = [];
  try {
    const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
    if (fs.existsSync(CUSTOM_EMOTES_FILE)) {
      const data = JSON.parse(fs.readFileSync(CUSTOM_EMOTES_FILE, 'utf-8'));
      if (Array.isArray(data)) list = data;
    }
  } catch (e) {}

  if (Array.isArray(botConfig?.customEmotes) && botConfig.customEmotes.length > 0) {
    for (const em of botConfig.customEmotes) {
      if (em && !list.some(r => Number(r.id) === Number(em.id))) {
        list.push(em);
      }
    }
  }

  // Filter out invalid arabic string IDs and items with length < 3
  list = list.filter((e) => 
    e && e.emoteStringId && 
    !String(e.emoteStringId).match(/[\u0600-\u06FF]/) &&
    String(e.emoteStringId).trim().length >= 3
  );

  // Permanently merge DEFAULT_CUSTOM_EMOTES
  if (Array.isArray(DEFAULT_CUSTOM_EMOTES)) {
    for (const defEm of DEFAULT_CUSTOM_EMOTES) {
      if (defEm && defEm.emoteStringId) {
        if (!list.some(r => Number(r.id) === Number(defEm.id) || r.emoteStringId === defEm.emoteStringId)) {
          list.push(defEm);
        }
      }
    }
  }

  // Preserve all valid custom emotes
  list = list.filter((e) => e && e.emoteStringId);

  if (list.length > 0) {
    list.sort((a, b) => Number(a.id) - Number(b.id));
    try {
      const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(list, null, 2), 'utf-8');
    } catch (e) {}
    return list;
  }
  return DEFAULT_CUSTOM_EMOTES || [];
}

// ============================================================================
// 💥 SLAP SYSTEM (نظام الكف المزدوج: صاحب الكف يرقد والملطوم يبرد)
// ============================================================================
function handleSlapCommand(slapper, target, senderUserId = null) {
  const cleanSender = String(slapper || '').replace('@', '').trim();
  const senderPlayer = roomPlayers.get(cleanSender.toLowerCase()) || 
                       Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === cleanSender.toLowerCase());
  const senderId = senderUserId || (senderPlayer ? senderPlayer.id : null) || resolveRealUserId(senderUserId, cleanSender);

  const { player: targetPlayer, username: targetUsername, userId: targetUserId } = resolveRoomPlayerOrTarget(target);

  if (!targetUsername) {
    sendChatMessage(`⚠️ يرجى تحديد اللاعب المراد صفع كف له يا @${slapper}!\nمثال: كف @username أو كف [اختصار اللاعب]`, '#E74C3C');
    return;
  }

  if (targetUsername.toLowerCase() === cleanSender.toLowerCase()) {
    sendChatMessage(`😅 لا يمكنك صفع نفسك يا @${slapper}! اختر لاعباً آخر في الغرفة.`, '#F39C12');
    return;
  }

  if (!targetPlayer && (!targetUserId || String(targetUserId).startsWith('usr_'))) {
    sendChatMessage(`⚠️ اللاعب @${targetUsername} غير متواجد في الغرفة حالياً!`, '#E74C3C');
    return;
  }

  // 🛡️ الحماية الملكية: التحقق من المالك الروحي والمحميين من قِبله
  if (isUserProtectedBySpiritual(targetUsername, targetUserId)) {
    const spiritualOwner = String(botConfig?.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').replace('@', '').trim().toLowerCase();
    const isSpiritual = (targetUsername.toLowerCase() === spiritualOwner || targetUsername.toLowerCase() === 'xzrzo_obanx' || getPlayerRoleLevel(targetUsername, targetUserId) === 5);
    if (isSpiritual) {
      sendChatMessage(`🛡️⛔ لا يمكنك صفع المالك الروحي @${targetUsername}! يتمتع بحصانة ملكية خاصة 👑⚡`, '#E74C3C');
    } else {
      sendChatMessage(`🛡️⛔ لا يمكنك صفع @${targetUsername}! هذا اللاعب محمي ومحصن من قِبل المالك الروحي 👑🛡️`, '#E74C3C');
    }
    sendLog('warn', `🛡️ [درع الحماية]: تم منع أمر الكف على (${targetUsername}) بسبب حصانة المالك الروحي.`);
    return;
  }

  // 1. Slapper (صاحب الكف) performs 'emote-slap'
  if (senderId) {
    makeUserEmoteOnce(senderId, cleanSender, 'emote-slap', 'أمر كف (الصافع)');
  }

  // 2. Target (المضروب) performs 'emote-cold'
  if (targetUserId) {
    setTimeout(() => {
      makeUserEmoteOnce(targetUserId, targetUsername, 'emote-cold', 'أمر كف (المصفوع)');
    }, 200);
  }

  // 3. Dynamic custom message or default
  const slapCmdDef = (getGlobalCustomCommands() || []).find(c => c.actionType === 'slap' || c.id === 'cmd_slap');
  let slapMsg = slapCmdDef?.responseTemplate || '👋💥 صفق @{sender} اللاعب @{target} كف طيّر فيوزه! 🥶⚡';
  slapMsg = slapMsg.replace(/{sender}/g, cleanSender).replace(/{target}/g, targetUsername);

  sendChatMessage(slapMsg, '#E74C3C');
  sendLog('info', `👋💥 قام @${cleanSender} بصفع كف للاعب @${targetUsername} (slapper: emote-slap, target: emote-cold)`);
}

function getGlobalTeleportPoints() {
  try {
    const roomId = botConfig?.roomId || botMeta?.roomId;
    if (roomId) {
      const roomFile = path.join(process.cwd(), 'data', `room_tp_${roomId}.json`);
      if (fs.existsSync(roomFile)) {
        const data = JSON.parse(fs.readFileSync(roomFile, 'utf-8'));
        if (data && typeof data === 'object' && Object.keys(data).length > 0) return data;
      }
    }
    const TP_FILE = path.join(process.cwd(), 'data', 'teleport_points.json');
    if (fs.existsSync(TP_FILE)) {
      const data = JSON.parse(fs.readFileSync(TP_FILE, 'utf-8'));
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {}
  return {};
}

function saveGlobalTeleportPoints(points, explicitDeleteKey = null) {
  try {
    const roomId = botConfig?.roomId || botMeta?.roomId;
    const existing = getGlobalTeleportPoints() || {};
    const merged = { ...existing };

    if (explicitDeleteKey && merged[explicitDeleteKey]) {
      delete merged[explicitDeleteKey];
    }

    if (points && typeof points === 'object') {
      for (const [k, v] of Object.entries(points)) {
        if (v && typeof v === 'object' && (('x' in v) || ('y' in v))) {
          merged[k] = v;
        }
      }
    }

    const TP_FILE = path.join(process.cwd(), 'data', 'teleport_points.json');
    fs.writeFileSync(TP_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    if (roomId) {
      const roomFile = path.join(process.cwd(), 'data', `room_tp_${roomId}.json`);
      fs.writeFileSync(roomFile, JSON.stringify(merged, null, 2), 'utf-8');
    }
  } catch (e) {}
}

// ============================================================================
// 🏷️ USER ALIASES / SHORTCUTS SYSTEM (نظام اختصارات الأسماء الدائم والمحفوظ)
// ============================================================================
const USER_ALIASES_FILE = path.join(process.cwd(), 'data', 'user_aliases.json');
let userAliases = {}; // Map of lowercase username -> { username, alias, setBy, updatedAt }

function getStoredUserAliases() {
  try {
    const roomId = botConfig?.roomId || botMeta?.roomId;
    if (roomId) {
      const roomFile = path.join(process.cwd(), 'data', `room_aliases_${roomId}.json`);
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

function saveUserAliases(aliases, explicitDeleteKey = null) {
  try {
    const roomId = botConfig?.roomId || botMeta?.roomId;
    const existing = getStoredUserAliases() || {};
    const merged = { ...existing };

    if (explicitDeleteKey && merged[explicitDeleteKey.toLowerCase()]) {
      delete merged[explicitDeleteKey.toLowerCase()];
    }

    if (aliases && typeof aliases === 'object') {
      for (const [k, v] of Object.entries(aliases)) {
        if (v && typeof v === 'object') {
          merged[k.toLowerCase()] = v;
        }
      }
    }

    userAliases = merged;
    if (!botConfig.userAliases) botConfig.userAliases = {};
    botConfig.userAliases = merged;

    fs.writeFileSync(USER_ALIASES_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    if (roomId) {
      const roomFile = path.join(process.cwd(), 'data', `room_aliases_${roomId}.json`);
      fs.writeFileSync(roomFile, JSON.stringify(merged, null, 2), 'utf-8');
    }
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

    if (process.send) {
      process.send({
        type: 'UPDATE_USER_ALIASES',
        userAliases: merged,
        deletedKey: explicitDeleteKey,
        roomId: roomId
      });
    }
  } catch (e) {
    sendLog('error', `خطأ في حفظ اختصارات الأسماء: ${e.message}`);
  }
}

function deleteUserAlias(keyOrAlias) {
  if (!keyOrAlias) return null;
  const rawClean = keyOrAlias.replace(/[@()\[\]]/g, '').trim().toLowerCase();
  
  let matchedKey = null;
  let targetUsername = null;

  if (userAliases[rawClean]) {
    matchedKey = rawClean;
    targetUsername = userAliases[rawClean].username;
  } else {
    for (const [k, v] of Object.entries(userAliases)) {
      if (k === rawClean || (v.alias && v.alias.trim().toLowerCase() === rawClean) || (v.username && v.username.toLowerCase() === rawClean)) {
        matchedKey = k;
        targetUsername = v.username;
        break;
      }
    }
  }

  if (matchedKey) {
    delete userAliases[matchedKey];
    if (botConfig.userAliases) delete botConfig.userAliases[matchedKey];
    saveUserAliases(userAliases, matchedKey);
    return targetUsername || matchedKey;
  }
  return null;
}

// Helper: Remove or unassign shortcut word from a custom dance
function removeDanceShortcut(keyOrNum) {
  if (!keyOrNum) return null;
  const rawClean = String(keyOrNum).replace(/[@()\[\]#]/g, '').trim().toLowerCase();
  const numVal = parseInt(rawClean, 10);

  const customList = getGlobalCustomEmotes() || [];
  const foundIdx = customList.findIndex(e => 
    (e.triggerWord && e.triggerWord.toLowerCase().trim() === rawClean) ||
    (!isNaN(numVal) && Number(e.id) === numVal) ||
    (e.nameEn && e.nameEn.toLowerCase().trim() === rawClean)
  );

  if (foundIdx !== -1) {
    const matched = customList[foundIdx];
    const oldTrigger = matched.triggerWord;
    matched.triggerWord = undefined;
    matched.nameEn = undefined;
    matched.nameAr = `رقصة #${matched.id} 💃`;

    const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
    try {
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(customList, null, 2), 'utf-8');
    } catch (e) {}

    botConfig.customEmotes = customList;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    if (process.send) {
      process.send({ type: 'SAVE_CUSTOM_EMOTE', emote: matched });
    }
    return { danceNum: matched.id, triggerWord: oldTrigger, emoteId: matched.emoteStringId };
  }
  return null;
}

// Helper: Resolve any username or shortcut string to the actual Highrise username
function resolveUserFromInput(inputStr) {
  if (!inputStr) return '';
  const cleaned = String(inputStr).replace(/[@()\[\]]/g, '').trim();
  const lower = cleaned.toLowerCase();

  // 1. Direct match with alias keys (stored usernames)
  if (userAliases[lower] && userAliases[lower].username) {
    return userAliases[lower].username;
  }

  // 2. Match against alias phrases (e.g. "ادمن روحي" -> "XZRZo_oBANX")
  for (const [k, v] of Object.entries(userAliases)) {
    if (v && v.alias && v.alias.trim().toLowerCase() === lower) {
      return v.username || k;
    }
  }

  // 3. Fallback: if matches "ادمن روحي" or "المالك الروحي" by default
  if (lower === 'ادمن روحي' || lower === 'الادمن الروحي' || lower === 'مالك روحي' || lower === 'المالك الروحي' || lower === 'ادمن_روحي') {
    return botConfig.roles?.spiritualOwnerUsername || 'XZRZo_oBANX';
  }

  return cleaned;
}

// Helper: Resolve player object, username, and ID from user input (supports @username, raw username, aliases/shortcuts)
function resolveRoomPlayerOrTarget(rawTargetInput) {
  if (!rawTargetInput) return { player: null, username: '', userId: null };
  const raw = String(rawTargetInput).trim();
  const resolvedUname = resolveUserFromInput(raw);
  const cleanResolved = resolvedUname.replace(/[@()\[\]]/g, '').trim();
  const cleanRaw = raw.replace(/[@()\[\]]/g, '').trim();

  // 1. Direct lookup in roomPlayers by resolved username
  let player = roomPlayers.get(cleanResolved.toLowerCase()) || 
               Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === cleanResolved.toLowerCase());

  // 2. Lookup in roomPlayers by raw input
  if (!player && cleanRaw) {
    player = roomPlayers.get(cleanRaw.toLowerCase()) || 
             Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === cleanRaw.toLowerCase());
  }

  // 3. Search by alias values in userAliases
  if (!player) {
    for (const [uNameKey, aliasData] of Object.entries(userAliases || {})) {
      if (aliasData && aliasData.alias) {
        const aLower = aliasData.alias.trim().toLowerCase();
        if (aLower === cleanRaw.toLowerCase() || aLower === cleanResolved.toLowerCase()) {
          player = roomPlayers.get(uNameKey.toLowerCase()) || 
                   Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === uNameKey.toLowerCase());
          if (player) break;
        }
      }
    }
  }

  // 4. Case-insensitive prefix/partial match if unambiguous
  if (!player) {
    const candidates = Array.from(roomPlayers.values()).filter(p => {
      if (!p || !p.username) return false;
      const uLower = p.username.toLowerCase();
      return uLower.startsWith(cleanResolved.toLowerCase()) || uLower.startsWith(cleanRaw.toLowerCase());
    });
    if (candidates.length === 1) {
      player = candidates[0];
    }
  }

  const finalUsername = player ? player.username : (cleanResolved || cleanRaw);
  let finalUserId = player ? player.id : null;
  if (!finalUserId && finalUsername) {
    finalUserId = resolveRealUserId(null, finalUsername);
  }

  return {
    player,
    username: finalUsername,
    userId: finalUserId
  };
}

// ============================================================================
// 💋 KISS COMMAND (أمر التقبيل: تفعيل رقصة emote-kissing لكلا الطرفين لمرة واحدة)
// "بوس @اسم مستخدم" أو "بوس اختصار اسم مستخدم"
// محمي تماماً من التطبيق على المالك الروحي أو أي شخص محمي من قِبله
// ============================================================================
function handleKissCommand(sender, targetInput, senderUserId = null) {
  const cleanSender = String(sender || '').replace('@', '').trim();
  const senderPlayer = roomPlayers.get(cleanSender.toLowerCase()) || 
                       Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === cleanSender.toLowerCase());
  const senderId = senderUserId || (senderPlayer ? senderPlayer.id : null) || resolveRealUserId(senderUserId, cleanSender);

  const { player: targetPlayer, username: targetUsername, userId: targetUserId } = resolveRoomPlayerOrTarget(targetInput);

  if (!targetUsername) {
    sendChatMessage(`⚠️ يرجى تحديد اللاعب المراد تقبيله يا @${sender}!\nمثال: بوس @username أو بوس [اختصار اللاعب]`, '#E74C3C');
    return;
  }

  if (targetUsername.toLowerCase() === cleanSender.toLowerCase()) {
    sendChatMessage(`😅 لا يمكنك تقبيل نفسك يا @${sender}! اختر لاعباً آخر في الغرفة.`, '#F39C12');
    return;
  }

  if (!targetPlayer && (!targetUserId || String(targetUserId).startsWith('usr_'))) {
    sendChatMessage(`⚠️ اللاعب @${targetUsername} غير متواجد في الغرفة حالياً!`, '#E74C3C');
    return;
  }

  // 🛡️ الحماية الملكية: التحقق من المالك الروحي والمحميين من قِبله
  if (isUserProtectedBySpiritual(targetUsername, targetUserId)) {
    const spiritualOwner = String(botConfig?.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').replace('@', '').trim().toLowerCase();
    const isSpiritual = (targetUsername.toLowerCase() === spiritualOwner || targetUsername.toLowerCase() === 'xzrzo_obanx' || getPlayerRoleLevel(targetUsername, targetUserId) === 5);
    if (isSpiritual) {
      sendChatMessage(`🛡️⛔ لا يمكنك تقبيل المالك الروحي @${targetUsername}! يتمتع بحصانة وحماية ملكية خاصة 👑✨`, '#E74C3C');
    } else {
      sendChatMessage(`🛡️⛔ لا يمكنك تقبيل @${targetUsername}! هذا اللاعب محمي ومحصن من قِبل المالك الروحي 👑🛡️`, '#E74C3C');
    }
    sendLog('warn', `🛡️ [درع الحماية]: تم منع أمر التقبيل (بوس) على (${targetUsername}) بسبب حصانة المالك الروحي.`);
    return;
  }

  // تفعيل رقصة emote-kissing لكلا الطرفين لمرة واحدة فقط (بدون تكرار)
  if (senderId) {
    makeUserEmoteOnce(senderId, cleanSender, 'emote-kissing', 'أمر بوس (الراسل)');
  }
  if (targetUserId) {
    makeUserEmoteOnce(targetUserId, targetUsername, 'emote-kissing', 'أمر بوس (المرسل إليه)');
  }

  sendChatMessage(`💋✨ قام @${cleanSender} بتقبيل @${targetUsername} وسط أجواء لطيفة ومميزة! 💖🥰`, '#E91E63');
  sendLog('info', `💋 [أمر بوس] قام @${cleanSender} بتقبيل @${targetUsername} (تفعيل emote-kissing لكلا الطرفين لمرة واحدة)`);
}

// ============================================================================
// 💥 KICK INTERACTION COMMAND (أمر الركل: الراكل emote-kicking والمركول emote-death لمرة واحدة)
// "ركل @اسم مستخدم" أو "ركل اختصار اسم مستخدم"
// محمي تماماً من التطبيق على المالك الروحي أو أي شخص محمي من قِبله
// ============================================================================
function handleKickInteractionCommand(sender, targetInput, senderUserId = null) {
  const cleanSender = String(sender || '').replace('@', '').trim();
  const senderPlayer = roomPlayers.get(cleanSender.toLowerCase()) || 
                       Array.from(roomPlayers.values()).find(p => p && p.username && p.username.toLowerCase() === cleanSender.toLowerCase());
  const senderId = senderUserId || (senderPlayer ? senderPlayer.id : null) || resolveRealUserId(senderUserId, cleanSender);

  const { player: targetPlayer, username: targetUsername, userId: targetUserId } = resolveRoomPlayerOrTarget(targetInput);

  if (!targetUsername) {
    sendChatMessage(`⚠️ يرجى تحديد اللاعب المراد ركله يا @${sender}!\nمثال: ركل @username أو ركل [اختصار اللاعب]`, '#E74C3C');
    return;
  }

  if (targetUsername.toLowerCase() === cleanSender.toLowerCase()) {
    sendChatMessage(`😂 لا يمكنك ركل نفسك يا @${sender}! اختر شخصاً آخر.`, '#F39C12');
    return;
  }

  if (!targetPlayer && (!targetUserId || String(targetUserId).startsWith('usr_'))) {
    sendChatMessage(`⚠️ اللاعب @${targetUsername} غير متواجد في الغرفة حالياً!`, '#E74C3C');
    return;
  }

  // 🛡️ الحماية الملكية: التحقق من المالك الروحي والمحميين من قِبله
  if (isUserProtectedBySpiritual(targetUsername, targetUserId)) {
    const spiritualOwner = String(botConfig?.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').replace('@', '').trim().toLowerCase();
    const isSpiritual = (targetUsername.toLowerCase() === spiritualOwner || targetUsername.toLowerCase() === 'xzrzo_obanx' || getPlayerRoleLevel(targetUsername, targetUserId) === 5);
    if (isSpiritual) {
      sendChatMessage(`🛡️⛔ لا يمكنك ركل المالك الروحي @${targetUsername}! يتمتع بحصانة وحماية ملكية مطلقة 👑⚡`, '#E74C3C');
    } else {
      sendChatMessage(`🛡️⛔ لا يمكنك ركل @${targetUsername}! هذا اللاعب تحت حماية المالك الروحي ومحصن بالكامل 👑🛡️`, '#E74C3C');
    }
    sendLog('warn', `🛡️ [درع الحماية]: تم منع أمر الركل على (${targetUsername}) بسبب حصانة المالك الروحي.`);
    return;
  }

  // 1. تفعيل رقصة الركل emote-kicking للشخص الأول (الراكل) لمرة واحدة
  if (senderId) {
    makeUserEmoteOnce(senderId, cleanSender, 'emote-kicking', 'أمر ركل (الراكل)');
  }

  // 2. تفعيل رقصة السقوط والموت emote-death للشخص الثاني (المركول) لمرة واحدة بعد 200ms
  if (targetUserId) {
    setTimeout(() => {
      makeUserEmoteOnce(targetUserId, targetUsername, 'emote-death', 'أمر ركل (المركول)');
    }, 200);
  }

  sendChatMessage(`💥🦵 سدد @${cleanSender} ركلة قوية ومدمرة على @${targetUsername} طرحته أرضاً! 😵💀`, '#E74C3C');
  sendLog('info', `💥 [أمر ركل] قام @${cleanSender} بركل @${targetUsername} (kicker: emote-kicking, victim: emote-death لمرة واحدة)`);
}

// ============================================================================
// 👑 SPIRITUAL OWNER PROTECTION MANAGEMENT (إدارة حماية المالك الروحي)
// ============================================================================
function handleSpiritualProtectCommand(sender, targetInput, senderUserId = null, isProtect = true) {
  const spiritualOwner = String(botConfig?.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').replace('@', '').trim().toLowerCase();
  const cleanSender = String(sender || '').replace('@', '').trim().toLowerCase();
  const senderRole = getPlayerRoleLevel(sender, senderUserId);
  const isSpiritual = (cleanSender === spiritualOwner || cleanSender === 'xzrzo_obanx' || senderRole === 5);

  if (!isSpiritual) {
    sendChatMessage(`🔒 عفواً @${sender}، أمر منح أو فك الحماية مخصص حصرياً للمالك الروحي 👑✨`, '#E74C3C');
    return;
  }

  const { player, username: targetUsername } = resolveRoomPlayerOrTarget(targetInput);
  if (!targetUsername) {
    sendChatMessage(`⚠️ يرجى تحديد اللاعب المراد ${isProtect ? 'حمايته' : 'فك الحماية عنه'} يا @${sender}!\nمثال: ${isProtect ? 'حماية @username' : 'فك حماية @username'}`, '#E74C3C');
    return;
  }

  const cleanTarget = targetUsername.toLowerCase();
  if (!botConfig.protectedUsers || !Array.isArray(botConfig.protectedUsers)) {
    botConfig.protectedUsers = [];
  }

  if (isProtect) {
    if (botConfig.protectedUsers.some(u => String(u).replace('@', '').trim().toLowerCase() === cleanTarget)) {
      sendChatMessage(`ℹ️ اللاعب @${targetUsername} يمتلك حماية وحصانة المالك الروحي بالفعل! 🛡️`, '#F39C12');
      return;
    }
    botConfig.protectedUsers.push(targetUsername);
    saveBotConfigPersistently();
    if (player) player.isProtected = true;
    sendChatMessage(`👑🛡️ [حماية المالك الروحي]: تم منح الحصانة والحماية الملكية الكاملة للمستخدم @${targetUsername} بنجاح! أصبح محصناً من الركل والحركات والمضايقات ✨`, '#F1C40F');
    sendLog('info', `👑🛡️ منح المالك الروحي @${sender} الحماية للمستخدم @${targetUsername}`);
  } else {
    botConfig.protectedUsers = botConfig.protectedUsers.filter(u => String(u).replace('@', '').trim().toLowerCase() !== cleanTarget);
    saveBotConfigPersistently();
    if (player) player.isProtected = false;
    sendChatMessage(`🛡️ تم إلغاء حماية المالك الروحي عن @${targetUsername} بنجاح.`, '#E74C3C');
    sendLog('info', `🛡️ ألغى المالك الروحي @${sender} الحماية عن @${targetUsername}`);
  }
}

function handleShowProtectedListCommand(sender) {
  const list = botConfig?.protectedUsers || [];
  if (!Array.isArray(list) || list.length === 0) {
    sendChatMessage(`🛡️ قائمة المحميين من المالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O): لا يوجد مستخدمين مضافين حالياً (المالك الروحي محصن دائماً).`, '#3498DB');
    return;
  }
  const formatted = list.map(u => `@${u}`).join(', ');
  sendChatMessage(`👑🛡️ قائمة المحميين برعاية المالك الروحي @${spiritualOwner} (${list.length} مستخدمين):\n${formatted}`, '#F1C40F');
}

function loadState() {
  try {
    if (fs.existsSync(BOTS_PATH)) {
      const bots = JSON.parse(fs.readFileSync(BOTS_PATH, 'utf-8'));
      botMeta = bots.find(b => b.id === botId);
      if (botMeta?.roomId && !botConfig.roomId) {
        botConfig.roomId = botMeta.roomId;
      }
    }
    if (fs.existsSync(BOT_DATA_PATH)) {
      const data = JSON.parse(fs.readFileSync(BOT_DATA_PATH, 'utf-8'));
      botConfig = { ...botConfig, ...data };
      if (data.equippedItemIds && Array.isArray(data.equippedItemIds)) {
        currentEquippedItemIds = data.equippedItemIds;
      }
      if (data.activeColorPalettes) {
        activeColorPalettes = { ...activeColorPalettes, ...data.activeColorPalettes };
      }
      if (typeof data.isSilenced === 'boolean') {
        isBotSilenced = data.isSilenced;
      }
    }

    if (!botConfig.protectedUsers || !Array.isArray(botConfig.protectedUsers)) {
      botConfig.protectedUsers = [];
    }

    // Auto-recover persistent teleport points from room / global storage safely
    // NEVER allow null or empty values in botConfig to wipe out valid stored points!
    const globalTp = getGlobalTeleportPoints();
    if (!botConfig.teleportPoints || typeof botConfig.teleportPoints !== 'object') {
      botConfig.teleportPoints = {};
    }
    for (const [k, v] of Object.entries(globalTp || {})) {
      if (v && typeof v === 'object' && (('x' in v) || ('y' in v))) {
        if (!botConfig.teleportPoints[k] || typeof botConfig.teleportPoints[k] !== 'object' || !('x' in botConfig.teleportPoints[k])) {
          botConfig.teleportPoints[k] = v;
        }
      }
    }
    saveGlobalTeleportPoints(botConfig.teleportPoints);

    // Auto-recover persistent user aliases
    const storedAliases = getStoredUserAliases();
    userAliases = { ...storedAliases, ...(botConfig.userAliases || {}) };
    botConfig.userAliases = userAliases;
    saveUserAliases(userAliases);

    // Merge global custom emotes & shortcuts
    const globalCustom = getGlobalCustomEmotes();
    if (Array.isArray(globalCustom) && globalCustom.length > 0) {
      botConfig.customEmotes = globalCustom;
      globalCustom.forEach(c => {
        const slotNum = Number(c.id);
        if (!isNaN(slotNum) && c.emoteStringId) {
          HIGHRISE_EMOTES_MAP[slotNum] = {
            id: c.emoteStringId,
            nameAr: c.nameAr || `رقصة #${slotNum}`
          };
        }
      });
    }

    loadJailedUsers();
  } catch (err) {
    sendLog('error', `فشل تحميل إعدادات البوت: ${err.message}`);
  }
}

// Check if user is Room Owner or Spiritual Admin
function isUserOwnerOrSpiritual(username, userId = null) {
  if (!username && !userId) return false;
  if (isSpiritualOwner(username, userId)) return true;
  const roleLevel = getPlayerRoleLevel(username, userId);
  if (roleLevel >= 4) return true;
  return false;
}

// Calculate player role level (1-5)
function getPlayerRoleLevel(username, userId) {
  if (!username && !userId) return 1;
  const cleanUser = String(username || '').replace('@', '').trim().toLowerCase();
  
  // Tier 1 (Level 5): المالك الروحي (Spiritual Owner - XZRZo_oBANX & M.h_a.me.d_O_O)
  if (isSpiritualOwner(cleanUser, userId)) return 5;

  // Tier 2 (Level 4): مالك الغرفة (Room Owner)
  if (botConfig.roles?.ownerUsername && String(botConfig.roles.ownerUsername).replace('@', '').trim().toLowerCase() === cleanUser) return 4;
  if (currentSessionInfo.roomOwnerUsername && currentSessionInfo.roomOwnerUsername.toLowerCase() === cleanUser) return 4;

  const player = cleanUser ? roomPlayers.get(cleanUser) : null;
  const targetUid = userId || player?.id;
  if (targetUid && currentSessionInfo.roomOwnerId && String(targetUid) === String(currentSessionInfo.roomOwnerId)) {
    return 4;
  }
  if (player?.isOwner) return 4;

  // Tier 3 (Level 3): مشرفين الغرفة (Room Admins, Moderators, Designers)
  if (botConfig.roles?.admins && Array.isArray(botConfig.roles.admins) && botConfig.roles.admins.some(a => String(a).replace('@', '').trim().toLowerCase() === cleanUser)) return 3;
  if (botConfig.roles?.moderators && Array.isArray(botConfig.roles.moderators) && botConfig.roles.moderators.some(m => String(m).replace('@', '').trim().toLowerCase() === cleanUser)) return 3;
  if (currentSessionInfo.roomModeratorUsernames && currentSessionInfo.roomModeratorUsernames.has(cleanUser)) return 3;
  if (targetUid && currentSessionInfo.roomModeratorIds && currentSessionInfo.roomModeratorIds.has(String(targetUid))) return 3;
  if (player?.isModerator || player?.isDesigner || player?.moderator || player?.designer || (player?.roleLevel && player.roleLevel >= 3)) return 3;

  // Level 2: أعضاء VIP
  if (botConfig.roles?.vips && Array.isArray(botConfig.roles.vips) && botConfig.roles.vips.some(v => String(v).replace('@', '').trim().toLowerCase() === cleanUser)) return 2;
  if (player?.isVip || (player?.roleLevel === 2)) return 2;

  // Tier 4 (Level 1): المستخدمين العاديين (Regular Users)
  return 1;
}

// Privilege query cache to prevent redundant packet bursts
const checkedPrivilegesCache = new Map(); // userId -> { timestamp: number, isMod: boolean }
const PRIVILEGE_CACHE_TTL = 120000; // 2 minutes cache

// Helper to query player room privilege directly via Highrise Gateway protocol
function queryUserRoomPrivilege(userId, username, force = false) {
  if (!userId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;
  const uid = String(userId);
  // Ignore fake simulation player IDs or non-hex IDs to prevent Highrise server errors
  if (uid.startsWith('usr_') || !/^[a-f0-9]{24}$/i.test(uid)) return;

  const cleanUser = String(username || '').replace('@', '').trim().toLowerCase();

  // Spiritual and room owners already have higher tier
  if (cleanUser === 'xzrzo_obanx') return;
  if (currentSessionInfo.roomOwnerId && uid === String(currentSessionInfo.roomOwnerId)) return;

  const now = Date.now();
  const cached = checkedPrivilegesCache.get(uid);
  if (!force && cached && (now - cached.timestamp < PRIVILEGE_CACHE_TTL)) {
    return;
  }

  checkedPrivilegesCache.set(uid, { timestamp: now, isMod: cached?.isMod || false });

  try {
    safeSendWebSocket({
      _type: 'GetRoomPrivilegeRequest',
      user_id: uid,
      rid: `priv_${uid}_${cleanUser || 'user'}`
    });
  } catch (err) {}
}

// Automatically register and persist verified room moderators with full permissions
function promoteModeratorInConfig(username, userId = null) {
  if (!username) return;
  const clean = String(username).replace('@', '').trim();
  const cleanLower = clean.toLowerCase();

  currentSessionInfo.roomModeratorUsernames.add(cleanLower);
  if (userId) {
    currentSessionInfo.roomModeratorIds.add(String(userId));
  }

  // Update in roomPlayers
  const p = roomPlayers.get(cleanLower);
  if (p) {
    p.isModerator = true;
    p.roleLevel = Math.max(p.roleLevel || 1, 3);
    if (userId && !p.id) p.id = String(userId);
  }

  if (!botConfig.roles) botConfig.roles = {};
  if (!botConfig.roles.moderators) botConfig.roles.moderators = [];
  if (!botConfig.roles.admins) botConfig.roles.admins = [];

  const inMods = botConfig.roles.moderators.some(m => String(m).replace('@', '').trim().toLowerCase() === cleanLower);
  const inAdmins = botConfig.roles.admins.some(a => String(a).replace('@', '').trim().toLowerCase() === cleanLower);

  let updated = false;
  if (!inMods) {
    botConfig.roles.moderators.push(clean);
    updated = true;
  }
  if (!inAdmins) {
    botConfig.roles.admins.push(clean);
    updated = true;
  }

  if (updated) {
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    try {
      if (process.send) {
        process.send({ type: 'UPDATE_ROLES', botId, roles: botConfig.roles });
        process.send({ type: 'UPDATE_CONFIG', config: botConfig });
      }
    } catch (e) {}

    sendLog('info', `🛡️✨ تم التعرف التلقائي على مشرف الغرفة في Highrise: @${clean} ومنحه كافة صلاحيات الإشراف والتحكم الكاملة بنجاح!`);
  }
}

// Resolve username for a user ID via Highrise Web API if unknown
async function resolveUsernameForModerator(uid) {
  if (!uid) return;
  const token = (botConfig.apiToken || '').trim();
  if (!token) return;
  try {
    const uRes = await fetch(`https://webapi.highrise.game/users/${uid}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'Highrise-Bot-Client/1.0'
      }
    });
    if (uRes.ok) {
      const uData = await uRes.json();
      const uname = uData.user?.username || uData.username;
      if (uname) {
        promoteModeratorInConfig(uname, uid);
      }
    }
  } catch (e) {}
}

// Automatic Highrise Room Permissions & Moderators Synchronization Engine
let isSyncingRoomPerms = false;
async function syncRoomPermissionsAndModerators() {
  if (isSyncingRoomPerms) return;
  isSyncingRoomPerms = true;

  const cleanRoomId = (botConfig.roomId || '').trim();
  const token = (botConfig.apiToken || '').trim();

  try {
    // 1. Pre-load all configured admins and moderators into session state
    if (botConfig.roles?.admins && Array.isArray(botConfig.roles.admins)) {
      botConfig.roles.admins.forEach(a => {
        if (a) currentSessionInfo.roomModeratorUsernames.add(String(a).replace('@', '').trim().toLowerCase());
      });
    }
    if (botConfig.roles?.moderators && Array.isArray(botConfig.roles.moderators)) {
      botConfig.roles.moderators.forEach(m => {
        if (m) currentSessionInfo.roomModeratorUsernames.add(String(m).replace('@', '').trim().toLowerCase());
      });
    }

    // 2. Resolve room owner username if ownerId is known
    if (currentSessionInfo.roomOwnerId && token) {
      try {
        const oRes = await fetch(`https://webapi.highrise.game/users/${currentSessionInfo.roomOwnerId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'User-Agent': 'Highrise-Bot-Client/1.0'
          }
        });
        if (oRes.ok) {
          const oData = await oRes.json();
          const ownerUname = oData.user?.username || oData.username;
          if (ownerUname) {
            currentSessionInfo.roomOwnerUsername = ownerUname;
            if (!botConfig.roles) botConfig.roles = {};
            if (!botConfig.roles.ownerUsername) {
              botConfig.roles.ownerUsername = ownerUname;
              try {
                fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
              } catch (e) {}
              if (process.send) {
                process.send({ type: 'UPDATE_CONFIG', config: botConfig });
              }
            }
          }
        }
      } catch (e) {}
    }

    // 3. Query privileges via WebSocket Gateway for all active players in the room
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      safeSendWebSocket({ _type: 'GetRoomUsersRequest', rid: 'sync_users_' + Date.now() }, true);

      for (const [uname, player] of roomPlayers.entries()) {
        if (player.id) {
          queryUserRoomPrivilege(player.id, player.username || uname, true);
        }
      }
    }

    // 4. Try Web API room endpoint if accessible
    if (cleanRoomId && token) {
      try {
        const res = await fetch(`https://webapi.highrise.game/rooms/${cleanRoomId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'User-Agent': 'Highrise-Bot-Client/1.0'
          }
        });

        if (res.ok) {
          const data = await res.json();
          const room = data.room || data;
          if (room.owner_id) currentSessionInfo.roomOwnerId = String(room.owner_id);
          if (room.room_name) currentSessionInfo.roomName = room.room_name;

          const rawMods = room.moderator_ids || room.moderators || [];
          const rawDesigners = room.designer_ids || room.designers || [];
          const modIds = new Set();
          if (Array.isArray(rawMods)) {
            rawMods.forEach(m => {
              if (typeof m === 'string') modIds.add(m);
              else if (m && typeof m === 'object' && (m.id || m.user_id)) modIds.add(String(m.id || m.user_id));
            });
          }
          if (Array.isArray(rawDesigners)) {
            rawDesigners.forEach(d => {
              if (typeof d === 'string') modIds.add(d);
              else if (d && typeof d === 'object' && (d.id || d.user_id)) modIds.add(String(d.id || d.user_id));
            });
          }
          for (const mid of modIds) {
            currentSessionInfo.roomModeratorIds.add(String(mid));
            resolveUsernameForModerator(mid);
          }
        }
      } catch (err) {}
    }

    const modCount = currentSessionInfo.roomModeratorUsernames.size;
    const modNames = Array.from(currentSessionInfo.roomModeratorUsernames).map(u => `@${u}`).join(', ');
    sendLog('info', `🛡️ تم فحص وتزامن مشرفي الغرفة بنجاح (${modCount} مشرفين: ${modNames || 'لا يوجد'})`);
  } catch (e) {
    sendLog('warn', `⚠️ تعذر استكمال فحص مشرفي الغرفة: ${e.message}`);
  } finally {
    isSyncingRoomPerms = false;
  }
}

// Get Role Title and Badge
function getRoleTitle(roleLevel) {
  switch (roleLevel) {
    case 5: return '👑✨ المالك الروحي (Spiritual Owner)';
    case 4: return '👑 مالك الغرفة (Room Owner)';
    case 3: return '🛡️ مشرف الغرفة (Room Admin)';
    case 2: return '⭐ عضو VIP';
    case 1:
    default: return '👤 مستخدم عادي (Regular User)';
  }
}

// Check role helpers for future custom commands
function isRoomOwner(username) { return getPlayerRoleLevel(username) === 4; }
function isRoomAdmin(username) { return getPlayerRoleLevel(username) >= 3; }
function isRegularUser(username) { return getPlayerRoleLevel(username) === 1; }

// ============================================================================
// 🚀 ULTRA HIGH-PERFORMANCE CHAT DISPATCHER (طابور إرسال فائق السرعة 100+ رسالة/دقيقة)
// ============================================================================
const chatSendQueue = [];
let isChatDrainRunning = false;
let lastChatSendTime = 0;
const MIN_CHAT_INTERVAL_MS = 300; // 300ms safe interval prevents Highrise socket drop or rate-limit

function processChatQueue() {
  if (chatSendQueue.length === 0) {
    isChatDrainRunning = false;
    return;
  }

  isChatDrainRunning = true;
  const now = Date.now();
  const timeSinceLast = now - lastChatSendTime;
  const waitTime = Math.max(0, MIN_CHAT_INTERVAL_MS - timeSinceLast);

  setTimeout(() => {
    if (chatSendQueue.length === 0) {
      isChatDrainRunning = false;
      return;
    }

    const { sanitizedMsg, color } = chatSendQueue.shift();
    lastChatSendTime = Date.now();

    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      safeSendWebSocket({
        _type: 'ChatRequest',
        message: sanitizedMsg,
        rid: 'chat_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)
      });
    }

    // Continue draining queue immediately with high-speed micro-delays
    processChatQueue();
  }, waitTime);
}

// ============================================================================
// 🎨 BOT STYLING & FORMATTING ENGINE (تنسيق وتلوين واختصار ردود البوت)
// 1. تلوين البوت عبر إضافة رمز اللون في البداية: <#HEX>الجملة (افتراضياً <#FFFFFF> أو حسب اللون المحدد)
// 2. جعل الردود مختصرة إلى أقصى درجة وحذف أي زوائد أو إيموجيات
// 3. استبدال الحروف: ك -> ڪ | ر -> ࢪ
// 4. إضافة "ــ" في كل كلمة بين الحروف القابلة للوصل
// 5. هذا لا ينطبق على الذكاء الاصطناعي (AI Chat is completely exempt)
// ============================================================================
function formatBotReply(rawMessage, defaultColor = '#FFFFFF', isAi = false) {
  if (!rawMessage || typeof rawMessage !== 'string') return '';
  if (isAi) return rawMessage; // AI responses explicitly excluded by user prompt

  let message = rawMessage.trim();

  // If message already has a hex tag, extract it
  let color = defaultColor || '#FFFFFF';
  const existingColorMatch = message.match(/^<#([A-Fa-f0-9]{6})>/);
  if (existingColorMatch) {
    color = '#' + existingColorMatch[1];
    message = message.replace(/^<#[A-Fa-f0-9]{6}>/, '').trim();
  }

  // 1. Remove all emojis and extra decorative symbols
  message = message.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}\u{200D}\u{2300}-\u{23FF}\u{2B50}\u{2B55}\u{203C}\u{2049}\u{2122}\u{2139}\u{2194}-\u{21AA}\u{2934}\u{2935}\u{3030}\u{303D}\u{3297}\u{3299}]/gu, '');
  message = message.replace(/[✨🔥💃👑🛑⚠️🪙🎉🛡️🕊️⛓️👢🤖🤫🤐🔊🔇❤️🇲🇦👔🤍🤎🎁⏳🚀🌟⭐⚡ℹ️🗑️🥳😅👀💎💥🚫❌✅👍👌🔒🔓📍📏💰🫧🥰💖]/gu, '');

  // 2. Shorten redundant verbose phrases to keep reply ultra-short
  if (/(?:مخصص|حصرياً|للمشرفين والمالك|لمالك الغرفة|للمالك والأدمن|للإشراف).*فقط/i.test(message) ||
      /ليس لديك صلاحية|لا تملك صلاحية|غير مسموح|فقط للمالك/i.test(message)) {
    message = 'للمالك فقط';
  } else {
    message = message
      .replace(/^(?:عفواً|عذراً|تنبيه|ملاحظة|نجاح|معلومة)[\s:،-]+/i, '')
      .replace(/^يا\s+@\S+[\s:،-]+/i, '')
      .replace(/^@\S+[\s:،-]+/i, '')
      .replace(/^أمر\s+مالك\s+الغرفة\s*(?:\(@\S+\))?[\s:،-]+/i, '')
      .replace(/^\[أمر\s+مالك\s+الغرفة\s*(?:@\S+)?\][\s:،-]+/i, '')
      .replace(/^\[توزيع\s+الذهب\s+الدوري[^\]]*\][\s:،-]+/i, '')
      .replace(/^\[تنبيه[^\]]*\][\s:،-]+/i, '')
      .replace(/^تم بنجاح/g, 'تم')
      .replace(/^تم تنفيذ/g, 'تم')
      .replace(/بنجاح/g, '')
      .replace(/في الغرفة/g, '')
      .replace(/لكافة الحاضرين/g, '')
      .replace(/لكل الحاضرين/g, '')
      .replace(/لكل متواجد/g, '')
      .replace(/بواسطة @\S+/g, '')
      .replace(/بواسطة لوحة التحكم/g, '')
      .replace(/من لوحة التحكم/g, '')
      .replace(/بأمر المالك \(@\S+\)/g, '')
      .replace(/بأمر المالك/g, '')
      .replace(/من محفظة البوت/g, '')
      .replace(/حقيقي/g, '')
      .replace(/ذهبي/g, '')
      .replace(/استمتع بالهدية/g, '')
      .replace(/أهلاً بكم من جديد/g, '')
      .replace(/لن يستجيب لأي أمر حتى يقول المالك: خدم البوت/g, '')
      .replace(/لن يستجيب لأي أمر حتى كتابة: خدم البوت/g, '')
      .replace(/تم تعطيل كافة الأوامر حتى يقول المالك: خدم البوت/g, '')
      .replace(/تم استلام كمية ضخمة من الأوامر.*?$/g, 'يرجى التمهل')
      .replace(/تعذر استكمال الأمر.*?لوجود تعارض/g, 'تعذر تنفيذ الأمر')
      .replace(/اللاعب (@\S+) غير متواجد.*?$/g, '$1 غير متواجد')
      .replace(/أنا البوت، لا يمكنني إهداء القولد لنفسي/g, 'لا يمكن اهداء البوت')
      .replace(/لا يوجد لاعبون متواجدون.*?$/g, 'لا يوجد لاعبين')
      .replace(/نظام التوزيع الدوري للذهب.*?متوقف بالفعل.*?$/g, 'التوزيع متوقف')
      .replace(/نظام التوزيع الدوري للذهب.*?يعمل بالفعل.*?$/g, 'التوزيع يعمل')
      .replace(/رصيد الذهب في محفظة البوت 0.*?$/g, 'نفد القولد')
      .replace(/لقد نفد رصيد الذهب بالكامل.*?$/g, 'نفد القولد')
      .replace(/اكتملت عملية توزيع الذهب.*?$/g, 'تم توزيع القولد')
      .replace(/اكتملت دورة توزيع الذهب الدوري.*?$/g, 'تم توزيع القولد')
      .replace(/تم إيقاف نظام توزيع الذهب الدوري.*?$/g, 'تم ايقاف توزيع القولد')
      .replace(/تم تفعيل نظام توزيع الذهب الدوري.*?$/g, 'تم تفعيل توزيع القولد')
      .replace(/جاري إهداء 1 قولد.*?إلى (@\S+).*?$/g, 'اهداء 1 قولد الى $1')
      .replace(/تم تغيير طول البوت.*?إلى:\s*\[طول (\d+)\]\s*-\s*([^\(!]+).*?$/g, 'طول البوت: $2')
      .replace(/تم تحرير (@\S+) من السجن.*?$/g, 'تم تحرير $1')
      .replace(/تم تعيين نقطة "السجن".*?$/g, 'تم تعيين السجن')
      .replace(/تم حظر المستخدم (@\S+).*?$/g, 'تم حظر $1')
      .replace(/تم طرد المستخدم (@\S+).*?$/g, 'تم طرد $1')
      .replace(/تم تثبيت مقر وموقع وقوف البوت.*?$/g, 'تم حفظ المقر')
      .replace(/تم ارتداء وتحديث طقم الملابس.*?$/g, 'تم تغيير الطقم')
      .replace(/تم تغيير ألوان المظهر.*?$/g, 'تم تغيير المظهر')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const hex = (color && color.startsWith('#')) ? color.replace('#', '').toUpperCase() : null;
  if (hex && !message.startsWith('<#')) {
    return `<#${hex}>${message}`;
  }
  if (!message || message.trim().length === 0) {
    return rawMessage;
  }
  return message;
}

// Chat transmitter with anti-flood and buffer protection
function sendChatMessage(message, color = null, isAi = false) {
  if (!message || typeof message !== 'string') return;

  const isActuallyAi = isAi || Boolean(
    message.startsWith('🤖') ||
    message.includes('Simo') ||
    message.includes('سيمو') ||
    message.includes('محمد المعتصم')
  );

  // Split multiple lines if present to prevent Highrise server discarding messages with newlines
  const rawLines = message.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);
  if (rawLines.length === 0) return;

  rawLines.forEach((rawLine) => {
    // Format standard bot replies (shortened, styled, letter replacements, color prefix, no emojis)
    let finalLine = isActuallyAi ? rawLine : formatBotReply(rawLine, color, false);
    if (!finalLine || !finalLine.trim()) {
      finalLine = rawLine;
    }
    let sanitized = sanitizeChatInput(finalLine);
    if (!sanitized) {
      sanitized = sanitizeChatInput(rawLine);
    }
    if (!sanitized) return;
    
    sendLog('chat', sanitized, botMeta?.botRealName || 'Bot', color);

    // Limit buffer size to 100 messages to prevent unbounded memory growth in extreme floods
    if (chatSendQueue.length < 100) {
      chatSendQueue.push({ sanitizedMsg: sanitized, color });
    }

    if (!isChatDrainRunning) {
      processChatQueue();
    }
  });
}

// Highrise Outfit Presets In-Bot Engine
const OUTFIT_PRESETS_IN_BOT = [
  {
    "name": "رجل فندق 🏨👔",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "طقم بحري 🌊🖤",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_swimwear2018blacktiebikinibottom",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_octhrsupport2024halfgrabshort",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "رجل بدلة اسود 🖤🌹",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "handbag-n_room22019rose",
      "glasses-n_starteritems201roundframesbrown",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "طقم ولد جاكيت اسود 🖤🍔",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_whitelaceupdans",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-m_01bs",
      "mouth-n_octhrsupport2024sweetlips",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "تنورة وردية 👚🌸",
    "itemIds": [
      "body-flesh",
      "hat-n_octhrsupport2024pinkcap",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "bag-n_emeralddaily2020thekitty",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_octhrsupport2024halfgrabshort",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "طقم القوطي 🖤⛓️",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "glasses-n_starteritems201roundframesbrown",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "فراشة أرجوانية 💜🦋",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "bag-n_opaldailies2020blackopalstaraura",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "ملاك أبيض 👼🤍",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_pixelshoespink",
      "bag-n_opaldailies2020blackopalstaraura",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "ستريت وير 🔥🧢",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hat-n_octhrsupport2024pinkcap",
      "glasses-n_starteritems201roundframesbrown",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01"
    ]
  },
  {
    "name": "ملك ذهبي 👑⚜️",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_2016snowboardbootsblack",
      "gloves-n_casinobothands",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01"
    ]
  },
  {
    "name": "أنمي مدرسية 🎒🌸",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "bag-n_emeralddaily2020thekitty",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سايبر بنك نيون 🤖⚡",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_2016snowboardbootsblack",
      "glasses-n_room12019halfrimwhite",
      "gloves-n_casinobothands",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes"
    ]
  },
  {
    "name": "جنية وردية 🧚‍♀️✨",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "bag-n_opaldailies2020blackopalstaraura",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "eye-n_decturquoise2020turquoiseeyes"
    ]
  },
  {
    "name": "بدلة مخملية 🍷🤵",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "handbag-n_room22019rose",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16"
    ]
  },
  {
    "name": "شاطئ صيفي 🏖️☀️",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_videorewards2021blacksandals",
      "glasses-n_starteritems201roundframesbrown",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls"
    ]
  },
  {
    "name": "أكاديمية مظلمة 📜🖤",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "glasses-n_starteritems201roundframesbrown",
      "shoes-n_converse",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_casualteenskypass2021shortcurls"
    ]
  },
  {
    "name": "نجم Y2K 🎤💫",
    "itemIds": [
      "body-flesh",
      "hat-n_octhrsupport2024pinkcap",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "bag-n_emeralddaily2020thekitty",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves"
    ]
  },
  {
    "name": "أرنب كيوت 🐰💖",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "bag-n_emeralddaily2020thekitty",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "mouth-n_octhrsupport2024sweetlips"
    ]
  },
  {
    "name": "روك ستار جلد 🎸🔥",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_2016snowboardbootsblack",
      "glasses-n_starteritems201roundframesbrown",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_casualteenskypass2021shortcurls"
    ]
  },
  {
    "name": "فايكنج محارب ⚔️🛡️",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_2016snowboardpants",
      "gloves-n_casinobothands",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale"
    ]
  },
  {
    "name": "فضاء ومجرة 🌌👨‍🚀",
    "itemIds": [
      "body-flesh",
      "bag-n_opaldailies2020blackopalstaraura",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_gothatlantis2021malehair",
      "eye-n_decturquoise2020turquoiseeyes"
    ]
  },
  {
    "name": "محقق كلاسيكي 🕵️‍♂️📜",
    "itemIds": [
      "body-flesh",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_gothanchorstore2022cargopants",
      "glasses-n_starteritems201roundframesbrown",
      "shoes-n_converse",
      "hair_front-n_malenew16"
    ]
  },
  {
    "name": "إمبراطورة ملكية 👑✨",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "handbag-n_MothersDay2018bouquet",
      "bag-n_opaldailies2020blackopalstaraura",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves"
    ]
  },
  {
    "name": "أميرة الثلج ❄️👸",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_2016snowboardpants",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_hrideas2026prestigemusewaves"
    ]
  },
  {
    "name": "متزلج جريء 🛹⚡",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_whitelaceupdans",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls"
    ]
  },
  {
    "name": "طقم الكود 🌸✨",
    "itemIds": [
      "body-flesh",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_basic2018newbrows07",
      "nose-n_basic2018newnose05",
      "mouth-basic2018chippermouth",
      "freckle-n_basic2018freckle04",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hair_back-n_hrideas2026prestigemusewaves",
      "fullsuit-n_eastershop2021overalls",
      "handbag-n_MothersDay2018bouquet",
      "shoes-n_room32019socksneakersgrey"
    ]
  },
  {
    "name": "بوت ثلجي ❄️🖤",
    "itemIds": [
      "body-flesh",
      "freckle-n_registrationavatars2023contour",
      "nose-n_01",
      "eye-n_decturquoise2020turquoiseeyes",
      "pants-n_2016snowboardpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "shirt-n_dailyfallscarfjacket",
      "mouth-n_aprilfoolsinvisible2020mouth",
      "eyebrow-n_dailyquest2024cutbrows",
      "gloves-n_casinobothands",
      "hat-n_brucebothead_3",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale"
    ]
  },
  {
    "name": "كاجوال جينز رايزر 🏙️👖",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_converse",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "قيمر طوكيو الليلي 🎮🌃",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "necklace-n_room32019headphones",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أناقة المخمل الأحمر 🌹🍷",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "hair_front-n_malenew05",
      "handbag-n_room22019rose",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "أزهار الكرز الباستيل 🌸✨",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_swimwear2018blacktiebikinibottom",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "عاشق البرغر الكيوت 🍔🍟",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_sneakers",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-basic2018openfullpeaked",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "غوث أتلانتس الغامض 🖤🌊",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_gothatlantis2021malehair",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-vip_n_04",
      "eyebrow-n_30",
      "mouth-vip_n_03",
      "nose-n_01_b",
      "freckle-vip_n_01"
    ]
  },
  {
    "name": "دفء أوراق الخريف 🍂☕",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_malenew16",
      "glasses-n_room12019halfrimwhite",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_13",
      "mouth-n_05",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "متزلج القمم الثلجية 🏂❄️",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_2016snowboardpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_28",
      "mouth-n_20",
      "nose-n_22",
      "freckle-n_worstdayeverskypass2022loserfacetat"
    ]
  },
  {
    "name": "راكب أمواج الشاطئ 🏄‍♂️☀️",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_swimwear2018tealshorttrunks",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_goldilocksgrab2021bleachedwaves",
      "hat-n_septskypass2021whispybangs_1",
      "eye-vipnew_f_05",
      "eyebrow-vip_n_01",
      "mouth-vip_f_01",
      "nose-n_21",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "زهرة الربيع البيضاء 🌼🌿",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hat-n_septskypass2021beret_1",
      "eye-vip_f_01",
      "eyebrow-vip_n_02",
      "mouth-n_19",
      "nose-n_24",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "رفيق القطة الزمردية 🐱💚",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-f_sweatpants",
      "shoes-n_sneakers",
      "hair_front-m_22",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "آيدول البوب الوردي 🎤💖",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_swimwear2018tealtiebikinibottom",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_juneteenth2024jbrionneafro",
      "gloves-n_casinobothands",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-f_17",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "رحالة أوبال النجمي 🌌🔮",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-vipnew_f_06",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-vip_n_03",
      "nose-n_01_b",
      "freckle-vip_n_01"
    ]
  },
  {
    "name": "كرة الطائرة الشاطئية 🏐🏖️",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_swimwear2018yellowbikinibottom",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-m_22",
      "glasses-n_starteritems201roundframesbrown",
      "eye-vipnew_f_05",
      "eyebrow-vip_n_01",
      "mouth-vip_f_01",
      "nose-n_basic2018newnose05",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "ستريت سوكر الأزرق ⚽💙",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-f_sweatpants",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_01",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "ستريت سوكر الأخضر ⚽💚",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_soccershop2018greencleats",
      "hair_front-n_malenew05",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-basic2018chippermouth",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "ستريت سوكر الأسود ⚽🖤",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-n_casualteenskypass2021shortcurls",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "كوسبلاي الخروف الكيوت 🐑🤍",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_converse",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "hat-n_sheepsale2022sheepheadplain_3",
      "eye-n_basic2018femalediamonddroopy",
      "eyebrow-n_sealsdailyrewards2018sealeyebrow",
      "mouth-f_16",
      "nose-n_21",
      "freckle-n_swampcoreskypass2022ogrechin"
    ]
  },
  {
    "name": "أندرويد بروس التقني 🤖⚡",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018greencleats",
      "hair_front-n_malenew05",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_20",
      "nose-n_ariesdailies19ramnose",
      "freckle-n_worstdayeverskypass2022loserfacetat"
    ]
  },
  {
    "name": "نزهة غروب الشمس 🧺🌅",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_24",
      "mouth-n_11",
      "nose-n_24",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "أمسية الذهب الفاخرة ✨🍸",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_malenew16",
      "gloves-n_casinobothands",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "سكيت بوي تان 🛹🧢",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "نسيم المحيط الهادئ 🌊🏝️",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_swimwear2018tealtiebikinibottom",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "hat-n_septskypass2021whispybangs_1",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-basic2018chippermouth",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "صانع المحتوى الهادئ 🎧🎨",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-f_sweatpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_casualteenskypass2021shortcurls",
      "necklace-n_room32019headphones",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_06",
      "nose-n_18",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "حالم الباستيل الوردي 🌸☁️",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_swimwear2018yellowbikinibottom",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "المينيماليست الأبيض 🤍🏢",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-n_malenew05",
      "glasses-n_starteritems201roundframesbrown",
      "eye-vip_f_01",
      "eyebrow-n_12",
      "mouth-n_07",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "متمرد منتصف الليل ⚡🖤",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "hair_front-n_gothatlantis2021malehair",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-vip_n_04",
      "eyebrow-n_30",
      "mouth-vip_n_03",
      "nose-n_ariesdailies19ramnose",
      "freckle-n_worstdayeverskypass2022loserfacetat"
    ]
  },
  {
    "name": "رحالة الصقيع النوردي ❄️🐺",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_2016snowboardpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_05",
      "nose-n_22",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "مهرجان الزهور الصيفي 🌻🎪",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_swimwear2018tealshorttrunks",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_goldilocksgrab2021bleachedwaves",
      "handbag-n_MothersDay2018bouquet",
      "eye-n_basic2018femaleroundsquint",
      "eyebrow-n_05",
      "mouth-n_02",
      "nose-n_24",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "فتى المدينة المونوكروم 🏙️🖤",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_sneakers",
      "hair_front-n_malenew16",
      "glasses-n_room12019halfrimwhite",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "منتجع الغروب الذهبي 🏖️🍹",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_swimwear2018yellowbikinibottom",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_12",
      "mouth-vip_f_01",
      "nose-n_01_b",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "مرسم الفنان الفرنسي 🎨🖌️",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "hat-n_septskypass2021beret_1",
      "eye-vip_f_01",
      "eyebrow-n_13",
      "mouth-n_19",
      "nose-n_24",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "بطل مقهى السايبر 🏆🕹️",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-f_sweatpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-m_22",
      "necklace-n_room32019headphones",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "رومانسية الورد المخملي 🌹🥀",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_casualteenskypass2021shortcurls",
      "handbag-n_room22019rose",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "صباح الأحد المريح ☕🥐",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_05",
      "mouth-f_13",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "حفل القرمزي الملكي 👑✨",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2024jbrionneafro",
      "gloves-n_casinobothands",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "أمواج الأكوا الشاطئية 🌊🐬",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_swimwear2018tealtiebikinibottom",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "hat-n_septskypass2021whispybangs_1",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-vip_n_01",
      "mouth-vip_f_01",
      "nose-n_basic2018newnose05",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "متنزه الخريف الهادئ 🍁🍂",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_malenew05",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_13",
      "mouth-n_05",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "نزهة الباستيل الوردية 🌸🧺",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_swimwear2018tealbikinibottom",
      "shoes-n_pixelshoespink",
      "hair_front-n_octhrsupport2024halfgrabshort",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "عبقري الشوارع العصري 🏙️⚡",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018redcleats",
      "hair_front-n_juneteenth2024jbrionneafro",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "رومانسية القوطي الداكنة 🖤🥀",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_gothatlantis2021malehair",
      "handbag-n_room22019rose",
      "eye-vip_n_04",
      "eyebrow-n_30",
      "mouth-vip_n_03",
      "nose-n_01_b",
      "freckle-vip_n_01"
    ]
  },
  {
    "name": "كلاسيك ريترو قيمر 🕹️👾",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakers",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-basic2018openfullpeaked",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "ستريت وير فيرغو العصري 🧥🌟",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-m_22",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_12",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_ariesdailies19ramnose",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "تيشيرت لافندر هادئ 🪻🕊️",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_tanjoggerpants",
      "shoes-n_soccershop2018redcleats",
      "hair_front-n_juneteenth2024jbrionneafro",
      "hat-n_skunkdailyrewards2018_skunkbeanie_1",
      "eye-n_basic2018malealmonddownturned",
      "mouth-n_07",
      "nose-n_ariesdailies19ramnose",
      "eyebrow-n_09",
      "freckle-vip_n_01"
    ]
  },
  {
    "name": "سترة سفاري رملية 🏜️🧭",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_swimwear2018yellowbikinibottom",
      "shoes-n_soccershop2018greencleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hat-n_sheepsale2022sheepheadplain_3",
      "eye-n_basic2018goldshadow",
      "mouth-n_06",
      "nose-n_01",
      "eyebrow-n_05",
      "freckle-n_worstdayeverskypass2022loserfacetat"
    ]
  },
  {
    "name": "هودي شاركول دارك 🖤🎮",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_swimwear2018tealtiebikinibottom",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_juneteenth2022blu3rav3nminitwists",
      "hat-n_septskypass2021whispybangs_1",
      "eye-n_basic2018femalesquaredownturned",
      "mouth-n_05",
      "nose-n_25",
      "eyebrow-vip_n_02",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "تيشيرت باستيل مينت منعش 🍃🍦",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_swimwear2018tealshorttrunks",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-n_goldilocksgrab2021bleachedwaves",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_basic2018femaleroundsquint",
      "mouth-n_02",
      "nose-n_24",
      "eyebrow-vip_n_01",
      "freckle-n_virgo2019virgofacepaint"
    ]
  },
  {
    "name": "سويتر شتوي ندف الثلج ❄️🏔️",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_swimwear2018tealbikinibottom",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_gluttonygrab2020messyboyhair",
      "hat-n_septskypass2021beret_1",
      "eye-n_basic2018femalediamonddroopy",
      "mouth-f_17",
      "nose-n_22",
      "eyebrow-n_sealsdailyrewards2018sealeyebrow",
      "freckle-n_swampcoreskypass2022ogrechin"
    ]
  },
  {
    "name": "أمواج الذهب الفاخرة 🌊✨",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "hair_front-n_goldilocksgrab2021bleachedwaves",
      "hat-n_septskypass2021beret_1",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "رحالة النجوم الكوني 🌠🛸",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_juneteenth2024jbrionneafro",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "كاجوال الجينز والهودي الكلاسيكي 🧥👖 [#78]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "necklace-n_room32019headphones",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "بدلة السهرة المخملية الحمراء 🌹🍷 [#79]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "glasses-n_room12019halfrimwhite",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "طقم التزلج الشتوي الفضي 🏂❄️ [#80]",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "ستريت وير الكارجو والسلاسل ⛓️🖤 [#81]",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_tanjoggerpants",
      "shoes-n_pixelshoespink",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "الرياضي الكروي الأزرق ⚽🏃‍♂️ [#82]",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "أناقة الخريف والوشاح الدافئ 🧣☕ [#83]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_sneakers",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "القميص الأبيض الكلاسيكي النقي 👔🤍 [#84]",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_septskypass2021beret_1",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سويتر البرغر الكرتوني المرح 🍔👟 [#85]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_tanjoggerpants",
      "shoes-n_soccershop2018redcleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "قيمر طوكيو سبيد الرياضي 🎮⚡ [#86]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_converse",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "بلوزة الزهور وأكمام الجرس 🌼🕊️ [#87]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "handbag-n_room22019rose",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "فستان الطبقات البنفسجي الملكي 💜👑 [#88]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "gloves-n_casinobothands",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "جاكيت العذراء والذهب الأخضر 🌿✨ [#89]",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_tanjoggerpants",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "تانك توب الصيف والكانفاس 🎽☀️ [#90]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018redcleats",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أوفرول المزرعة اللطيف 🌾🌻 [#91]",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "necklace-n_room32019headphones",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "ستريت وير البيريه والكونفرس 🎨🖤 [#92]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_whitelaceupdans",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "glasses-n_room12019halfrimwhite",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "رياضي السويت بانتس الكحلي 👟⚡ [#93]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "كاجوال الجوغر وسماعات الهيدفون 🎧🩳 [#94]",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "الصياد البحري التركوازي 🌊🐬 [#95]",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018greencleats",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "بطل الكليتس الرياضي الأخضر 🟢⚽ [#96]",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "إطلالة الوردة الحمراء الأنيقة 🌹💼 [#97]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_tanjoggerpants",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "hat-n_septskypass2021beret_1",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "ستريت وير الكاب البيرسينج 🖤🧢 [#98]",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "المستكشف بالقطة الزمردية 🐱🌿 [#99]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_pixelshoespink",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أورا النجوم السوداء المشعة 🌌✨ [#100]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "handbag-n_room22019rose",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "أساور الجمر وهودي الشارع 🔥🧥 [#101]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_tanjoggerpants",
      "shoes-n_sneakers",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "gloves-n_casinobothands",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "أناقة بلاتفورم الباستيل الوردي 🌸👠 [#102]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "كاجوال الجينز والبلوزة البيضاء 🕊️👖 [#103]",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "رياضي الكليتس الأحمر الناري 🔴⚽ [#104]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_pixelshoespink",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "necklace-n_room32019headphones",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "السباح الصيفي بشورت أصفر ☀️🏖️ [#105]",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_tanjoggerpants",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "glasses-n_room12019halfrimwhite",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "جاكيت البدلة وبنطال السلاسل 🌹⛓️ [#106]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_sneakers",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "glasses-n_starteritems201roundframesbrown",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "طقم الثلج والجاكيت الخريفي ❄️🧣 [#107]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "شورت الكارجو والتوب الأسود 🖤🩳 [#108]",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_soccershop2018redcleats",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "فستان البنفسج مع أورا النجوم 💜✨ [#109]",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_tanjoggerpants",
      "shoes-n_converse",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "hat-n_septskypass2021piercedcap_1",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "قميص الأناقة والجوغر البيج 👔🩳 [#110]",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "hat-n_septskypass2021beret_1",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "سويتر المرح وبنطال الرقع 🍔🎨 [#111]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "قيمر الأساور المتوهجة 🔥🎮 [#112]",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "بلوزة الجرس مع الجينز الأبيض 🌼🤍 [#113]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_tanjoggerpants",
      "shoes-n_soccershop2018greencleats",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "handbag-n_room22019rose",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "العذراء الذهبي مع بنطال التزلج 🌿🏂 [#114]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_converse",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "gloves-n_casinobothands",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "تانك توب الشارع مع الكارجو 🎽🖤 [#115]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhiteaccountbound",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "أوفرول الحقل وقبعة البيني 🌾🤍 [#116]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftskypasspartthree2022layereddresspurple",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_sneakerscanvas_tan",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "رسمي البدلة مع نظارة الريترو 🌹👓 [#117]",
    "itemIds": [
      "body-flesh",
      "shirt-n_virgo2019virgojacket",
      "pants-n_tanjoggerpants",
      "shoes-n_octhrsupport2024pinkplatformwhitepantys",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "necklace-n_room32019headphones",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "الرياضي الكروي الأسود الملكي ⚽👑 [#118]",
    "itemIds": [
      "body-flesh",
      "shirt-n_vintagethriftjanuaryskypass2023flowerbellsleeveshirtwhite",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018greencleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "glasses-n_room12019halfrimwhite",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "كاجوال الشال الصيفي الدافئ 🧣🏖️ [#119]",
    "itemIds": [
      "body-flesh",
      "shirt-n_videorewards2021whitetanktop",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "glasses-n_starteritems201roundframesbrown",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "شورت البحر والتوب الكاجوال 🐬🌊 [#120]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_octhrsupport2024pinkcap",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018openfullpeaked",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "هودي الشارع مع صندل الصيف 🧥🩴 [#121]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_tanjoggerpants",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "hat-n_room32019riserbeaniewhite_1",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-vip_n_01",
      "nose-n_25",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "فستان الوردي مع البلاتفورم 🌸👠 [#122]",
    "itemIds": [
      "body-flesh",
      "shirt-n_swimwear2018blackhaltertop",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_pixelshoespink",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "hat-n_septskypass2021piercedcap_1",
      "eye-m_01bs",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_20",
      "nose-n_01",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "قميص النخبة وسنيكرز الجورب 👔👟 [#123]",
    "itemIds": [
      "body-flesh",
      "shirt-n_weddingbubblegrab2022shortpinkdresscurvy",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "hat-n_septskypass2021beret_1",
      "eye-n_basic2018femalesquaredownturned",
      "eyebrow-n_12",
      "mouth-n_05",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سويتر البرغر مع البوت الأسود 🍔🥾 [#124]",
    "itemIds": [
      "body-flesh",
      "shirt-n_octhrsupport2024pinkshirtnskirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_sneakers",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "bag-n_opaldailies2020blackopalstaraura",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-n_19",
      "nose-n_octhrsupport2024blushednose",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "قيمر الشارع مع قبعة البيرسينج 🎮🖤 [#125]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_tanjoggerpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-m_22",
      "hair_back-vipnew_f_03",
      "bag-n_emeralddaily2020thekitty",
      "eye-n_basic2018malealmonddownturned",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_11",
      "nose-n_25",
      "freckle-n_basic2018freckle04"
    ]
  },
  {
    "name": "بلوزة الزهور مع باقة الورد 🌼💐 [#126]",
    "itemIds": [
      "body-flesh",
      "shirt-n_seasonpass2025set1mascwhiteshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018blackcleats",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "handbag-n_room22019rose",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "طقم الميدنايت المتألق النهائي 🖤🌟 [#127]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_pixelshoespink",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "gloves-n_casinobothands",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "تيك وير الشبح الأسود 🖤⚡ [#128]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "necklace-n_room32019headphones",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "محترف الجيمينج سايبر 🎮🎧 [#129]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "النبيل الأحمر الكلاسيكي 🍷👔 [#130]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "متمرد الشارع الهيب هوب 🛹🔥 [#131]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_converse",
      "hat-n_room32019riserbeaniewhite_1",
      "gloves-n_casinobothands",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أمير أعماق الظلام 🌊🖤 [#132]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "رحال الخريف الدافئ 🍂🧣 [#133]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_2016snowboardbootsblack",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "محارب الصقيع المتجمد ❄️⚡ [#134]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_2016snowboardpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أيقونة موضة البوكس برايدز 💫👑 [#135]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_starteritems2019cuffedjeansblack",
      "shoes-n_converse",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "gloves-n_casinobothands",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_basic2018freckle22"
    ]
  },
  {
    "name": "نجم الحفلات الليلية 🌙✨ [#136]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_whitelaceupdans",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سكيتر بوي مونوكروم 🏁🛹 [#137]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "hat-n_room32019riserbeaniewhite_1",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_12",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "عداء السايبر بانك النيون ⚡🏙️ [#138]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_2016snowboardpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01_b",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "متمرد الفلانيل الكاجوال 🎸🔥 [#139]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "gloves-n_casinobothands",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "شياكة سيول الكورية 🇰🇷✨ [#140]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "محترف التزلج الألبي 🏂🏔️ [#141]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_2016snowboardpants",
      "shoes-n_2016snowboardbootsblack",
      "hat-n_room32019riserbeaniewhite_1",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "باحث الأكاديميا الداكنة 📚🏛️ [#142]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_starteritems2019cuffedjeansblack",
      "shoes-n_whitelaceupdans",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "ريترو جرافيك جيمر 🕹️👾 [#143]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_pixelshoespink",
      "necklace-n_room32019headphones",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "تاكتيكال الظلال التحت أرضي 🛡️🕶️ [#144]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothanchorstore2022croptop",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "gloves-n_casinobothands",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "نزهة رصيف الغروب 🌅🚶‍♂️ [#145]",
    "itemIds": [
      "body-flesh",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_videorewards2021blacksandals",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "كاسر الجليد ملك الشارع 🧊👑 [#146]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "داندي المخمل الأحمر 🌹🎩 [#147]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "إيقاع بروكلين هيبستر 🎧🗽 [#148]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_room32019socksneakersgrey",
      "hat-n_room32019riserbeaniewhite_1",
      "necklace-n_room32019headphones",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سحر الظلام العصري 🔮🖤 [#149]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "bag-n_opaldailies2020blackopalstaraura",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "مهاجم الاستاد الرياضي ⚽⚡ [#150]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_2016snowboardpants",
      "shoes-n_soccershop2018bluecleats",
      "necklace-n_room32019headphones",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سائر السلاسل المونوكرومي ⛓️🤍 [#151]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothanchorstore2022croptop",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "gloves-n_casinobothands",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "فارس ليل طوكيو 🏍️🌃 [#152]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_octhrsupport2024almond",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "باريستا مقهى الخريف ☕🍂 [#153]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_starteritems2019cuffedjeansblack",
      "shoes-n_whitelaceupdans",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "تشيل بوي سويتر البرجر 🍔🥤 [#154]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "فارس الجليد القطبي ❄️🗡️ [#155]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "فتى البيني ستريت فايب 🧢🛹 [#156]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_room32019socksneakersgrey",
      "hat-n_room32019riserbeaniewhite_1",
      "necklace-n_room32019headphones",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سفاح الشباك القوطي 🕷️🖤 [#157]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "راوق الفلانيل والجينز 🛋️🪵 [#158]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_videorewards2021blacksandals",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "مخترق الظلال الرقمي 💻🕶️ [#159]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_2016snowboardpants",
      "shoes-n_room32019socksneakersgrey",
      "necklace-n_room32019headphones",
      "gloves-n_streetriseudc2026set9inkandembercuffs",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "نجم المجتمع الراقي VIP 💎🤵 [#160]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_whitelaceupdans",
      "glasses-n_room12019halfrimwhite",
      "gloves-n_casinobothands",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "بوب جرافيك ستريت وير 🎨🔥 [#161]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_converse",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "مستكشف مسارات الشتاء ❄️🧭 [#162]",
    "itemIds": [
      "body-flesh",
      "shirt-n_dailyfallscarfjacket",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_2016snowboardbootsblack",
      "hat-n_room32019riserbeaniewhite_1",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "طليعة أتلانتس الليلية 🔱🖤 [#163]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_starteritems2019cuffedjeansblack",
      "shoes-n_room32019socksneakersgrey",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "gloves-n_casinobothands",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "جيمر الصيف الهادئ 🎧☀️ [#164]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_videorewards2021blacksandals",
      "necklace-n_room32019headphones",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سكيت فلانيل سبورت 🛹⚡ [#165]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_2016snowboardpants",
      "shoes-n_converse",
      "hat-n_room32019riserbeaniewhite_1",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-n_basic2018malesquaresleepy",
      "eyebrow-n_basic2018newbrows07",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أمير الياقوت القرمزي 💎👑 [#166]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_whitelaceupdans",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "رحال الجينز والهودي الكول 🏙️🧢 [#167]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_starteritems2019cuffedjeansblack",
      "shoes-n_converse",
      "hat-n_room32019riserbeaniewhite_1",
      "necklace-n_room32019headphones",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_basic2018newbrows07",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "أناقة البوليفارد الهادئ 🌿🥐 [#168]",
    "itemIds": [
      "body-flesh",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "عاصفة الصقيع الزرقاء ❄️🌪️ [#169]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_soccershop2018bluecleats",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "necklace-n_room32019headphones",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "سيد الظلام القوطي المهيب 🖤👑 [#170]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gothatlantis2021meshcroptop",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "gloves-n_casinobothands",
      "hair_front-n_juneteenth2022nikanabeadedboxbraids",
      "hair_back-vipnew_f_06",
      "eye-n_basic2018goldshadow",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "ريترو برجر سكيت ستايل 🍔🛹 [#171]",
    "itemIds": [
      "body-flesh",
      "shirt-n_fastfoodskypass2023burgersweater",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_converse",
      "hat-n_room32019riserbeaniewhite_1",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "بليزر كلاسيك فينتج أنيق 🍷👔 [#172]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_friendlymonstersmarchskypass2022patchedpants",
      "shoes-n_whitelaceupdans",
      "glasses-n_starteritems201roundframesbrownhair",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_01_b",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "ستريت هودي الصقيع الأبيض ❄️🏙️ [#173]",
    "itemIds": [
      "body-flesh",
      "shirt-n_room32019denimjackethoodie",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_converse",
      "hair_front-n_arcticfriendsskypass2022frozentipsmale",
      "hair_back-n_arcticfriendsskypass2022frozentipsmale",
      "eye-n_decturquoise2020turquoiseeyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "حطاب الجبال العصري 🌲🪓 [#174]",
    "itemIds": [
      "body-flesh",
      "shirt-n_startercasualflannelshirtred",
      "pants-n_2016snowboardpants",
      "shoes-n_2016snowboardbootsblack",
      "hair_front-n_malenew16",
      "hair_back-n_malenew16",
      "eye-m_01bs",
      "eyebrow-n_12",
      "mouth-vip_n_01",
      "nose-n_basic2018newnose05",
      "freckle-n_westerncountrymusic2021cleftchin"
    ]
  },
  {
    "name": "جيمر الظلال التكتيكي 🎮🖤 [#175]",
    "itemIds": [
      "body-flesh",
      "shirt-n_gamerskypass2022ggshirt",
      "pants-n_gothanchorstore2022cargopants",
      "shoes-n_converse",
      "necklace-n_room32019headphones",
      "gloves-n_casinobothands",
      "hair_front-n_gothatlantis2021malehair",
      "hair_back-n_gothatlantis2021malehair",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "شاب المدينة الكاجوال 🏙️☕ [#176]",
    "itemIds": [
      "body-flesh",
      "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "pants-n_starteritems2019cuffedjeanswhite",
      "shoes-n_room32019socksneakersgrey",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_malenew05",
      "hair_back-n_malenew05",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_octhrsupport2024brashedbrows",
      "mouth-n_octhrsupport2024sweetlips",
      "nose-n_01",
      "freckle-n_registrationavatars2023contour"
    ]
  },
  {
    "name": "طقم الماستر الملكي النهائي 👑✨ [#177]",
    "itemIds": [
      "body-flesh",
      "shirt-n_hmjacketred",
      "pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever",
      "shoes-n_whitelaceupdans",
      "gloves-n_casinobothands",
      "glasses-n_room12019halfrimwhite",
      "hair_front-n_casualteenskypass2021shortcurls",
      "hair_back-n_casualteenskypass2021shortcurls",
      "eye-n_animecollection2018bishoneneyes",
      "eyebrow-n_dailyquest2024cutbrows",
      "mouth-basic2018chippermouth",
      "nose-n_basic2018newnose05",
      "freckle-n_registrationavatars2023contour"
    ]
  }
];

function extractHighriseItemId(text) {
  if (!text || typeof text !== 'string') return null;
  const str = text.trim();
  
  // 1. Check for URL parameter ?id=... or &id=...
  const urlParamMatch = str.match(/[?&]id=([a-zA-Z0-9_\-]+)/i);
  if (urlParamMatch) {
    return urlParamMatch[1];
  }

  // 2. Check for URL path /item/item_id
  const urlPathMatch = str.match(/\/item\/([a-zA-Z0-9_\-]+)/i);
  if (urlPathMatch) {
    return urlPathMatch[1];
  }

  // 3. Fallback: match standard Highrise Item ID pattern (e.g. hair_back-n_casualteenskypass2021shortcurls or shirt-n_hmjacketred)
  const idMatch = str.match(/([a-zA-Z0-9_]+-[a-zA-Z0-9_\-]+)/i);
  if (idMatch) {
    return idMatch[1];
  }

  return null;
}

// Highrise Emotes & Dance Map (Full Game Emotes with verified Highrise IDs)
// Highrise Emotes & Dance Map (User-curated Official Room Dances Catalog)
// Note: 0 is strictly a stop-dance command, not an emote!
const HIGHRISE_EMOTES_MAP = {
  1: { id: 'idle_layingdown2', nameAr: 'استلقاء واسترخاء 🛌' },
  2: { id: 'dance-smoothwalk', nameAr: 'مشية القمر السلسة 🌙' },
  3: { id: 'dance-tiktok8', nameAr: 'رقصة الحماس تيك توك 8 🔥' },
  4: { id: 'dance-orangejustice', nameAr: 'رقصة أورانج جاستس 🍊' },
  5: { id: 'emote-flexing', nameAr: 'استعراض القوة والعضلات 💪' },
  6: { id: 'emote-collab-tea-left', nameAr: 'رقصة جلسة (شاي ثنائية) ☕' },
  7: { id: 'idle-floorsleeping', nameAr: 'نوم على الأرض 💤' },
  8: { id: 'idle-toilet', nameAr: 'وضعية الحمام 🚽' },
  9: { id: 'sit-open', nameAr: 'رقصة ريست (جلسة مفتوحة) 🧘' },
  10: { id: 'idle-loop-sad', nameAr: 'بكاء وحزن مستمر 😢' },
  11: { id: 'dance-touch', nameAr: 'رقصة اللمسة 💫' },
  12: { id: 'idle-loop-happy', nameAr: 'فرح وسعادة مستمرة 😊' },
  13: { id: 'dance-tiktok11', nameAr: 'رقصة تيك توك 11 🎵' },
  14: { id: 'idle-uwu', nameAr: 'كيوت لطيف uwu 🥺' },
  15: { id: 'emote-teleporting', nameAr: 'انطلاق وطاقة التليبروت ⚡' },
  16: { id: 'emote-ascension', nameAr: 'صعود وسحر الطيران 🔮' },
  17: { id: 'idle-loop-annoyed', nameAr: 'انزعاج وتذمر 😒' },
  18: { id: 'dance-tiktok9', nameAr: 'رقصة تيك توك 9 🎶' },
  19: { id: 'dance-duckwalk', nameAr: 'رقصة البطة الشهيرة 🦆' },
  20: { id: 'dance-pinguin', nameAr: 'رقصة البطريق 🐧' },
  21: { id: 'emote-model', nameAr: 'استعراض عارضي الأزياء 📸' },
  22: { id: 'dance-employee', nameAr: 'رقصة الموظف الكادح 💼' },
  23: { id: 'idle_singing', nameAr: 'غناء المايك 🎤' },
  24: { id: 'emote-ascension-alt2', nameAr: 'صعود سحري متقدم 2 ✨' },
  27: { id: 'emote-threadexchange-star', nameAr: 'رقصة نجم ⭐' },
  30: { id: 'emote-adoringfans', nameAr: 'تحية المعجبين 🌟' },
  33: { id: 'emote-ascension-alt1', nameAr: 'صعود سحري متقدم 1 🪄' },
  34: { id: 'dance-fruity', nameAr: 'رقصة مرحة منعشة 🍇' },
  40: { id: 'idle-hero', nameAr: 'وقفة البطل الخارق 🦸' },
  41: { id: 'emote-slap', nameAr: 'صفعة وكف مرح 🖐️', targeted: true },
  43: { id: 'emote-gravity', nameAr: 'انعدام الجاذبية والطفو 🌌' },
  44: { id: 'dance-metal', nameAr: 'رقصة الروك والميتال 🎸' },
  45: { id: 'idle-howl', nameAr: 'عواء الذئب 🐺' },
  46: { id: 'emote-snake', nameAr: 'حركة الثعبان 🐍' },
  55: { id: 'emoji-punch', nameAr: 'لكمة وضربة قوية 🥊' },
  58: { id: 'emote-gangnam', nameAr: 'رقصة غانغام ستايل 🕺' },
  59: { id: 'emoji-halo', nameAr: 'هالة الملاك الطاهر 😇' },
  61: { id: 'idle-posh', nameAr: 'وقفة راقية فخمة 🎩' },
  63: { id: 'emote-stargazer', nameAr: 'تأمل النجوم والفضاء 🔭' },
  68: { id: 'emote-gordonshuffle', nameAr: 'شافل غوردون ⚡' },
  78: { id: 'idle-floorsleeping2', nameAr: 'رقصة ريلاكس (نوم واسترخاء) 😴' },
  90: { id: 'idle-lookup', nameAr: 'نظر للأعلى وتأمل ☁️' },
  91: { id: 'dance-shuffle', nameAr: 'رقصة الشافل الاحترافية 👣' },
  92: { id: 'emote-float', nameAr: 'طفو في الهواء 🪂' },
  93: { id: 'emote-cute', nameAr: 'حركة كيوت ناعمة 💖' },
  96: { id: 'emote-pose10', nameAr: 'وضعية عصرية 10 🕶️' },
  97: { id: 'emote-frustrated', nameAr: 'إحباط وتوتر شديد 😤' },
  98: { id: 'emote-bunnyhop', nameAr: 'رقصة ارنب 🐰' },
  99: { id: 'emote-greedy', nameAr: 'رقصة الطمع والذهب 💰' },
  100: { id: 'emote-solo-tea-left', nameAr: 'جلسة شاي فردية يسار 🍵' },
  101: { id: 'emote-solo-tea-right', nameAr: 'جلسة شاي فردية يمين 🫖' },
  103: { id: 'emote-wink-star', nameAr: 'غمزة النجوم اللامعة ✨' },
  104: { id: 'dance-russian', nameAr: 'رقصة روسية شعبية 🇷🇺' },
  105: { id: 'emote-snowball', nameAr: 'رمي كرة ثلجية ☃️' },
  106: { id: 'emote-spiderman', nameAr: 'رقصة عنكبوت (سبايدرمان) 🕷️' },
  107: { id: 'emote-sheephop', nameAr: 'قفزة الخروف اللطيفة 🐑' },
  108: { id: 'emoji-gagging', nameAr: 'حركة الغثيان 🤢' },
  109: { id: 'emote-hot', nameAr: 'حر شديد وتعرق 🥵' },
  111: { id: 'emote-confused', nameAr: 'حيرة وعدم فهم ❓' },
  112: { id: 'emoji-naughty', nameAr: 'حركة المشاكسة والخبث 😈' },
  113: { id: 'emote-shrink', nameAr: 'انكماش وصغر الحجم 🔬' },
  114: { id: 'idle-enthusiastic', nameAr: 'حماس وتشجيع كبير 🎉' },
  115: { id: 'emote-modelwalk', nameAr: 'رقصة موديل 👠' },
  116: { id: 'emote-scuba-dance', nameAr: 'رقصة سكوبا 🤿' },
  117: { id: 'emote-hairsweep', nameAr: 'تصفيف ومسح الشعر 💇' },
  118: { id: 'dance-true-heart', nameAr: 'رقصة القلب الصادق ❤️' },
  119: { id: 'emote-theatrical', nameAr: 'رقصة مسرحية درامية 🎭' },
  120: { id: 'emote-punkguitar', nameAr: 'رقصة كيتار 🎸' },
  121: { id: 'sit-idle-laidBack', nameAr: 'رقصة جلسة شاي ☕' },
  122: { id: 'sit-idle-laidBack', nameAr: 'رقصة rest 🛌' }
};

// Named Dance Shortcuts requested directly by user
const BUILTIN_DANCE_SHORTCUTS = {
  'جلسة شاي': { id: 'sit-idle-laidBack', nameAr: 'رقصة جلسة شاي ☕', num: 121 },
  'جلسه شاي': { id: 'sit-idle-laidBack', nameAr: 'رقصة جلسة شاي ☕', num: 121 },
  'عنكبوت': { id: 'emote-spiderman', nameAr: 'رقصة عنكبوت 🕷️', num: 106 },
  'نجم': { id: 'emote-threadexchange-star', nameAr: 'رقصة نجم ⭐', num: 27 },
  'كيتار': { id: 'emote-punkguitar', nameAr: 'رقصة كيتار 🎸', num: 120 },
  'جيتار': { id: 'emote-punkguitar', nameAr: 'رقصة كيتار 🎸', num: 120 },
  'ارنب': { id: 'emote-bunnyhop', nameAr: 'رقصة ارنب 🐰', num: 98 },
  'أرنب': { id: 'emote-bunnyhop', nameAr: 'رقصة ارنب 🐰', num: 98 },
  'موديل': { id: 'emote-modelwalk', nameAr: 'رقصة موديل 👠', num: 115 },
  'سكوبا': { id: 'emote-scuba-dance', nameAr: 'رقصة سكوبا 🤿', num: 116 },
  'جلسة': { id: 'emote-collab-tea-left', nameAr: 'رقصة جلسة ☕', num: 6 },
  'جلسه': { id: 'emote-collab-tea-left', nameAr: 'رقصة جلسة ☕', num: 6 },
  'ريست': { id: 'sit-open', nameAr: 'رقصة ريست 🧘', num: 9 },
  'ريلاكس': { id: 'idle-floorsleeping2', nameAr: 'رقصة ريلاكس 😴', num: 78 },
  'rest': { id: 'sit-idle-laidBack', nameAr: 'رقصة rest 🛌', num: 122 }
};

// Arabic text & emoji normalization helpers for clean outfit and chat matching
function stripEmojisAndSymbols(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}]/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeArabicText(str) {
  if (!str) return '';
  return str
    .replace(/[\u064B-\u065F\u0670]/g, '') // remove Arabic tashkeel / harakat
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .trim();
}

function cleanOutfitSearchText(str) {
  return normalizeArabicText(stripEmojisAndSymbols(str));
}

// Emote Extraction Helper
function extractEmoteIdFromInput(input) {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();
  const urlParamMatch = str.match(/[?&]id=([a-zA-Z0-9_\-]+)/i);
  if (urlParamMatch) return urlParamMatch[1];
  const urlPathMatch = str.match(/\/item\/([a-zA-Z0-9_\-]+)/i);
  if (urlPathMatch) return urlPathMatch[1];
  // Direct clean emote string id (must contain letters and at least one hyphen/underscore)
  const cleanIdMatch = str.match(/^([a-zA-Z0-9]+[_\-][a-zA-Z0-9_\-]+)$/i);
  if (cleanIdMatch) return cleanIdMatch[1];
  const insideMatch = str.match(/\b((?:dance|emote|pose|idle|sit|emoji)[_\-][a-zA-Z0-9_\-]+|[a-zA-Z0-9]+[_\-][a-zA-Z0-9_\-]+)\b/i);
  if (insideMatch) return insideMatch[1];
  const directIdMatch = str.match(/^([a-zA-Z0-9_-]+)$/i);
  if (directIdMatch && !directIdMatch[1].startsWith('http') && (directIdMatch[1].includes('-') || directIdMatch[1].includes('_'))) return directIdMatch[1];
  return null;
}

// Find slot number for a manually assigned custom emote to prevent duplicate dance mappings
// ملاحظة هامة: نظام تجنب التكرار ينطبق فقط وحصرياً على الرقصات التي يتم تعيينها يدوياً (Custom Emotes)
function findManualEmoteSlot(emoteStringId, ignoreSlotNum = null) {
  if (!emoteStringId) return null;
  const targetId = emoteStringId.toLowerCase().trim();

  // 1. فحص قائمة الرقصات المعينة يدوياً فقط
  const customList = getGlobalCustomEmotes();
  if (Array.isArray(customList)) {
    const customMatch = customList.find(x => 
      x && x.emoteStringId && 
      x.emoteStringId.toLowerCase().trim() === targetId &&
      (ignoreSlotNum === null || Number(x.id) !== Number(ignoreSlotNum))
    );
    if (customMatch && customMatch.id !== undefined && customMatch.id !== null) {
      return Number(customMatch.id);
    }
  }

  return null;
}

function findOriginalEmoteSlot(emoteStringId, ignoreSlotNum = null) {
  return findManualEmoteSlot(emoteStringId, ignoreSlotNum);
}

// Telemetry & Supervision State
const activeUserDanceTimers = new Map();
// Active User Dance Loops (cleanUsername -> { username, targetUserId, emoteStringId, emoteNum, nameAr, durationMs, timer, isPausedForReaction, cancelled: false })
const activeUserDanceLoops = new Map();

function clearUserDanceLoop(userKey) {
  if (!userKey) return;
  const cleanKey = String(userKey).replace('@', '').toLowerCase().trim();
  
  if (activeUserDanceLoops.has(cleanKey)) {
    const entry = activeUserDanceLoops.get(cleanKey);
    if (entry) {
      entry.cancelled = true;
      if (entry.timer) {
        clearInterval(entry.timer);
        clearTimeout(entry.timer);
      }
    }
    activeUserDanceLoops.delete(cleanKey);
  }

  if (activeUserDanceTimers.has(cleanKey)) {
    clearInterval(activeUserDanceTimers.get(cleanKey));
    activeUserDanceTimers.delete(cleanKey);
  }
}
let botPermanentDanceTimer = null;
let currentPermanentEmoteId = null;
let botRandomDanceQueue = [];
let botRandomDanceIndex = 0;

function clearBotPermanentDanceTimer() {
  if (botPermanentDanceTimer) {
    clearTimeout(botPermanentDanceTimer);
    clearInterval(botPermanentDanceTimer);
    botPermanentDanceTimer = null;
  }
}

// Extract pool of manually added custom emotes strictly for the bot's random dance mode
function getBotCustomEmotesPool() {
  const pool = [];
  const customList = getGlobalCustomEmotes() || botConfig?.customEmotes || [];

  if (Array.isArray(customList) && customList.length > 0) {
    for (const item of customList) {
      if (item && item.emoteStringId && typeof item.emoteStringId === 'string') {
        const cleanId = item.emoteStringId.trim();
        if (cleanId && !pool.includes(cleanId)) {
          pool.push(cleanId);
        }
      }
    }
  }

  if (pool.length > 0) {
    return pool;
  }

  // Safe fallback only if no manual custom emotes exist in the system
  return [
    'dance-duckwalk',
    'dance-tiktok8',
    'dance-voguehands',
    'dance-macarena',
    'dance-shoppingcart',
    'dance-russian',
    'dance-smoothwalk',
    'dance-aerobics',
    'dance-floss',
    'dance-orangejustice'
  ];
}

// Recursive loop for bot random non-repeating dances from manually added emotes
function triggerNextBotRandomDance() {
  const pConfig = botConfig?.botPermanentDance;
  if (!pConfig || pConfig.enabled === false || pConfig.mode !== 'random') {
    return;
  }
  const pool = getBotCustomEmotesPool();
  if (!pool || pool.length === 0) return;

  if (botRandomDanceQueue.length === 0 || botRandomDanceIndex >= botRandomDanceQueue.length) {
    botRandomDanceQueue = shuffleDanceZoneArray(pool);
    botRandomDanceIndex = 0;
  }

  const emoteId = botRandomDanceQueue[botRandomDanceIndex];
  botRandomDanceIndex++;
  currentPermanentEmoteId = emoteId;

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    safeSendWebSocket({
      _type: 'EmoteRequest',
      emote_id: emoteId,
      rid: `bot_perm_random_${emoteId}_${Date.now()}`
    });
  }

  const durationMs = getEmoteDurationMs(emoteId);
  clearBotPermanentDanceTimer();
  botPermanentDanceTimer = setTimeout(() => {
    triggerNextBotRandomDance();
  }, durationMs);
}

// Recursive loop for bot specific dance
function triggerBotSpecificLoop() {
  const pConfig = botConfig?.botPermanentDance;
  if (!pConfig || pConfig.enabled === false || pConfig.mode !== 'specific') {
    return;
  }
  const emoteId = pConfig.emoteStringId;
  if (!emoteId) return;
  currentPermanentEmoteId = emoteId;

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    safeSendWebSocket({
      _type: 'EmoteRequest',
      emote_id: emoteId,
      rid: `bot_perm_specific_${emoteId}_${Date.now()}`
    });
  }

  const durationMs = getEmoteDurationMs(emoteId);
  clearBotPermanentDanceTimer();
  botPermanentDanceTimer = setTimeout(() => {
    triggerBotSpecificLoop();
  }, durationMs);
}

function startBotPermanentDance() {
  clearBotPermanentDanceTimer();

  const pConfig = botConfig?.botPermanentDance;
  if (!pConfig || pConfig.enabled === false) {
    return;
  }

  if (pConfig.mode === 'random') {
    botRandomDanceQueue = [];
    botRandomDanceIndex = 0;
    triggerNextBotRandomDance();
    sendLog('info', `💃 رقصات البوت العشوائية الدائمة نشطة (مجموعة الرقصات المضافة يدوياً دون تكرار).`);
  } else if (pConfig.mode === 'specific' || pConfig.emoteStringId) {
    triggerBotSpecificLoop();
    sendLog('info', `💃 رقصة البوت الدائمة نشطة على (${pConfig.emoteStringId}) برقم #${pConfig.emoteNumber || ''} بتكرار لا ينتهي.`);
  }
}

function stopBotPermanentDance() {
  clearBotPermanentDanceTimer();
  botRandomDanceQueue = [];
  botRandomDanceIndex = 0;
  currentPermanentEmoteId = null;

  botConfig.botPermanentDance = {
    enabled: false,
    mode: 'none'
  };

  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  try {
    if (process.send) {
      process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig });
    }
  } catch (e) {}

  sendLog('info', '⏹️ تم إيقاف رقص وتكرار البوت بالكامل وحفظ الحالة.');
}

let resumePermanentDanceTimeout = null;

// Plays an emote on the bot once (single execution / without repeating), smoothly pausing the permanent dance loop if active and restoring it cleanly
function playBotEmoteOnce(emoteStringId, durationMs = 4500) {
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) return;

  // 1. Temporarily pause permanent dance timer so the single emote plays completely without interruption
  clearBotPermanentDanceTimer();
  if (resumePermanentDanceTimeout) {
    clearTimeout(resumePermanentDanceTimeout);
    resumePermanentDanceTimeout = null;
  }

  // 2. Dispatch EmoteRequest to Highrise for the bot
  const payload = {
    _type: 'EmoteRequest',
    emote_id: emoteStringId,
    rid: `bot_emote_once_${emoteStringId}_${Date.now()}`
  };
  if (botMeta?.botUserId) {
    payload.target_user_id = botMeta.botUserId;
  }
  safeSendWebSocket(payload);

  // 3. Resume permanent dance loop after the emote animation duration finishes (if permanent dance is enabled)
  resumePermanentDanceTimeout = setTimeout(() => {
    resumePermanentDanceTimeout = null;
    const pConfig = botConfig?.botPermanentDance;
    if (pConfig && pConfig.enabled === true) {
      startBotPermanentDance();
    }
  }, durationMs);
}

// ============================================================================
// 💃 DANCE ZONE ENGINE (نظام مناطق الرقص العشوائية غير المكررة في حلقة لا نهائية)
// ============================================================================

// State tracking for active players inside dance zones
const activeDanceZoneUsers = new Map(); // usernameLower -> { username, userId, currentZoneId, shuffledQueue, queueIndex, timer }
let danceZoneCheckInterval = null;

// Extract full pool of emotes prioritising manually added custom emotes hosted in site
function getDanceZoneEmotesPool() {
  const pool = [];
  const customList = getGlobalCustomEmotes() || botConfig?.customEmotes || [];

  if (Array.isArray(customList) && customList.length > 0) {
    for (const item of customList) {
      if (item && item.emoteStringId && typeof item.emoteStringId === 'string') {
        const cleanId = item.emoteStringId.trim();
        if (cleanId && !pool.includes(cleanId)) {
          pool.push(cleanId);
        }
      }
    }
  }

  // If no custom emotes added yet or pool is small, supplement with core Highrise dances
  if (pool.length < 3) {
    const fallbackDances = [
      'dance-duckwalk',
      'dance-tiktok8',
      'dance-voguehands',
      'dance-macarena',
      'dance-shoppingcart',
      'dance-russian',
      'dance-smoothwalk',
      'dance-aerobics',
      'dance-floss',
      'dance-orangejustice',
      'dance-pennywise',
      'dance-zombie',
      'dance-rockout',
      'dance-tiktok2',
      'dance-handsintheair',
      'dance-creepypuppet'
    ];
    for (const d of fallbackDances) {
      if (!pool.includes(d)) pool.push(d);
    }
  }

  return pool;
}

// Fisher-Yates shuffle algorithm for true non-repeating random dance order
function shuffleDanceZoneArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Check if a player's coordinates lie inside ANY active dance zone
function isPlayerInAnyDanceZone(player) {
  if (!player || !player.position || !botConfig.danceZones) return false;
  if (typeof botConfig.danceZones !== 'object' || Object.keys(botConfig.danceZones).length === 0) return false;
  const px = Number(player.position.x);
  const py = Number(player.position.y);
  const pz = Number(player.position.z);
  if (isNaN(px) || isNaN(pz)) return false;

  for (const [zId, zone] of Object.entries(botConfig.danceZones)) {
    if (!zone || typeof zone.x === 'undefined' || zone.x === null) continue;
    const zx = Number(zone.x);
    const zy = Number(zone.y) || 0;
    const zz = Number(zone.z);
    if (isNaN(zx) || isNaN(zz)) continue;

    // Spot radius: tight and precise spot radius (default 1.1 tiles)
    const radius = typeof zone.radius !== 'undefined' ? Number(zone.radius) : 1.1;
    const dx = px - zx;
    const dz = pz - zz;
    const dy = Math.abs(py - zy);
    const distHorizontal = Math.sqrt(dx * dx + dz * dz);
    
    // Strict match: horizontal distance within radius and vertical height within 1.2
    if (distHorizontal <= radius && dy <= 1.2) {
      return zId;
    }
  }
  return false;
}

// Start infinite random non-repeating dance loop for a player in a dance zone
function startUserDanceZone(player, zoneId) {
  if (!player || !player.username) return;
  const cleanUser = player.username.toLowerCase().replace('@', '').trim();
  const realId = player.id || resolveRealUserId(player.id, player.username);

  // If already dancing in this zone, just keep running
  if (activeDanceZoneUsers.has(cleanUser)) {
    const existing = activeDanceZoneUsers.get(cleanUser);
    existing.currentZoneId = zoneId;
    return;
  }

  const pool = getDanceZoneEmotesPool();
  if (pool.length === 0) return;

  const shuffled = shuffleDanceZoneArray(pool);
  const state = {
    username: player.username,
    userId: realId,
    currentZoneId: zoneId,
    shuffledQueue: shuffled,
    queueIndex: 0,
    timer: null
  };

  activeDanceZoneUsers.set(cleanUser, state);
  sendLog('info', `💃🎶 دخل اللاعب @${player.username} منطقة/نقطة الرقص #${zoneId} وبدأ حلقة رقص غير مكررة (${shuffled.length} رقصة).`);
  playNextDanceZoneEmote(cleanUser);
}

// Play next emote from shuffled queue, and re-shuffle at queue end for infinite loop
function playNextDanceZoneEmote(cleanUser) {
  if (!activeDanceZoneUsers.has(cleanUser)) return;
  const entry = activeDanceZoneUsers.get(cleanUser);

  // Verify player is still present in room
  const player = roomPlayers.get(cleanUser);
  if (!player || !player.position) {
    stopUserDanceZone(cleanUser, false);
    return;
  }

  // Strict check: Verify player is STILL inside a dance zone right now
  const activeZoneId = isPlayerInAnyDanceZone(player);
  if (activeZoneId === false) {
    stopUserDanceZone(cleanUser, true);
    return;
  }
  entry.currentZoneId = activeZoneId;

  // If entire cycle finished, reshuffle array to begin next infinite cycle without immediate repeats
  if (entry.queueIndex >= entry.shuffledQueue.length) {
    const pool = getDanceZoneEmotesPool();
    entry.shuffledQueue = shuffleDanceZoneArray(pool);
    entry.queueIndex = 0;
  }

  const currentEmoteId = entry.shuffledQueue[entry.queueIndex];
  entry.queueIndex++;

  const targetUid = entry.userId || player.id || resolveRealUserId(player.id, entry.username);
  if (targetUid) {
    emoteTargetUser(targetUid, entry.username, currentEmoteId);
  }

  const durationMs = getEmoteDurationMs(currentEmoteId);
  if (entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }

  entry.timer = setTimeout(() => {
    // Re-check position immediately before executing next step
    const currentPlayer = roomPlayers.get(cleanUser);
    if (!currentPlayer || isPlayerInAnyDanceZone(currentPlayer) === false) {
      stopUserDanceZone(cleanUser, true);
    } else {
      playNextDanceZoneEmote(cleanUser);
    }
  }, durationMs);
}

// Stop dancing immediately when exiting a dance zone or when zone is deleted
function stopUserDanceZone(username, sendStopEmote = false) {
  const cleanUser = (username || '').toLowerCase().replace('@', '').trim();
  if (!cleanUser) return;

  const entry = activeDanceZoneUsers.get(cleanUser);
  if (entry && entry.timer) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
  activeDanceZoneUsers.delete(cleanUser);

  // Note: We deliberately DO NOT delete activeUserDanceLoops or activeUserDanceTimers here.
  // Manual dance loops like "loop 1" are explicitly commanded by the user and must not be killed when moving outside dance zones!

  if (entry) {
    sendLog('info', `🛑 توقف اللاعب @${entry.username || cleanUser} عن رقصة المنطقة (خروج من النطاق/حذف المنطقة).`);
  }
}

// Check single player against dance zones
function checkPlayerDanceZones(player) {
  if (!player || !player.username) return;
  const cleanUser = player.username.toLowerCase().replace('@', '').trim();
  const matchedZoneId = isPlayerInAnyDanceZone(player);

  if (matchedZoneId !== false) {
    startUserDanceZone(player, matchedZoneId);
  } else {
    if (activeDanceZoneUsers.has(cleanUser)) {
      stopUserDanceZone(cleanUser, true);
    }
  }
}

// Global scan across all players and dancing users
function checkAllPlayersDanceZones() {
  // 1. Scan active dancing users in activeDanceZoneUsers first
  for (const cleanUser of Array.from(activeDanceZoneUsers.keys())) {
    const player = roomPlayers.get(cleanUser);
    if (!player || !player.position || isPlayerInAnyDanceZone(player) === false) {
      stopUserDanceZone(cleanUser, true);
    }
  }

  // 2. Scan all players currently in room
  if (roomPlayers && roomPlayers.size > 0) {
    for (const player of roomPlayers.values()) {
      checkPlayerDanceZones(player);
    }
  }
}

// Start continual background zone monitoring (300ms ultra-responsive check)
if (danceZoneCheckInterval) clearInterval(danceZoneCheckInterval);
danceZoneCheckInterval = setInterval(checkAllPlayersDanceZones, 300);

let lastPingTime = Date.now();
let lastPongTime = Date.now();
let pingLatencyMs = 38;
connectedAtTime = Date.now();
let totalReconnectCount = 0;
let totalCommandsExecuted = 0;
let watchdogInterval = null;

function performDanceEmote(numOrQuery, triggeredByUsername, senderUserId = null, loop = false, specificEmoteStringId = null) {
  const normInput = normalizeArabicNumerals(String(numOrQuery || '')).trim();
  const cleanStr = normInput.toLowerCase();
  const usernameKey = (triggeredByUsername || 'user').toLowerCase();

  // Determine Highrise user ID for the target dancer (player who sent command or user in room)
  let targetUserId = resolveRealUserId(senderUserId, triggeredByUsername);
  if (!targetUserId && triggeredByUsername && triggeredByUsername !== 'الموقع' && triggeredByUsername !== botMeta?.botRealName) {
    const cleanUser = triggeredByUsername.replace('@', '').trim().toLowerCase();
    const p = roomPlayers.get(cleanUser);
    if (p && p.id && !String(p.id).startsWith('usr_')) {
      targetUserId = String(p.id).trim();
    }
  }

  // If still no targetUserId (e.g. action triggered from الموقع / dashboard), target the room owner or active player in the room!
  if (!targetUserId) {
    const ownerUsername = (botConfig?.owner || 'xzrzo_obanx').toLowerCase();
    const ownerPlayer = Array.from(roomPlayers.values()).find(p => p.username && (p.username.toLowerCase() === ownerUsername || p.username.toLowerCase() === 'xzrzo_obanx'));
    if (ownerPlayer && ownerPlayer.id && !String(ownerPlayer.id).startsWith('usr_bot')) {
      targetUserId = String(ownerPlayer.id).trim();
      triggeredByUsername = ownerPlayer.username;
    } else {
      const humanPlayer = Array.from(roomPlayers.values()).find(p => p.id && p.id !== botMeta?.botId && !String(p.id).startsWith('usr_bot'));
      if (humanPlayer && humanPlayer.id) {
        targetUserId = String(humanPlayer.id).trim();
        triggeredByUsername = humanPlayer.username;
      }
    }
  }

  // Clear existing dance loop and timers for this specific user
  const userKeysToClear = [
    usernameKey,
    (triggeredByUsername || '').toLowerCase().trim(),
    targetUserId,
    senderUserId
  ].filter(Boolean);

  for (const k of userKeysToClear) {
    clearUserDanceLoop(k);
    if (activeUserDanceTimers.has(k)) {
      clearInterval(activeUserDanceTimers.get(k));
      activeUserDanceTimers.delete(k);
    }
    if (typeof activeDanceLoops !== 'undefined' && activeDanceLoops.has(k)) {
      clearInterval(activeDanceLoops.get(k));
      activeDanceLoops.delete(k);
    }
  }

  if (typeof stopUserDanceZone === 'function') {
    stopUserDanceZone(usernameKey, false);
  }

  // Stop commands: 0, stop, توقف, وقف, ايقاف, إيقاف
  const parsedNum = parseInt(cleanStr, 10);
  const isStopCommand = 
    cleanStr === '0' || cleanStr === '٠' || cleanStr === '!0' || cleanStr === '/0' || cleanStr === '#0' ||
    parsedNum === 0 ||
    /^(?:!|\/|#)?(?:رقصة|رقصه|رقص|ارقص|ارقصي|حركية|حركيه|حركة|حركه|loop|لوب|تكرار|كرر)?\s*(?:0|٠|توقف|وقف|stop|ايقاف|إيقاف)$/i.test(cleanStr) ||
    cleanStr === 'توقف' || cleanStr === 'وقف' || cleanStr === 'ايقاف' || cleanStr === 'إيقاف' || cleanStr === 'stop' ||
    cleanStr === 'توقف رقص' || cleanStr === 'وقف رقص' || cleanStr === 'ايقاف رقص' || cleanStr === 'إيقاف رقص' ||
    cleanStr === 'توقف الرقص' || cleanStr === 'وقف الرقص' || cleanStr === 'ايقاف الرقص' || cleanStr === 'إيقاف الرقص';

  if (isStopCommand) {
    if (typeof stopUserDanceZone === 'function') {
      stopUserDanceZone(usernameKey, false);
    }
    for (const k of userKeysToClear) {
      clearUserDanceLoop(k);
      if (activeUserDanceTimers.has(k)) {
        clearInterval(activeUserDanceTimers.get(k));
        activeUserDanceTimers.delete(k);
      }
      if (typeof activeDanceLoops !== 'undefined' && activeDanceLoops.has(k)) {
        clearInterval(activeDanceLoops.get(k));
        activeDanceLoops.delete(k);
      }
    }

    // No TeleportRequest: Teleporting/jumping when stopping is removed per user instruction. Only stop the dance repeat loops.

    // Stop all dance repeat loops and dance zone intervals completely
    if (botPermanentDanceTimer) {
      clearInterval(botPermanentDanceTimer);
      botPermanentDanceTimer = null;
    }

    // Absolutely NO EmoteRequest here: in Highrise, EmoteRequest triggers an animation which causes '0' to be perceived as a dance!
    // Stopping repeat loops and dance timers completely stops repeat and dances cleanly without playing any emote.
    if (triggeredByUsername === 'الموقع' && (!targetUserId || targetUserId === botMeta?.botId)) {
      sendLog('info', '⏹️ تم إيقاف رقصة البوت من لوحة التحكم.');
    } else {
      // Execute stop silently without reply message
      sendLog('info', `⏹️ تم إيقاف تكرار ورقصات المستخدم @${triggeredByUsername} بالرقم 0 بنجاح بدون رد.`);
    }
    return;
  }

  let emoteStringId = specificEmoteStringId || null;
  let nameAr = '';
  let emoteNum = parseInt(cleanStr, 10);

  // Robust Custom Emotes recovery: merge global storage and botConfig
  const globalCustomList = getGlobalCustomEmotes() || [];
  const localCustomList = botConfig?.customEmotes || [];
  const customList = [...globalCustomList];
  for (const item of localCustomList) {
    if (item && !customList.some(g => Number(g.id) === Number(item.id))) {
      customList.push(item);
    }
  }

  // ==========================================
  // PRIORITY 1: Check Custom & Manual Emotes (If specific string not passed)
  // ==========================================
  if (!emoteStringId) {
    // A) Match by Trigger Word (e.g. "ريست", "نجم", "سكوبا", "موديل", "شبح")
    const customByWord = customList.find(c => c.triggerWord && c.triggerWord.toLowerCase().trim() === cleanStr);
    if (customByWord) {
      emoteStringId = customByWord.emoteStringId;
      nameAr = customByWord.nameAr || `رقصة ${customByWord.triggerWord}`;
      emoteNum = Number(customByWord.id);
      loop = true; // Auto-loop continuously when triggered by word shortcut
    }

    // B) Match by Number if not matched by word
    if (!emoteStringId && !isNaN(emoteNum)) {
      const customByNum = customList.find(c => Number(c.id) === Number(emoteNum));
      if (customByNum) {
        emoteStringId = customByNum.emoteStringId;
        nameAr = customByNum.nameAr || `رقصة مخصصة #${customByNum.id}`;
      }
    }

    // Ensure HIGHRISE_EMOTES_MAP stays synchronized for this custom emote slot
    if (emoteStringId && !isNaN(emoteNum)) {
      HIGHRISE_EMOTES_MAP[Number(emoteNum)] = {
        id: emoteStringId,
        nameAr: nameAr || `رقصة #${emoteNum}`
      };
    }

    // C) Match by URL or Direct Emote ID in text
    if (!emoteStringId) {
      const extractedFromText = extractEmoteIdFromInput(cleanStr);
      if (extractedFromText) {
        emoteStringId = extractedFromText;
        nameAr = `رقصة ${extractedFromText}`;
        if (isNaN(emoteNum)) emoteNum = 1;
      }
    }
  }

  // ==========================================
  // PRIORITY 2: Emote Limits Check
  // ==========================================
  const limitCfg = botConfig?.emoteLimit;
  if (!isNaN(emoteNum) && limitCfg && limitCfg.enabled && limitCfg.maxLimit > 0) {
    if (emoteNum > limitCfg.maxLimit) {
      let limitMsg = limitCfg.limitMessage || '⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!';
      limitMsg = limitMsg
        .replace(/{user}/g, triggeredByUsername || 'عزيزي')
        .replace(/{max}/g, String(limitCfg.maxLimit))
        .replace(/{num}/g, String(emoteNum));

      sendChatMessage(limitMsg, '#E74C3C');
      sendLog('warn', `⚠️ طلب @${triggeredByUsername} رقصة #${emoteNum} وتتجاوز الحد الأقصى (${limitCfg.maxLimit})`);
      return;
    }
  }

  // ==========================================
  // PRIORITY 3: Default Built-In Automatic Emotes Catalog
  // ==========================================
  if (!emoteStringId) {
    const freeKeys = Object.keys(HIGHRISE_EMOTES_MAP).filter(k => k !== '0' && !isPaidHighriseEmote(HIGHRISE_EMOTES_MAP[k]?.id));
    const totalEmotesCount = freeKeys.length;

    if (isNaN(emoteNum)) {
      if (cleanStr === 'عشوائي' || cleanStr === 'random' || cleanStr === 'تغيير' || cleanStr === 'غير') {
        const randKey = freeKeys[Math.floor(Math.random() * freeKeys.length)] || '4';
        emoteNum = parseInt(randKey, 10);
      } else {
        const entry = Object.entries(HIGHRISE_EMOTES_MAP).find(([k, v]) => 
          (v.nameAr && v.nameAr.toLowerCase().includes(cleanStr)) || (v.id && v.id.toLowerCase().includes(cleanStr))
        );
        if (entry) {
          emoteNum = parseInt(entry[0], 10);
        } else {
          emoteNum = 4; // Default Hot Dance (K-Pop)
        }
      }
    }

    const emoteInfo = HIGHRISE_EMOTES_MAP[emoteNum] || HIGHRISE_EMOTES_MAP[((Math.abs(emoteNum) - 1) % totalEmotesCount) + 1] || {
      id: 'dance-kpop',
      nameAr: `رقصة رقم #${emoteNum} 💃`
    };

    emoteStringId = emoteInfo.id;
    nameAr = emoteInfo.nameAr;
  }

  const sendEmoteWs = () => {
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      let effectiveTargetId = targetUserId;
      if (triggeredByUsername && triggeredByUsername !== 'الموقع') {
        const cleanUser = triggeredByUsername.replace('@', '').trim().toLowerCase();
        const p = roomPlayers.get(cleanUser);
        if (p && p.id && !String(p.id).startsWith('usr_')) {
          effectiveTargetId = String(p.id).trim();
        }
      }

      if (effectiveTargetId) {
        // The USER is the one dancing in the room!
        safeSendWebSocket({
          _type: 'EmoteRequest',
          target_user_id: effectiveTargetId,
          user_id: effectiveTargetId,
          emote_id: emoteStringId,
          rid: 'emote_user_' + effectiveTargetId + '_' + Date.now()
        });
      } else {
        // Fallback only if no target user exists (e.g. direct test on bot from site)
        safeSendWebSocket({
          _type: 'EmoteRequest',
          emote_id: emoteStringId,
          rid: 'emote_bot_' + Date.now()
        });
      }
    }
  };

  sendEmoteWs();

  if (loop) {
    // Set dance loop repeat cycle to exactly 8 seconds (8000ms) per user request
    const danceDurationMs = 8000;

    const loopEntry = {
      username: triggeredByUsername,
      cleanUser: usernameKey,
      targetUserId: targetUserId,
      emoteStringId: emoteStringId,
      emoteNum: emoteNum,
      nameAr: nameAr,
      durationMs: danceDurationMs,
      timer: null,
      isPausedForReaction: false,
      cancelled: false
    };

    loopEntry.timer = setInterval(() => {
      if (loopEntry.cancelled) {
        clearInterval(loopEntry.timer);
        return;
      }
      if (loopEntry.isPausedForReaction) return;

      // Dynamically resolve targetUserId from current room players if available
      let currentTargetId = loopEntry.targetUserId;
      if (loopEntry.username && loopEntry.username !== 'الموقع') {
        const cleanUser = loopEntry.username.replace('@', '').trim().toLowerCase();
        const p = roomPlayers.get(cleanUser);
        if (p && p.id && !String(p.id).startsWith('usr_')) {
          currentTargetId = String(p.id).trim();
          loopEntry.targetUserId = currentTargetId;
        }
      }

      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        if (currentTargetId) {
          safeSendWebSocket({
            _type: 'EmoteRequest',
            target_user_id: currentTargetId,
            user_id: currentTargetId,
            emote_id: loopEntry.emoteStringId,
            rid: `loop_${loopEntry.cleanUser}_${Date.now()}`
          });
        }
      }
    }, danceDurationMs);

    activeUserDanceLoops.set(usernameKey, loopEntry);
    if (targetUserId) {
      activeUserDanceLoops.set(String(targetUserId).toLowerCase(), loopEntry);
    }
    activeUserDanceTimers.set(usernameKey, loopEntry.timer);
    if (targetUserId) {
      activeUserDanceTimers.set(targetUserId, loopEntry.timer);
    }

    sendLog('info', `🔄 بدأ المستخدم @${triggeredByUsername} بالرقص المكرر (Loop) بالحركية رقم #${emoteNum || emoteStringId} (${nameAr || emoteStringId}) في حلقة مستمرة لا نهائية بدورة ${(danceDurationMs/1000).toFixed(1)} ثانية حتى كتابة الرقم 0.`);
  } else {
    sendLog('info', `💃 بدأ المستخدم @${triggeredByUsername} بالرقص بالحركية رقم #${emoteNum || emoteStringId} (${nameAr || emoteStringId})`);
  }
}

function extractMultipleHighriseItemIds(text) {
  if (!text || typeof text !== 'string') return [];
  const rawParts = text.split(/[+\n,]+/).map(p => p.trim()).filter(Boolean);
  const foundIds = [];

  for (const part of rawParts) {
    const singleId = extractHighriseItemId(part);
    if (singleId && !foundIds.includes(singleId)) {
      foundIds.push(singleId);
    }
  }

  // Also check for multiple URL id parameter matches across the entire text
  const urlMatches = Array.from(text.matchAll(/[?&]id=([a-zA-Z0-9_\-]+)/gi));
  for (const m of urlMatches) {
    if (m[1] && !foundIds.includes(m[1])) {
      foundIds.push(m[1]);
    }
  }

  return foundIds;
}

function equipMultipleItemsByChat(rawInput, triggeredByUsername, senderUserId = null) {
  if (!isUserOwnerOrSpiritual(triggeredByUsername, senderUserId)) {
    sendChatMessage(`👑🔒 عفواً @${triggeredByUsername}، أمر (البس) وتغيير ملابس البوت مخصص لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  const itemIds = extractMultipleHighriseItemIds(rawInput);
  if (!itemIds || itemIds.length === 0) {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، لم أتمكن من استخراج معرّفات القطع من الروابط. مثال: البس https://high.rs/item?id=shirt-n_hmjacketred&type=clothing+https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing`, '#E74C3C');
    return;
  }

  // Filter out previous items of the same categories and apply new pieces
  const categoryMap = new Map();
  (currentEquippedItemIds || []).forEach(id => {
    if (!id) return;
    categoryMap.set(getItemCategory(id), id);
  });

  itemIds.forEach(id => {
    categoryMap.set(getItemCategory(id), id);
  });

  if (!categoryMap.has('body')) categoryMap.set('body', 'body-flesh');

  const updatedItems = Array.from(categoryMap.values());
  currentEquippedItemIds = updatedItems;
  botConfig.equippedItemIds = updatedItems;
  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (process.send) {
    process.send({ type: 'UPDATE_CONFIG', config: botConfig });
  }

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    for (const itemId of itemIds) {
      if (itemId !== 'body-flesh' && (!botInventoryIds || !botInventoryIds.has(itemId))) {
        wsClient.send(JSON.stringify({
          _type: 'BuyItemRequest',
          item_id: itemId,
          rid: 'buy_chat_item_' + itemId + '_' + Date.now()
        }));
      }
    }

    setTimeout(() => {
      const outfitArray = buildOutfitPayload(updatedItems);
      sendOutfitRequest(outfitArray, 'equip_multiple_items');

      sendLog('info', `👗 تم جرد وارتداء القطع (${itemIds.join(', ')}) للبوت (${itemIds.length} قطعة) بطلب من @${triggeredByUsername}`);
      sendChatMessage(`✨ تم جرد وارتداء القطع المطلوبة بنجاح (${itemIds.length} قطعة) بطلب من @${triggeredByUsername}! 👔👑`, '#2ECC71');
    }, 400);
  } else {
    sendLog('info', `👗 تم ارتداء القطع (${itemIds.join(', ')}) محلياً لـ @${triggeredByUsername}`);
    sendChatMessage(`✨ تم جرد وتجهيز القطع (${itemIds.length} قطعة) محلياً بنجاح! 👔`, '#2ECC71');
  }
}

function equipSingleItemByChat(rawInput, triggeredByUsername, senderUserId = null) {
  return equipMultipleItemsByChat(rawInput, triggeredByUsername, senderUserId);
}

async function handleWearLikeUserCommand(targetInput, triggeredByUsername, senderUserId = null) {
  if (!isUserOwnerOrSpiritual(triggeredByUsername, senderUserId)) {
    sendChatMessage(`👑🔒 عفواً @${triggeredByUsername}، أمر "البس مثل" لتغيير ونسخ مظهر البوت مخصص لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  let cleanTarget = String(targetInput || '').replace(/[@()\[\]:]/g, '').trim();
  const isSelf = !cleanTarget || cleanTarget === 'مثلي' || cleanTarget === 'نفسي' || cleanTarget === 'انا' || cleanTarget === 'أنا' || cleanTarget.toLowerCase() === 'me' || cleanTarget.toLowerCase() === 'myself';
  if (isSelf) {
    cleanTarget = String(triggeredByUsername || '').replace(/[@()\[\]:]/g, '').trim();
  }

  if (!cleanTarget) {
    sendChatMessage(`⚠️ يرجى تحديد اسم اللاعب بعد الأمر يا @${triggeredByUsername}. مثال: البس مثل @mohamed أو البس مثلي`, '#E74C3C');
    return;
  }

  const resolved = typeof resolveRoomPlayerOrTarget === 'function' ? resolveRoomPlayerOrTarget(cleanTarget) : null;
  let targetPlayer = resolved?.player || roomPlayers.get(cleanTarget.toLowerCase()) || Array.from(roomPlayers.values()).find(p => p.username && p.username.toLowerCase() === cleanTarget.toLowerCase());

  const token = (botConfig.apiToken || botMeta?.apiToken || '').trim();

  // Resolve target player real Highrise User ID
  let targetUid = null;
  const targetLower = cleanTarget.toLowerCase();
  const senderLower = String(triggeredByUsername || '').replace(/[@()\[\]:]/g, '').trim().toLowerCase();

  // 1. Direct spiritual owner check: XZRZo_oBANX has verified user ID '63b7d984f9a6a9504638b59a'
  if (targetLower === 'xzrzo_obanx' || targetLower === 'xzrzoobanx') {
    targetUid = '63b7d984f9a6a9504638b59a';
  }

  // 2. If caller is targeting themselves ("البس مثلي", "البس نفسي", or "البس مثل @my_username")
  if (!targetUid && (isSelf || targetLower === senderLower)) {
    if (senderUserId && /^[a-f0-9]{24}$/i.test(String(senderUserId).trim())) {
      targetUid = String(senderUserId).trim();
    }
  }

  // 3. From target player in roomPlayers if has a valid 24-char hex Highrise user ID
  if (!targetUid && targetPlayer?.id && /^[a-f0-9]{24}$/i.test(String(targetPlayer.id).trim())) {
    targetUid = String(targetPlayer.id).trim();
  }

  // 4. From resolved ID if valid 24-char hex Highrise user ID
  if (!targetUid && resolved?.userId && /^[a-f0-9]{24}$/i.test(String(resolved.userId).trim())) {
    targetUid = String(resolved.userId).trim();
  }

  // 5. If target is room owner username and roomOwnerId is known
  if (!targetUid && (targetLower === String(botConfig?.roles?.ownerUsername || '').toLowerCase() || targetLower === String(currentSessionInfo?.roomOwnerUsername || '').toLowerCase())) {
    if (currentSessionInfo?.roomOwnerId && /^[a-f0-9]{24}$/i.test(String(currentSessionInfo.roomOwnerId))) {
      targetUid = String(currentSessionInfo.roomOwnerId);
    }
  }

  // ALWAYS fetch fresh live outfit from Highrise Web API by real user ID to avoid wearing stale/previous clothes
  let freshOutfit = null;
  if (targetUid && token) {
    try {
      const uRes = await fetch(`https://webapi.highrise.game/users/${targetUid}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'User-Agent': 'Highrise-Bot-Client/1.0',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      if (uRes.ok) {
        const uData = await uRes.json();
        if (uData.user?.outfit && Array.isArray(uData.user.outfit) && uData.user.outfit.length > 0) {
          freshOutfit = uData.user.outfit;
          if (targetPlayer) {
            targetPlayer.outfit = freshOutfit;
            if (uData.user.username) targetPlayer.username = uData.user.username;
          } else {
            targetPlayer = {
              id: uData.user.user_id || targetUid,
              username: uData.user.username || cleanTarget,
              outfit: freshOutfit
            };
          }
          const p = roomPlayers.get(cleanTarget.toLowerCase());
          if (p) {
            p.outfit = freshOutfit;
          }
          sendLog('info', `👗 تم جلب وتحديث أحدث مظهر حي للاعب @${targetPlayer.username || cleanTarget} من سيرفر Highrise (${freshOutfit.length} قطعة).`);
        }
      }
    } catch (e) {
      sendLog('warn', `⚠️ تعذر استرداد أحدث مظهر حي للاعب من Web API: ${e.message}`);
    }
  }

  if (!targetPlayer && !freshOutfit) {
    sendChatMessage(`⚠️ اللاعب @${cleanTarget} غير متواجد حالياً في الغرفة لاستخراج ولبس مظهره.`, '#E74C3C');
    return;
  }

  const outfitList = freshOutfit || targetPlayer?.outfit || [];
  if (!outfitList || outfitList.length === 0) {
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'refresh_users_outfit_' + Date.now() }));
    }
    sendChatMessage(`⚠️ تعذر استخراج مظهر وملابس اللاعب @${cleanTarget} من اللعبة حالياً. تم طلب تحديث بيانات الغرفة، يرجى كتابة الأمر مجدداً! ✨`, '#E74C3C');
    return;
  }

  const extractedItemIds = [];
  const clonedPalettes = { ...activeColorPalettes };
  const customItemPalettes = new Map();

  for (const rawItem of outfitList) {
    if (!rawItem) continue;
    const id = typeof rawItem === 'string' ? rawItem : (rawItem.item_id || rawItem.id);
    if (!id) continue;

    extractedItemIds.push(id);

    const palette = rawItem.active_palette !== undefined
      ? Number(rawItem.active_palette)
      : (rawItem.palette !== undefined ? Number(rawItem.palette) : 0);

    customItemPalettes.set(id, palette);

    const lowerId = id.toLowerCase();
    // 1. Skin color (لون البشرة)
    if (lowerId === 'body-flesh' || lowerId.startsWith('body-')) {
      clonedPalettes.skin = palette;
    }
    // 2. Hair color (لون الشعر)
    else if (lowerId.startsWith('hair_front-') || lowerId.startsWith('hair_back-') || lowerId.startsWith('hair_')) {
      clonedPalettes.hair = palette;
    }
    // 3. Eyebrow color (لون الحواجب واللحية)
    else if (lowerId.startsWith('eyebrow-') || lowerId.startsWith('beard-') || lowerId.startsWith('facial_hair-')) {
      clonedPalettes.eyebrow = palette;
    }
    // 4. Eye color (لون العيون)
    else if (lowerId.startsWith('eye-') || lowerId.startsWith('eyes-')) {
      clonedPalettes.eye = palette;
    }
    // 5. Mouth color (لون الفم والشفاه)
    else if (lowerId.startsWith('mouth-') || lowerId.startsWith('lips-')) {
      clonedPalettes.mouth = palette;
    }
  }

  if (!extractedItemIds.some(i => i === 'body-flesh' || i.startsWith('body-'))) {
    extractedItemIds.unshift('body-flesh');
  }

  // Update bot's in-memory and persisted outfit & colors
  activeColorPalettes = { ...clonedPalettes };
  botConfig.activeColorPalettes = { ...activeColorPalettes };
  currentEquippedItemIds = extractedItemIds;
  botConfig.equippedItemIds = extractedItemIds;

  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (process.send) {
    process.send({ type: 'UPDATE_CONFIG', config: botConfig });
  }

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    const unownedItems = extractedItemIds.filter(itemId => 
      itemId !== 'body-flesh' && (!botInventoryIds || !botInventoryIds.has(itemId))
    );

    if (unownedItems.length > 0) {
      for (const itemId of unownedItems) {
        wsClient.send(JSON.stringify({
          _type: 'BuyItemRequest',
          item_id: itemId,
          rid: 'buy_clone_' + itemId + '_' + Date.now()
        }));
      }
    }

    const delayMs = unownedItems.length > 0 ? 550 : 150;
    setTimeout(() => {
      const outfitArray = buildOutfitPayload(extractedItemIds, customItemPalettes);
      sendOutfitRequest(outfitArray, 'clone_user_outfit');

      const targetDisplayName = targetPlayer?.username || cleanTarget;
      sendLog('info', `👗 تم استخراج ولبس أحدث مظهر للاعب @${targetDisplayName} بالكامل (${extractedItemIds.length} قطعة) للبوت بطلب من @${triggeredByUsername}`);
      sendChatMessage(`✨ تم استخراج وارتداء أحدث مظهر وملابس للاعب @${targetDisplayName} بالكامل للبوت بنجاح (${extractedItemIds.length} قطعة، الملابس، الشعر، الملامح، ولون البشرة والعيون والحواجب)! 👔👑`, '#2ECC71');
    }, delayMs);
  } else {
    const targetDisplayName = targetPlayer?.username || cleanTarget;
    sendLog('info', `👗 تم نسخ مظهر اللاعب @${targetDisplayName} محلياً للبوت`);
    sendChatMessage(`✨ تم نسخ وتجهيز مظهر اللاعب @${targetDisplayName} للبوت بنجاح! 👔`, '#2ECC71');
  }
}

function unequipSingleItemByChat(rawInput, triggeredByUsername) {
  if (!isUserOwnerOrSpiritual(triggeredByUsername)) {
    sendChatMessage(`👑🔒 عفواً @${triggeredByUsername}، أوامر (البس/حدف) وتغيير ملابس البوت مخصصة لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  const cleanInput = (rawInput || '').trim().toLowerCase();
  let equipped = [...(currentEquippedItemIds || [])];

  // 1. Clear all items if empty or "الكل" / "كل شي"
  if (!cleanInput || cleanInput === 'الكل' || cleanInput === 'كل شي' || cleanInput === 'كل شيء' || cleanInput === 'كل') {
    const newOutfit = ['body-flesh'];
    currentEquippedItemIds = newOutfit;
    botConfig.equippedItemIds = newOutfit;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      sendOutfitRequest(buildOutfitPayload(newOutfit), 'unequip_all');
    }
    sendLog('info', `🗑️ تم خلع جميع قطع ملابس البوت بطلب من @${triggeredByUsername}`);
    sendChatMessage(`✨ تم خلع جميع القطع والعودة للبشرة الأساسية بنجاح بطلب من @${triggeredByUsername}! 👕`, '#2ECC71');
    return;
  }

  // 2. Remove by 1-based index (e.g. "خلع 1", "خلع 2")
  if (/^\d+$/.test(cleanInput)) {
    const index = parseInt(cleanInput, 10) - 1;
    const removableItems = equipped.filter(id => id !== 'body-flesh');
    if (index >= 0 && index < removableItems.length) {
      const targetToRemove = removableItems[index];
      equipped = equipped.filter(id => id !== targetToRemove);
      if (!equipped.includes('body-flesh')) equipped.push('body-flesh');

      currentEquippedItemIds = equipped;
      botConfig.equippedItemIds = equipped;
      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        sendOutfitRequest(buildOutfitPayload(equipped), 'unequip_idx');
      }
      sendLog('info', `🗑️ تم خلع القطعة رقم ${index + 1} (${targetToRemove}) بطلب من @${triggeredByUsername}`);
      sendChatMessage(`✨ تم خلع القطعة رقم ${index + 1} (${targetToRemove}) بنجاح بطلب من @${triggeredByUsername}! 👕`, '#2ECC71');
      return;
    } else {
      sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، الرقم ${cleanInput} غير موجود. القطع الملبوسة حالياً عددها ${removableItems.length}.`, '#E74C3C');
      return;
    }
  }

  // 3. Category keywords (e.g. "خلع شعر", "خلع جاكيت", "خلع بنطال", "خلع حذاء")
  const categoryKeywords = [
    { keys: ['شعر', 'الشعر', 'شعر امامي', 'شعر خلفي'], prefixes: ['hair_front', 'hair_back'] },
    { keys: ['جاكيت', 'الجاكيت', 'قميص', 'القميص', 'بلوزة', 'البلوزة', 'توب', 'التوب', 'تيشيرت'], prefixes: ['shirt'] },
    { keys: ['بنطال', 'البنطال', 'بنطلون', 'البنطلون', 'شورت', 'الشورت'], prefixes: ['pants'] },
    { keys: ['حذاء', 'الحذاء', 'جزمة', 'الجزمة', 'سنيكر'], prefixes: ['shoes'] },
    { keys: ['نظارة', 'النظارة', 'نظارات', 'النظارات'], prefixes: ['glasses'] },
    { keys: ['قبعة', 'القبعة', 'طاقية', 'الطاقية', 'تاج', 'التاج'], prefixes: ['hat'] },
    { keys: ['حقيبة', 'الحقيبة', 'شنطة', 'الشنطة', 'أورا', 'الأورا', 'اورا', 'الاورا'], prefixes: ['bag', 'handbag'] },
    { keys: ['قفاز', 'القفاز', 'قفازات', 'القفازات'], prefixes: ['gloves'] },
    { keys: ['عيون', 'العيون', 'عين', 'العين'], prefixes: ['eye'] }
  ];

  const matchedCat = categoryKeywords.find(c => c.keys.some(k => cleanInput.includes(k)));
  if (matchedCat) {
    const toRemove = equipped.filter(id => matchedCat.prefixes.some(p => id.startsWith(p)));
    if (toRemove.length > 0) {
      equipped = equipped.filter(id => !toRemove.includes(id));
      if (!equipped.includes('body-flesh')) equipped.push('body-flesh');

      currentEquippedItemIds = equipped;
      botConfig.equippedItemIds = equipped;
      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        sendOutfitRequest(buildOutfitPayload(equipped), 'unequip_cat');
      }
      sendLog('info', `🗑️ تم خلع (${toRemove.join(', ')}) بطلب من @${triggeredByUsername}`);
      sendChatMessage(`✨ تم خلع (${toRemove.join(', ')}) بنجاح بطلب من @${triggeredByUsername}! 👕`, '#2ECC71');
      return;
    } else {
      sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، البوت لا يرتدي هذه القطعة حالياً.`, '#E74C3C');
      return;
    }
  }

  // 4. URL or Item ID extraction
  const itemId = extractHighriseItemId(rawInput) || cleanInput;
  if (!itemId) {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، لم أتمكن من التعرف على القطعة. يمكنك كتابة "خلع 1" أو "خلع الشعر" أو "خلع [رابط القطعة]".`, '#E74C3C');
    return;
  }

  if (itemId === 'body-flesh') {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، لا يمكن خلع بشرة البوت الأساسية (body-flesh).`, '#E74C3C');
    return;
  }

  let targetToRemove = equipped.find(id => id === itemId || id.toLowerCase() === itemId.toLowerCase());
  if (!targetToRemove) {
    const category = getItemCategory(itemId);
    targetToRemove = equipped.find(id => id !== 'body-flesh' && getItemCategory(id) === category);
  }

  if (!targetToRemove) {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، القطعة (${itemId}) غير ملبوسة حالياً على البوت!`, '#E74C3C');
    return;
  }

  equipped = equipped.filter(id => id !== targetToRemove);
  if (!equipped.includes('body-flesh')) equipped.push('body-flesh');

  currentEquippedItemIds = equipped;
  botConfig.equippedItemIds = equipped;
  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    const outfitArray = buildOutfitPayload(equipped);
    sendOutfitRequest(outfitArray, 'unequip_chat_item');

    sendLog('info', `🗑️ تم خلع/حذف القطعة (${targetToRemove}) من البوت بطلب من @${triggeredByUsername}`);
    sendChatMessage(`✨ تم خلع/حذف القطعة (${targetToRemove}) بنجاح بطلب من @${triggeredByUsername}! 👕`, '#2ECC71');
  } else {
    sendLog('info', `🗑️ تم خلع/حذف القطعة (${targetToRemove}) محلياً لـ @${triggeredByUsername}`);
    sendChatMessage(`✨ تم خلع/حذف القطعة (${targetToRemove}) محلياً بنجاح! 👕`, '#2ECC71');
  }
}

let inMemoryCustomOutfitsCache = null;

function getCustomOutfits() {
  if (inMemoryCustomOutfitsCache && Array.isArray(inMemoryCustomOutfitsCache) && inMemoryCustomOutfitsCache.length > 0) {
    return inMemoryCustomOutfitsCache;
  }
  const CUSTOM_OUTFITS_FILE = path.join(process.cwd(), 'data', 'custom_outfits.json');
  try {
    if (fs.existsSync(CUSTOM_OUTFITS_FILE)) {
      const data = JSON.parse(fs.readFileSync(CUSTOM_OUTFITS_FILE, 'utf-8'));
      if (Array.isArray(data) && data.length > 0) {
        inMemoryCustomOutfitsCache = data;
        return data;
      }
    }
  } catch (e) {}

  // Fallback: check botConfig.customOutfits
  if (Array.isArray(botConfig.customOutfits) && botConfig.customOutfits.length > 0) {
    inMemoryCustomOutfitsCache = botConfig.customOutfits;
    try {
      fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(botConfig.customOutfits, null, 2), 'utf-8');
    } catch (e) {}
    return botConfig.customOutfits;
  }
  return [];
}

function getCombinedOutfits() {
  const customList = getCustomOutfits();
  const builtIn = OUTFIT_PRESETS_IN_BOT.map((p, idx) => ({
    id: `builtin_${idx + 1}`,
    num: String(idx + 1),
    name: p.name,
    rawName: p.name,
    itemIds: p.itemIds,
    isCustom: false
  }));

  const customFormatted = customList.map((c, idx) => {
    const assignedNum = c.num ? String(c.num) : String(builtIn.length + idx + 1);
    const cleanName = c.rawName || (c.name ? c.name.replace(/^\d+[:\s-]*/, '') : `طقم ${assignedNum}`);
    return {
      id: c.id || `custom_${idx + 1}`,
      num: assignedNum,
      name: cleanName,
      rawName: cleanName,
      itemIds: c.itemIds || [],
      isCustom: true
    };
  });

  return [...builtIn, ...customFormatted];
}

function saveCustomOutfitFromChat(rawInput, sender) {
  if (!isUserOwnerOrSpiritual(sender)) {
    sendChatMessage(`👑🔒 عفواً @${sender}، حفظ وتغيير أطقم ملابس البوت مخصص لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  const equipped = currentEquippedItemIds || botConfig.equippedItemIds || [];
  const cleanEquipped = Array.from(new Set(['body-flesh', ...equipped])).filter(Boolean);

  if (cleanEquipped.length <= 1) {
    sendChatMessage(`⚠️ عفواً @${sender}، البوت لا يرتدي أي قطع ملابس إضافية لحفظها! ألبس البوت قطعاً أولاً ثم احفظ الطقم.`, '#E74C3C');
    return;
  }

  const customList = getCustomOutfits();
  const allOutfits = getCombinedOutfits();

  // Check if user specified a number (e.g. "حفظ طقم 30 بدلة كول" or "احفظ طقم 30 بدلة كول")
  const trimmed = (rawInput || '').trim();
  const matchNum = trimmed.match(/^(\d+)\s*(?:[:\s-]\s*(.*))?$/);

  let targetNum = null;
  let outfitName = '';

  if (matchNum) {
    targetNum = parseInt(matchNum[1], 10);
    outfitName = (matchNum[2] || '').trim() || `طقم ${targetNum}`;
  } else {
    outfitName = trimmed || 'طقم مخصص';
    // Find next available number (starting above max built-in and existing custom)
    let maxNum = 27;
    allOutfits.forEach(o => {
      const n = parseInt(o.num, 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    });
    targetNum = maxNum + 1;
  }

  // Duplicate Check: Check if an outfit with identical items already exists
  const cleanItemSet = new Set(cleanEquipped);
  const duplicateOutfit = allOutfits.find(o => {
    const oSet = new Set(o.itemIds || []);
    if (oSet.size !== cleanItemSet.size) return false;
    for (const it of cleanItemSet) {
      if (!oSet.has(it)) return false;
    }
    return true;
  });

  if (duplicateOutfit) {
    const dupCleanName = stripEmojisAndSymbols(duplicateOutfit.name) || duplicateOutfit.name;
    sendChatMessage(`⚠️ تنبيه لمالك الغرفة @${sender}: هذا الطقم متطابق تماماً مع الطقم الموجود مسبقاً (${dupCleanName}) رقم #${duplicateOutfit.num || ''}. لم تتم الإضافة لتجنب التكرار.`, '#E74C3C');
    return;
  }

  // Create custom outfit record
  const outfitRecord = {
    id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    num: targetNum,
    name: `${targetNum}:${outfitName}`,
    rawName: outfitName,
    description: `طقم محفوظ ومستضاف لجميع البوتات بطلب من مالك الغرفة @${sender}`,
    itemIds: cleanEquipped,
    createdAt: Date.now(),
    createdBy: sender
  };

  // Update in-memory / file
  const CUSTOM_OUTFITS_FILE = path.join(process.cwd(), 'data', 'custom_outfits.json');
  const existingIdx = customList.findIndex(x => String(x.num) === String(targetNum) || x.id === outfitRecord.id);
  if (existingIdx !== -1) {
    customList[existingIdx] = { ...customList[existingIdx], ...outfitRecord };
  } else {
    customList.push(outfitRecord);
  }
  customList.sort((a, b) => (Number(a.num) || 0) - (Number(b.num) || 0));
  inMemoryCustomOutfitsCache = customList;

  try {
    fs.writeFileSync(CUSTOM_OUTFITS_FILE, JSON.stringify(customList, null, 2), 'utf-8');
    botConfig.customOutfits = customList;
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  // Send IPC to server to notify all running bot child processes and UI
  try {
    if (process.send) {
      process.send({ type: 'SAVE_CUSTOM_OUTFIT', outfit: outfitRecord });
    }
  } catch (e) {}

  sendLog('info', `👗 تم حفظ طقم "${outfitName}" برقم #${targetNum} لجميع البوتات بطلب من @${sender}`);
  sendChatMessage(`✨👑 تم حفظ وتعميم طقم (${outfitName}) برقم #${targetNum} على جميع البوتات بنجاح! لارتدائه في أي وقت اكتب: "لبس طقم ${targetNum}" أو "طقم ${targetNum}".`, '#2ECC71');
}

function equipOutfitByQuery(query, triggeredByUsername) {
  if (!isUserOwnerOrSpiritual(triggeredByUsername)) {
    sendChatMessage(`👑🔒 عفواً @${triggeredByUsername}، تغيير أطقم وملابس البوت مخصص لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  // Cancel active dance emote when equipping an outfit to prevent animation/outfit conflict
  if (activeUserDanceTimers.has('global_bot_dance')) {
    clearInterval(activeUserDanceTimers.get('global_bot_dance'));
    activeUserDanceTimers.delete('global_bot_dance');
  }
  const usernameKey = (triggeredByUsername || '').toLowerCase();
  if (usernameKey && activeUserDanceTimers.has(usernameKey)) {
    clearInterval(activeUserDanceTimers.get(usernameKey));
    activeUserDanceTimers.delete(usernameKey);
  }

  const allOutfits = getCombinedOutfits();
  const normalizedRaw = normalizeArabicNumerals(String(query || '')).trim();
  const rawQuery = normalizedRaw;
  const cleanQ = cleanOutfitSearchText(rawQuery);

  if (!cleanQ && !rawQuery) {
    sendChatMessage(`⚠️ يرجى كتابة رقم أو اسم الطقم المراد ارتدائه يا @${triggeredByUsername}. اكتب "ازياء" لرؤية الأطقم المتاحة.`, '#E74C3C');
    return;
  }

  // 0. Match by numeric index or number (e.g., "1", "2", "طقم 1", "طقم 10", "طقم10", "سكن 4", "لبس طقم 4")
  const numMatch = rawQuery.match(/^(?:!|\/)?(?:طقم|الطقم|سكن|السكن|لبس[\s_]+طقم|لبس[\s_]+سكن)?\s*(\d+)$/i) ||
                   cleanQ.match(/^(?:!|\/)?(?:طقم|الطقم|سكن|السكن|لبس[\s_]+طقم|لبس[\s_]+سكن)?\s*(\d+)$/i) ||
                   rawQuery.match(/(\d+)/);
  let matched = null;
  if (numMatch) {
    const parsedNum = parseInt(numMatch[1], 10);
    matched = allOutfits.find(o => String(o.num) === String(parsedNum)) || allOutfits[parsedNum - 1];
  }

  // 1. Match by clean name (without emojis & normalized Arabic)
  if (!matched) {
    matched = allOutfits.find(o => cleanOutfitSearchText(o.name) === cleanQ || cleanOutfitSearchText(o.rawName || '') === cleanQ);
  }

  // 2. Substring match on clean name
  if (!matched) {
    matched = allOutfits.find(o => {
      const oClean = cleanOutfitSearchText(o.name);
      return oClean.includes(cleanQ) || (cleanQ.length >= 3 && cleanQ.includes(oClean));
    });
  }

  // 3. Fallback on lowercase raw name or keywords
  if (!matched) {
    const rawLower = rawQuery.toLowerCase();
    matched = allOutfits.find(o => 
      (o.name && o.name.toLowerCase().includes(rawLower)) || 
      (o.rawName && o.rawName.toLowerCase().includes(rawLower))
    );
  }

  if (!matched) {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، لم يتم العثور على طقم باسم أو رقم "${query}". اكتب "ازياء" لرؤية قائمة الأطقم المتاحة بأرقامها.`, '#E74C3C');
    return;
  }

  const cleanDisplayName = stripEmojisAndSymbols(matched.name) || matched.name;
  const outfitNum = matched.num || '';
  const finalItemIds = Array.from(new Set(['body-flesh', ...(matched.itemIds || [])]));

  currentEquippedItemIds = finalItemIds;
  botConfig.equippedItemIds = finalItemIds;
  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    finalItemIds.forEach((id) => {
      if (id !== 'body-flesh' && (!botInventoryIds || !botInventoryIds.has(id))) {
        safeSendWebSocket({
          _type: 'BuyItemRequest',
          item_id: id,
          rid: 'buy_' + Date.now()
        });
      }
    });

    setTimeout(() => {
      const outfitArray = buildOutfitPayload(finalItemIds);
      sendOutfitRequest(outfitArray, 'equip_in_game');

      sendLog('info', `👗 تم ارتداء وتطبيق طقم (${cleanDisplayName}) #${outfitNum} في Highrise بطلب من @${triggeredByUsername}`);
      sendChatMessage(`✨ تم ارتداء طقم (${cleanDisplayName}) [#${outfitNum}] بنجاح يا مالك الغرفة @${triggeredByUsername}! 👗👑`, '#2ECC71');
    }, 400);
  } else {
    sendLog('info', `👗 تم تجهيز طقم (${cleanDisplayName}) #${outfitNum} محلياً لـ @${triggeredByUsername}`);
    sendChatMessage(`✨ تم تجهيز طقم (${cleanDisplayName}) [#${outfitNum}] بنجاح يا مالك الغرفة @${triggeredByUsername}! 👗👑`, '#2ECC71');
  }
}

function equipOutfitByIndex(index, triggeredByUsername) {
  const allOutfits = getCombinedOutfits();
  if (index < 0 || index >= allOutfits.length) {
    sendChatMessage(`⚠️ عفواً @${triggeredByUsername}، الطقم غير موجود. اكتب "ازياء" لرؤية الأطقم المتاحة.`, '#E74C3C');
    return;
  }
  equipOutfitByQuery(allOutfits[index].name, triggeredByUsername);
}

// ==========================================
// 🎨 BOT APPEARANCE COLOR MAPS & HANDLERS
// ==========================================
const SKIN_COLOR_MAP = {
  0: 'بشرة فاتحة طبيعية',
  1: 'بيج دافئ',
  2: 'حنطي شمس',
  3: 'سمراء برونزية',
  4: 'داكنة جداً',
  5: 'شوكولاتة دافئة',
  6: 'وردية خفيفة',
  7: 'حنطية زيتونية',
  8: 'فضائية خضراء 👽',
  9: 'خيالية زرقاء 🌊',
  10: 'بنفسجية سحرية 🔮',
  11: 'بيضاء ثلجية ❄️',
  12: 'صفراء / ذهبية 🟡',
  13: 'حمراء متوهجة 🔥',
  14: 'رمادية غامضة 🌑',
  15: 'سوداء داكنة 🖤'
};

const HAIR_COLOR_MAP = {
  0: 'أسود فاحم',
  1: 'بني داكن',
  2: 'بني كستنائي',
  3: 'أشقر ذهبي',
  4: 'بلاتيني ثلجي',
  5: 'أحمر ناري',
  6: 'وردي زاهي',
  7: 'بنفسجي ملكي',
  8: 'أزرق سماوي',
  9: 'أزرق كحلي',
  10: 'أخضر نعناعي',
  11: 'رمادي فضي',
  12: 'برتقالي شمسي',
  13: 'أشقر فاتح',
  14: 'أبيض ناصع'
};

const EYEBROW_BEARD_COLOR_MAP = {
  0: 'أسود فاحم',
  1: 'بني داكن',
  2: 'بني فاتح',
  3: 'أشقر ذهبي',
  4: 'رمادي',
  5: 'أحمر ناري',
  6: 'بنفسجي ملكي',
  7: 'أزرق سماوي',
  8: 'أخضر نعناعي',
  9: 'وردي',
  10: 'أبيض ناصع'
};

const EYE_COLOR_MAP = {
  0: 'بني كلاسيكي',
  1: 'أزرق بحري',
  2: 'أخضر زمردي',
  3: 'عسلي دافئ',
  4: 'رمادي فضي',
  5: 'بنفسجي غامق',
  6: 'أحمر قرمزي',
  7: 'أسود فاحم',
  8: 'وردي سحري',
  9: 'سماوي فاتح',
  10: 'كهرماني متوهج',
  11: 'أبيض لؤلؤي'
};

const MOUTH_COLOR_MAP = {
  0: 'وردي طبيعي',
  1: 'نود دافئ',
  2: 'خوخي ناعم',
  3: 'أحمر قرمزي كلاسيكي',
  4: 'توتي نبيذي غامق',
  5: 'مرجاني مشرق',
  6: 'برقوقي داكن',
  7: 'شوكولاتة دافئة',
  8: 'بنفسجي غامق',
  9: 'أسود قوطي 🖤',
  10: 'فوشيا زاهي',
  11: 'مشمشي خفيف'
};

function sendSkinColorList(sender) {
  const listStr = Object.entries(SKIN_COLOR_MAP)
    .map(([num, name]) => `${num}: ${name}`)
    .join(' | ');
  sendChatMessage(`🎨 قائمة درجات لون بشرة البوت المتاحة:`, '#9B59B6');
  sendChatMessage(`${listStr}`, '#3498DB');
  sendChatMessage(`💡 لتغيير لون البشرة فوراً اكتب: "بشرة [رقم]" (مثال: "بشرة 5" أو "بشرة 2") ✨`, '#F39C12');
}

function sendHairColorList(sender) {
  const listStr = Object.entries(HAIR_COLOR_MAP)
    .map(([num, name]) => `${num}: ${name}`)
    .join(' | ');
  sendChatMessage(`💇 قائمة درجات لون شعر البوت المتاحة:`, '#9B59B6');
  sendChatMessage(`${listStr}`, '#3498DB');
  sendChatMessage(`💡 لتغيير لون الشعر فوراً اكتب: "شعر [رقم]" أو "لون شعر [رقم]" (مثال: "شعر 6") ✨`, '#F39C12');
}

function sendEyebrowColorList(sender) {
  const listStr = Object.entries(EYEBROW_BEARD_COLOR_MAP)
    .map(([num, name]) => `${num}: ${name}`)
    .join(' | ');
  sendChatMessage(`🤨 قائمة درجات ألوان الحواجب واللحية والشنب المتاحة:`, '#9B59B6');
  sendChatMessage(`${listStr}`, '#3498DB');
  sendChatMessage(`💡 لتغيير ألوان الحواجب واللحية والشنب معاً اكتب: "لون حاجب [رقم]" أو "حاجب [رقم]" أو "لحية [رقم]" أو "شنب [رقم]" (مثال: "لون حاجب 4") ✨`, '#F39C12');
}

function sendEyeColorList(sender) {
  const listStr = Object.entries(EYE_COLOR_MAP)
    .map(([num, name]) => `${num}: ${name}`)
    .join(' | ');
  sendChatMessage(`👁️ قائمة درجات ألوان عيون البوت المتاحة:`, '#9B59B6');
  sendChatMessage(`${listStr}`, '#3498DB');
  sendChatMessage(`💡 لتغيير لون العيون فوراً اكتب: "عيون [رقم]" أو "لون عيون [رقم]" (مثال: "عيون 5") ✨`, '#F39C12');
}

function sendMouthColorList(sender) {
  const listStr = Object.entries(MOUTH_COLOR_MAP)
    .map(([num, name]) => `${num}: ${name}`)
    .join(' | ');
  sendChatMessage(`👄 قائمة درجات ألوان فم وشفاه البوت المتاحة:`, '#9B59B6');
  sendChatMessage(`${listStr}`, '#3498DB');
  sendChatMessage(`💡 لتغيير لون الفم والشفاه فوراً اكتب: "فم [رقم]" أو "لون فم [رقم]" أو "شفايف [رقم]" (مثال: "فم 5" أو "لون فم 3") ✨`, '#F39C12');
}

function changeBotAppearanceColor(type, paletteNum, sender, senderUserId) {
  if (!isUserOwnerOrSpiritual(sender, senderUserId)) {
    sendChatMessage(`👑🔒 عفواً @${sender}، تغيير ألوان مظهر البوت مخصص لمالك الغرفة والمالك الروحي (@XZRZo_oBANX و @M.h_a.me.d_O_O) فقط.`, '#E74C3C');
    return;
  }

  const num = parseInt(paletteNum, 10);
  if (isNaN(num) || num < 0) {
    sendChatMessage(`⚠️ يرجى تحديد رقم اللون بشكل صحيح يا @${sender}.`, '#E74C3C');
    return;
  }

  let colorName = '';
  let typeLabel = '';
  let emoji = '🎨';

  if (type === 'skin') {
    activeColorPalettes.skin = num;
    colorName = SKIN_COLOR_MAP[num] || `درجة لون #${num}`;
    typeLabel = 'بشرة البوت';
    emoji = '👤';
  } else if (type === 'hair') {
    activeColorPalettes.hair = num;
    colorName = HAIR_COLOR_MAP[num] || `درجة لون #${num}`;
    typeLabel = 'شعر البوت';
    emoji = '💇';
  } else if (type === 'eyebrow') {
    activeColorPalettes.eyebrow = num;
    colorName = EYEBROW_BEARD_COLOR_MAP[num] || `درجة لون #${num}`;
    typeLabel = 'الحواجب واللحية والشنب';
    emoji = '🧔';
  } else if (type === 'eye') {
    activeColorPalettes.eye = num;
    colorName = EYE_COLOR_MAP[num] || `درجة لون #${num}`;
    typeLabel = 'عيون البوت';
    emoji = '👁️';
  } else if (type === 'mouth') {
    activeColorPalettes.mouth = num;
    colorName = MOUTH_COLOR_MAP[num] || `درجة لون #${num}`;
    typeLabel = 'فم وشفاه البوت';
    emoji = '👄';
  }

  botConfig.activeColorPalettes = { ...activeColorPalettes };
  try {
    fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
  } catch (e) {}

  if (process.send) {
    process.send({ type: 'UPDATE_CONFIG', config: botConfig });
  }

  sendLog('info', `🎨 تم تغيير ${typeLabel} إلى (${colorName} #${num}) بطلب من @${sender}`);

  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    const itemsToUse = currentEquippedItemIds.length > 0 ? currentEquippedItemIds : ['body-flesh'];
    const outfitArray = buildOutfitPayload(itemsToUse);

    sendOutfitRequest(outfitArray, 'change_color_' + type);

    sendChatMessage(`✨ تم تغيير ${typeLabel} إلى (${colorName} #${num}) فوراً بنجاح يا مالك الغرفة @${sender}! ${emoji}👑`, '#2ECC71');
  } else {
    sendChatMessage(`💾 تم حفظ وتحديث ${typeLabel} إلى (${colorName} #${num}) بنجاح! سيتم تطبيقها فور اتصال البوت بالغرفة.`, '#2ECC71');
  }
}

// Per-user cooldown map to prevent packet flooding on rapid chats
const lastUserAutoEmoteTimes = new Map();

// Triggers an emote on a specific target USER once without breaking continuous dance loops
function makeUserEmoteOnce(targetUserId, targetUsername, emoteStringId, reason = '') {
  let realId = resolveRealUserId(targetUserId, targetUsername);
  if (!realId && targetUserId && !String(targetUserId).startsWith('usr_')) {
    realId = String(targetUserId).trim();
  }
  if (!realId && targetUsername) {
    const clean = String(targetUsername).replace(/[@()\[\]]/g, '').trim().toLowerCase();
    const p = roomPlayers.get(clean) || Array.from(roomPlayers.values()).find(x => x.username && x.username.toLowerCase() === clean);
    if (p && p.id) realId = String(p.id).trim();
  }
  if (!realId && targetUserId) {
    realId = String(targetUserId).trim();
  }

  if (!realId || !wsClient || wsClient.readyState !== WebSocket.OPEN) return;

  const cleanUser = String(targetUsername || '').replace('@', '').toLowerCase().trim();

  // If this user has an active dance loop (e.g. "loop 1"), DO NOT cancel their loop!
  // Instead, pause it temporarily, execute the quick reaction emote, and automatically resume their dance loop!
  const loopEntry = activeUserDanceLoops.get(cleanUser) || (realId ? activeUserDanceLoops.get(String(realId).toLowerCase()) : null);

  if (loopEntry && !loopEntry.cancelled) {
    loopEntry.isPausedForReaction = true;

    safeSendWebSocket({
      _type: 'EmoteRequest',
      target_user_id: realId,
      user_id: realId,
      emote_id: emoteStringId,
      rid: `user_emote_react_${emoteStringId}_${Date.now()}`
    });

    const reactionDuration = Math.max(3000, getEmoteDurationMs(emoteStringId));
    setTimeout(() => {
      if (loopEntry && !loopEntry.cancelled) {
        loopEntry.isPausedForReaction = false;
        // Resume continuous loop emote immediately
        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          safeSendWebSocket({
            _type: 'EmoteRequest',
            target_user_id: realId,
            user_id: realId,
            emote_id: loopEntry.emoteStringId,
            rid: `resume_loop_${loopEntry.cleanUser}_${Date.now()}`
          });
        }
      }
    }, reactionDuration);

    sendLog('info', `🎭 تم تنفيذ ردة فعل سريعة (${emoteStringId}) لـ @${targetUsername} مع استئناف رقصته المكررة تلقائياً.`);
    return;
  }

  const keysToClear = [cleanUser, realId];
  for (const k of keysToClear) {
    if (activeUserDanceTimers.has(k)) {
      clearInterval(activeUserDanceTimers.get(k));
      activeUserDanceTimers.delete(k);
    }
    if (typeof activeDanceLoops !== 'undefined' && activeDanceLoops.has(k)) {
      clearInterval(activeDanceLoops.get(k));
      activeDanceLoops.delete(k);
    }
  }

  safeSendWebSocket({
    _type: 'EmoteRequest',
    target_user_id: realId,
    user_id: realId,
    emote_id: emoteStringId,
    rid: `user_emote_once_${emoteStringId}_${Date.now()}`
  });

  sendLog('info', `💃 تم ترقيص المستخدم @${targetUsername} رقصة (${emoteStringId}) لمرة واحدة بدون تكرار (${reason}).`);
}

// Handle room incoming chat
function handleBotIncomingChat(sender, message, senderUserId = null, chatPos = null) {
  try {
    if (!message || typeof message !== 'string') return;
    const sanitizedMsg = sanitizeChatInput(message);
    if (!sanitizedMsg) return;

    const isSelf = Boolean(
      (currentSessionInfo.botUserId && senderUserId && String(currentSessionInfo.botUserId) === String(senderUserId)) ||
      (currentSessionInfo.botRealUsername && sender.toLowerCase() === currentSessionInfo.botRealUsername.toLowerCase())
    );
    const roleLevel = getPlayerRoleLevel(sender, senderUserId);

    // Update sender's location in roomPlayers if chatPos provided
    if (sender && chatPos && typeof chatPos.x !== 'undefined') {
      const existing = roomPlayers.get(sender.toLowerCase());
      if (existing) {
        existing.position = {
          x: formatPosNumber(chatPos.x),
          y: formatPosNumber(chatPos.y),
          z: formatPosNumber(chatPos.z),
          facing: normalizeFacing(chatPos.facing)
        };
      }
    }

    // Skip self-triggered in-game commands to avoid infinite loops
    if (isSelf) return;

    const isOwnerOrSpiritual = isUserOwnerOrSpiritual(sender, senderUserId) || roleLevel >= 4;

    const rawTrimmed = (sanitizedMsg || message || '').trim();
    // Strip Highrise color tags (<#HEX>, <color=...>, </color>) and rich text tags
    const strippedMsg = rawTrimmed.replace(/<#[a-fA-F0-9]{3,8}>/gi, '').replace(/<\/?(?:color|b|i|u|size)(?:=[^>]*)?>/gi, '').trim();

    // Strip bot mention at start if user addressed the bot directly (e.g. @bot_name اوامر)
    let messageWithoutBotMention = strippedMsg;
    const botRealUname = (currentSessionInfo.botRealUsername || botMeta?.botRealName || '').toLowerCase().trim();
    const botConfigName = (botMeta?.name || '').toLowerCase().trim();
    if (botRealUname && messageWithoutBotMention.toLowerCase().startsWith(`@${botRealUname}`)) {
      messageWithoutBotMention = messageWithoutBotMention.slice(botRealUname.length + 1).trim();
    } else if (botConfigName && messageWithoutBotMention.toLowerCase().startsWith(`@${botConfigName}`)) {
      messageWithoutBotMention = messageWithoutBotMention.slice(botConfigName.length + 1).trim();
    }

    const normalizedCmd = normalizeArabicCommand(messageWithoutBotMention).toLowerCase();
    const normalizedMsg = normalizeArabicNumerals(messageWithoutBotMention);
    const cleanMsg = normalizedCmd;

    // ============================================================================
    // 👑 BOT SILENCE & WAKE COMMANDS (أوامر سكت البوت وخدم البوت - لمالك الغرفة والمالك الروحي فقط)
    // - "سكت البوت" -> يقوم البوت بتوقيف وعدم استجابة إلى أي أمر مهما كان أو تنفيذه (كل الأوامر تعطل)
    // - "خدم البوت" -> تشغيل واستئناف البوت وفك الصمت والاستجابة لجميع الأوامر بشكل طبيعي
    // ============================================================================
    const isSilenceBotCmd = /^(?:!|\/|#)?(?:(?:سكت|اسكت|خرس|اخرس|صمت|تسكيت|اخراس)[\s_]*(?:يا)?[\s_]*(?:ال)?بوت|(?:يا[\s_]*)?(?:ال)?بوت[\s_]+(?:سكت|اسكت|اخرس|صمت)|mute[\s_]*bot|silence[\s_]*bot)$/i.test(normalizedCmd) ||
      cleanMsg === 'سكت البوت' || cleanMsg === 'اسكت البوت' || cleanMsg === 'سكت بوت' || cleanMsg === 'اسكت يا بوت' || cleanMsg === 'صمت البوت' || cleanMsg === 'mute bot' || cleanMsg === 'silence bot';
    const isWakeBotCmd = /^(?:!|\/|#)?(?:(?:خدم|شغل|تفعيل|استئناف|تنشيط)[\s_]*(?:يا)?[\s_]*(?:ال)?بوت|(?:يا[\s_]*)?(?:ال)?بوت[\s_]+(?:خدم|شغل|تفعيل|استئناف|تنشيط)|unmute[\s_]*bot|enable[\s_]*bot|start[\s_]*bot|صح[\s_]*النوم)$/i.test(normalizedCmd) ||
      cleanMsg === 'خدم البوت' || cleanMsg === 'شغل البوت' || cleanMsg === 'خدم بوت' || cleanMsg === 'شغل بوت' || cleanMsg === 'خدم يا بوت' || cleanMsg === 'شغل يا بوت' || cleanMsg === 'unmute bot' || cleanMsg === 'enable bot' || cleanMsg === 'start bot';

    if (isWakeBotCmd) {
      if (isOwnerOrSpiritual) {
        isBotSilenced = false;
        botConfig.isSilenced = false;
        saveBotConfigPersistently();
        if (process.send) {
          try { process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig }); } catch (e) {}
        }
        sendChatMessage('تم تشغيل البوت', '#2ECC71');
        sendLog('info', `تم تشغيل البوت بواسطة @${sender}`);
      } else {
        if (isBotSilenced) {
          return;
        } else {
          sendChatMessage('للمالك فقط', '#E74C3C');
        }
      }
      return;
    }

    if (isSilenceBotCmd) {
      if (isOwnerOrSpiritual) {
        isBotSilenced = true;
        botConfig.isSilenced = true;
        saveBotConfigPersistently();
        stopBotPermanentDance();
        if (periodicGoldActive) {
          stopPeriodicGold(sender, senderUserId, false);
        }
        if (process.send) {
          try { process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig }); } catch (e) {}
        }
        sendChatMessage('تم تسكيت البوت', '#E74C3C');
        sendLog('warn', `تم تسكيت البوت بواسطة @${sender}`);
      } else {
        sendChatMessage('للمالك فقط', '#E74C3C');
      }
      return;
    }

    // 🔒 إذا كان البوت في وضع التسكيت (isBotSilenced) -> توقيف للأوامر العامة، مع استمرار استجابة البوت التامة للمالك الروحي ومالك الغرفة ولأوامر التحرير
    const isUnjailIntent = /^(?:!|\/)?(?:تحرير|حرر|فك[\s_]*سجن|الغاء[\s_]*سجن|إلغاء[\s_]*سجن|عفو|اطلاق|إطلاق|unjail|free|release)/i.test(rawTrimmed);
    if (isBotSilenced && !isOwnerOrSpiritual && !isUnjailIntent) {
      return;
    }

    // Run custom script chat handlers if any
    for (const handler of customScriptHandlers.onChat) {
      try {
        handler(sender, sanitizedMsg, roleLevel);
      } catch (e) {
        sendLog('error', `خطأ في البرمجية المخصصة (onChat): ${e.message}`);
      }
    }

    // Rate Limiter & Flood Protection
    if (isUserCommandSpamming(sender, roleLevel)) {
      return;
    }

    // Strict User Restriction for Admin Commands (Default Allowed Users)
    const isOwnerOrAllowed = isSpiritualOwner(sender) || sender.trim().toLowerCase() === 'xzrzo_obanx' || sender.trim().toLowerCase() === 'm.h_a.me.d_o_o' || roleLevel >= 3;

  // ============================================================================
  // 🎭 AUTO-REACTIVE USER EMOTES (ترقيص المستخدم تلقائياً بالحركات لمرة واحدة بدون تكرار)
  // 1. عند وضع أي مستخدم علامة "؟" أو "?" في الجملة -> البوت يُرقّص ذلك المستخدم رقصة التفكير (emote-think) لمرة واحدة
  // 2. عند قول أي مستخدم كلمات الترحيب "ولكم / تو / ty / welcome / wlc" -> البوت يُرقّص ذلك المستخدم رقصة التحية (emote-hello) لمرة واحدة بدون تكرار
  // ============================================================================
  const welcomeWordsRegex = /(?:^|[\s،.!?#_\-])(?:ولكم+|ويلكم|welcome|wlc|ty|تو|thx|thanks)(?:$|[\s،.!?#_\-])/i;
  const hasWelcomeWord = welcomeWordsRegex.test(rawTrimmed);
  const hasQuestionMark = rawTrimmed.includes('؟') || rawTrimmed.includes('?');

  const senderKey = (sender || '').toLowerCase().trim();
  const userHelloKey = `hello_${senderKey}`;
  const userThinkKey = `think_${senderKey}`;
  const nowTime = Date.now();
  const lastHello = lastUserAutoEmoteTimes.get(userHelloKey) || 0;
  const lastThink = lastUserAutoEmoteTimes.get(userThinkKey) || 0;

  if (hasWelcomeWord && (nowTime - lastHello > 1500)) {
    lastUserAutoEmoteTimes.set(userHelloKey, nowTime);
    makeUserEmoteOnce(senderUserId, sender, 'emote-hello', 'قول كلمات ترحيب ولكم/welcome/ty/تو/wlc');
  } else if (hasQuestionMark && (nowTime - lastThink > 1500)) {
    lastUserAutoEmoteTimes.set(userThinkKey, nowTime);
    makeUserEmoteOnce(senderUserId, sender, 'emote-think', 'تضمين علامة الاستفهام ؟/?');
  }

  // ============================================================================
  // 🤖 الإجابة المباشرة عند مناداة البوت ("بوت" / "يا بوت" / "bot" / "البوت")
  // ============================================================================
  const isCallingBot = /^(?:!|\/|#)?(?:يا[\s_]*)?(?:ال)?بوت[؟?!.\s]*$/i.test(rawTrimmed) ||
    cleanMsg === 'بوت' || cleanMsg === 'يا بوت' || cleanMsg === 'البوت' || cleanMsg === 'bot' || cleanMsg === 'ya bot';
  if (isCallingBot) {
    sendChatMessage(`نعم يا @${sender}؟ اكتب "اوامر" لعرض الأوامر والرقصات المتاحة!`, '#2ECC71');
    return;
  }

  // ============================================================================
  // 👑 BOT PERMANENT DANCE CONTROL (أوامر رقص وتكرار البوت - مخصصة لمالك الغرفة والمالك الروحي فقط)
  // - "رقص البوت [رقم]" -> يرقص البوت رقصة الرقم المحدد في حلقة تكرار دائمة دون توقف، ويوقف أي رقصة سابقة تلقائياً.
  // - "رقص البوت" -> رقصات عشوائية للبوت دون تكرار حتى انتهاء كافة الرقصات المضافة يدوياً ثم يعيد التكرار في حلقة لا نهائية.
  // - "توقف رقص البوت" -> إيقاف تكرار ورقص البوت بالكامل.
  // - حصري لمالك الغرفة (Level 4) والمالك الروحي (Level 5) فقط.
  // - تنفيذ صامت 100% دون رد شات.
  // - حفظ دائم للحالة بحيث تستمر الرقصة حتى بعد خروج البوت أو خروج المستخدم وعودتهم.
  // ============================================================================

  // 1. أمر إيقاف رقص البوت: "توقف رقص البوت" / "وقف رقص البوت" / "ايقاف رقص البوت" / "توقف رقصة البوت" / "رقص البوت 0"
  const isStopBotDanceCmd = /^(?:!|\/|#)?(?:(?:توقف|وقف|ايقاف|إيقاف|stop)[\s_]+(?:رقص|رقصة|رقصه)?[\s_]*(?:ال)?بوت|(?:رقص|رقصة|رقصه)[\s_]+(?:ال)?بوت[\s_]+(?:0|٠|توقف|وقف|stop|ايقاف|إيقاف)|stop[\s_]*bot)$/i.test(normalizedMsg.trim());

  if (isStopBotDanceCmd) {
    if (isOwnerOrSpiritual) {
      stopBotPermanentDance();
    }
    return;
  }

  // 2. أمر رقص البوت برقم محدد: "رقص البوت 1" / "رقص البوت (1)" / "ارقص البوت 4" / "رقصة البوت 5"
  const specificBotDanceMatch = normalizedMsg.trim().match(/^(?:!|\/|#)?(?:رقص|ارقص|رقصة|رقصه)[\s_]+(?:ال)?بوت[\s_]+(?:\(?#?)?(\d+)\)?$/i);

  if (specificBotDanceMatch) {
    if (isOwnerOrSpiritual) {
      const emoteNum = parseInt(specificBotDanceMatch[1], 10);
      if (emoteNum > 0) {
        let emoteStringId = null;
        let nameAr = '';

        const customList = getGlobalCustomEmotes() || botConfig?.customEmotes || [];
        const custom = Array.isArray(customList) ? customList.find(c => Number(c.id) === Number(emoteNum)) : null;
        if (custom && custom.emoteStringId) {
          emoteStringId = custom.emoteStringId;
          nameAr = custom.nameAr || `رقصة #${emoteNum}`;
        } else if (HIGHRISE_EMOTES_MAP[emoteNum]) {
          emoteStringId = HIGHRISE_EMOTES_MAP[emoteNum].id;
          nameAr = HIGHRISE_EMOTES_MAP[emoteNum].nameAr;
        } else {
          emoteStringId = 'dance-duckwalk';
          nameAr = `رقصة #${emoteNum}`;
        }

        clearBotPermanentDanceTimer();

        botConfig.botPermanentDance = {
          enabled: true,
          mode: 'specific',
          emoteNumber: emoteNum,
          emoteStringId: emoteStringId,
          nameAr: nameAr
        };

        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}

        try {
          if (process.send) {
            process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig });
          }
        } catch (e) {}

        startBotPermanentDance();
        sendLog('info', `👑💃 بدأ البوت برقص الرقصة #${emoteNum} (${emoteStringId}) بتكرار دائم لمالك الغرفة/الروحي @${sender} (تنفيذ صامت).`);
      }
    }
    return;
  }

  // 3. أمر رقص البوت العشوائي غير المكرر: "رقص البوت" / "ارقص البوت" / "رقصة البوت" (دون رقم)
  const isRandomBotDanceCmd = /^(?:!|\/|#)?(?:رقص|ارقص|رقصة|رقصه)[\s_]+(?:ال)?بوت$/i.test(normalizedMsg.trim());

  if (isRandomBotDanceCmd) {
    if (isOwnerOrSpiritual) {
      clearBotPermanentDanceTimer();

      botConfig.botPermanentDance = {
        enabled: true,
        mode: 'random'
      };

      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      try {
        if (process.send) {
          process.send({ type: 'UPDATE_BOT_CONFIG', botId, botConfig });
        }
      } catch (e) {}

      startBotPermanentDance();
      sendLog('info', `👑💃 بدأ البوت برقصات عشوائية غير مكررة من الرقصات المضافة يدوياً لمالك الغرفة/الروحي @${sender} (تنفيذ صامت).`);
    }
    return;
  }

  // ============================================================================
  // 🛑 PRIORITY 0: DANCE & REPEAT STOP COMMANDS ("0", "توقف", "وقف", "ايقاف", "إيقاف", "stop")
  // الرقم 0 مخصص حصرياً لإيقاف الرقصات وحلقات التكرار (Loop) وليس رقصة إطلاقاً
  // ============================================================================
  const isDanceStopInput = 
    cleanMsg === '0' || cleanMsg === '٠' || cleanMsg === '!0' || cleanMsg === '/0' || cleanMsg === '#0' ||
    cleanMsg === 'توقف' || cleanMsg === 'وقف' || cleanMsg === 'ايقاف' || cleanMsg === 'إيقاف' || cleanMsg === 'stop' ||
    cleanMsg === 'توقف رقص' || cleanMsg === 'وقف رقص' || cleanMsg === 'ايقاف رقص' || cleanMsg === 'إيقاف رقص' ||
    cleanMsg === 'توقف الرقص' || cleanMsg === 'وقف الرقص' || cleanMsg === 'ايقاف الرقص' || cleanMsg === 'إيقاف الرقص' ||
    cleanMsg === 'رقص 0' || cleanMsg === 'رقصة 0' || cleanMsg === 'رقصه 0' || cleanMsg === 'ارقص 0' || cleanMsg === 'ارقصي 0' || cleanMsg === 'رقص ٠' ||
    cleanMsg === 'loop 0' || cleanMsg === '/loop 0' || cleanMsg === '!loop 0' || cleanMsg === 'loop ٠' ||
    cleanMsg === 'loop0' || cleanMsg === '/loop0' ||
    cleanMsg === '/stop' || cleanMsg === '!stop' || cleanMsg === '/توقف' || cleanMsg === '!توقف' || cleanMsg === '/وقف' ||
    /^(?:!|\/|#)?(?:رقصة|رقصه|رقص|ارقص|ارقصي|حركية|حركيه|حركة|حركه|loop|لوب|تكرار|كرر)?\s*(?:0|٠|توقف|وقف|stop|ايقاف|إيقاف)$/i.test(cleanMsg);

  if (isDanceStopInput) {
    performDanceEmote('0', sender, senderUserId, false);
    return;
  }

  // ==========================================
  // 🌌 ZERO-GRAVITY / INSTANT TELEPORTATION COMMANDS (أوامر إزالة الجاذبية والانتقال الفوري)
  // "ON" / "OFF" - Exclusively for Room Owner (Level 4) or Spiritual Owner (Level 5)
  // ==========================================
  const isZeroGravityOnCmd = /^(?:!|\/|#)?(?:on|تفعيل[\s_]*الجاذبية|ازالة[\s_]*الجاذبية|إزالة[\s_]*الجاذبية|تفعيل[\s_]*الانتقال[\s_]*الفوري|انتقال[\s_]*فوري|zero[\s_]*gravity[\s_]*on|zerogravity[\s_]*on)$/i.test(normalizedMsg.trim());
  const isZeroGravityOffCmd = /^(?:!|\/|#)?(?:off|تعطيل[\s_]*الجاذبية|الغاء[\s_]*الجاذبية|إلغاء[\s_]*الجاذبية|ايقاف[\s_]*الجاذبية|إيقاف[\s_]*الجاذبية|الغاء[\s_]*الانتقال[\s_]*الفوري|إلغاء[\s_]*الانتقال[\s_]*الفوري|zero[\s_]*gravity[\s_]*off|zerogravity[\s_]*off)$/i.test(normalizedMsg.trim());

  if (isZeroGravityOnCmd || isZeroGravityOffCmd) {
    const spiritualOwner = (botConfig.roles?.spiritualOwnerUsername || 'XZRZo_oBANX').toLowerCase();
    const isSpiritualOwner = sender.trim().toLowerCase() === spiritualOwner || sender.trim().toLowerCase() === 'xzrzo_obanx';
    const isAllowedZeroGravity = isSpiritualOwner || roleLevel >= 3;

    if (!isAllowedZeroGravity) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر إزالة الجاذبية (الانتقال الفوري) مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      sendLog('warn', `🛡️ تم رفض تفعيل/تعطيل إزالة الجاذبية لـ @${sender} (الرتبة غير كافية)`);
      return;
    }

    if (isZeroGravityOnCmd) {
      botConfig.zeroGravityEnabled = true;
      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}
      if (process.send) {
        process.send({ type: 'UPDATE_CONFIG', config: botConfig });
      }
      sendChatMessage(`🌌✨ تم تفعيل إزالة الجاذبية و[الانتقال الفوري] بين الطوابق بنجاح! 🚀 اضغط على أي طابق أو علو/نزول للانتقال فوراً، وفي نفس الطابق تتحرك وتمشي طبيعياً.`, '#3380FF');
      sendLog('info', `🌌 تم إزالة الجاذبية وتفعيل الانتقال الفوري في الغرفة بواسطة @${sender}`);
      return;
    }

    if (isZeroGravityOffCmd) {
      botConfig.zeroGravityEnabled = false;
      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}
      if (process.send) {
        process.send({ type: 'UPDATE_CONFIG', config: botConfig });
      }
      sendChatMessage(`🛑 تم إيقاف ميزة إزالة الجاذبية وعادت حركة المشي والجاذبية الطبيعية إلى الغرفة.`, '#E74C3C');
      sendLog('info', `🛑 تم إلغاء وضع إزالة الجاذبية وإرجاع الحركة الطبيعية بواسطة @${sender}`);
      return;
    }
  }

  // ==========================================
  // 🪙 PERIODIC GOLD COMMANDS ("go gold 0" / "no gold 0")
  // كل 5 دقائق إهداء شخص 1 قولد دون تكرار حتى اكتمال التوزيع - حصري لمالك الغرفة
  // ==========================================
  // 1. Check for stopping periodic gold distribution ("no gold 0")
  const isNoGoldZero = /^(?:!|\/)?(?:no[\s_]*gold[\s_]*[0٠]|nogold[\s_]*[0٠]|وقف[\s_]*قولد[\s_]*[0٠]|إيقاف[\s_]*قولد[\s_]*[0٠]|ايقاف[\s_]*قولد[\s_]*[0٠]|الغاء[\s_]*قولد[\s_]*[0٠]|إلغاء[\s_]*قولد[\s_]*[0٠]|no_gold_0|stop[\s_]*gold[\s_]*[0٠])$/i.test(normalizedMsg.trim());
  if (isNoGoldZero) {
    stopPeriodicGold(sender, senderUserId, false);
    return;
  }

  // 2. Check for starting periodic gold distribution ("go gold 0")
  const isGoGoldZero = /^(?:!|\/)?(?:go[\s_]*gold[\s_]*[0٠]|gogold[\s_]*[0٠]|جو[\s_]*قولد[\s_]*[0٠]|توزيع[\s_]*قولد[\s_]*[0٠]|go_gold_0|start[\s_]*gold[\s_]*[0٠])$/i.test(normalizedMsg.trim());
  if (isGoGoldZero) {
    startPeriodicGold(sender, senderUserId);
    return;
  }

  // ==========================================
  // 🪙 GO GOLD COMMAND (أمر إهداء وتوزيع 1 قولد حقيقي من رصيد البوت)
  // "go gold" / "go gold @user" - Exclusively for Room Owner (Level 4+) / Spiritual Owner (Level 5)
  // ==========================================
  const goGoldMatch = normalizedMsg.trim().match(/^(?:!|\/)?(?:go[\s_]*gold|gogold|جو[\s_]*قولد|توزيع[\s_]*قولد|توزيع[\s_]*الذهب|توزيع[\s_]*ذهب|اعطاء[\s_]*قولد|إعطاء[\s_]*قولد|give[\s_]*gold)(?:\s+@?([a-zA-Z0-9._]+))?$/i);
  if (goGoldMatch) {
    const targetUser = goGoldMatch[1] ? goGoldMatch[1].trim() : null;
    handleGoGoldCommand(sender, senderUserId, targetUser);
    return;
  }

  // ==========================================
  // 🤖 AI CHAT TRIGGER & CANCELLATION COMMANDS (أوامر الذكاء الاصطناعي)
  // "AI" لتفعيل وضع دردشة الذكاء الاصطناعي، و "NO AI" لإلغائه
  // ==========================================
  // 1. Check for canceling / disabling AI mode (e.g. "NO AI", "no ai", "no_ai", "stop ai", "الغاء ai", "إلغاء ai", "noai")
  const isNoAiCommand = /^(?:!|\/)?(?:no[\s_]*ai|stop[\s_]*ai|noai|الغاء[\s_]*ai|إلغاء[\s_]*ai|ايقاف[\s_]*ai|تعطيل[\s_]*ai|الغاء[\s_]*الذكاء|إلغاء[\s_]*الذكاء|ايقاف[\s_]*الذكاء)$/i.test(normalizedMsg.trim());
  if (isNoAiCommand) {
    isRoomAiChatEnabled = false;
    botConfig.aiChatEnabled = false;
    activeAiUsers.clear();
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_CONFIG', config: botConfig });
    }
    sendChatMessage(`🛑 تم إيقاف وضع دردشة الذكاء الاصطناعي في الغرفة يا @${sender}. (لتفعيله مجدداً اكتب: AI) ✨`, '#E74C3C');
    sendLog('info', `🤖 تم إيقاف وضع دردشة الذكاء الاصطناعي في الغرفة بواسطة @${sender}`);
    return;
  }

  // 2. Check for activating AI mode (e.g. "AI", "ai", "!ai", "/ai", "Ai", "ذكاء", "تفعيل ai", "وضع الذكاء", "محمد", "يا محمد", "سيمو")
  const aiStartMatch = normalizedMsg.match(/^(?:!|\/)?(?:ai|ذكاء|بوت[\s_]+ai|تفعيل[\s_]+ai|وضع[\s_]+الذكاء|تفعيل[\s_]+الذكاء|شغل[\s_]+الذكاء|شخصية[\s_]+محمد|محمد|سيمو|simo|يا[\s_]+محمد|يا[\s_]+سيمو)(?:\s+(.*))?$/i);
  if (aiStartMatch) {
    const promptAfter = (aiStartMatch[1] || '').trim();
    isRoomAiChatEnabled = true;
    botConfig.aiChatEnabled = true;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_CONFIG', config: botConfig });
    }

    sendLog('info', `🤖 تم تفعيل وضع الذكاء الاصطناعي (شخصية محمد - 19 سنة، المغرب) في الغرفة بواسطة @${sender}`);

    if (promptAfter) {
      // Direct question was provided right after AI (e.g. "AI كيفك؟" أو "محمد ما رأيك؟")
      handleAiChatResponse(sender, promptAfter, senderUserId);
    } else {
      // Just entered AI mode - Charismatic and playful introduction
      sendChatMessage(`🔥✨ أهلاً يا @${sender} ويا هلا بالكل! أنا محمد (سيمو 😉)، عمري 19 سنة ومن المغرب 🇲🇦 ومطوري الرسمي هو محمد المعتصم ❤️. تم تفعيل وضع الذكاء الاصطناعي.. منورين يا أحلى ناس وبالذات البنات القمرات اللي زادوا الروم حلاوة! ندردش ونمرح مع بعض وسأرد على الكل بكل حب وخفة دم 💃✨ (للإلغاء اكتب: NO AI)`, '#9B59B6');
    }
    return;
  }

  // ==========================================
  // TELEPORT & POINT SETTING COMMANDS (HIGH PRIORITY)
  // ==========================================

  // 1. Cancel / Delete Point Command:
  // Strictly handles: "الغاء تعيين نقطة (تحت/فوق 2/فوق/vip)" or "الغاء نقطة (تحت/فوق 2/فوق/vip)" or "حذف نقطة (تحت/فوق 2/فوق/vip)"
  const cancelPointMatch = normalizedMsg.match(/^(?:!|\/)?(?:الغاء|إلغاء|حذف|حدف|مسح)[\s_]+(?:تعيين[\s_]+)?(?:نقطة|النقطة)[\s_]+(تحت|فوق[\s_]*2|فوق|vip|في[\s_]*اي[\s_]*بي)$/i);
  if (cancelPointMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، إلغاء تعيين نقاط الانتقال مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    const rawTarget = cancelPointMatch[1].toLowerCase().replace(/\s+/g, '');
    let pointKey = '';
    let pointLabel = '';
    if (rawTarget === 'تحت') {
      pointKey = 'down';
      pointLabel = 'تحت';
    } else if (rawTarget === 'فوق2' || rawTarget === 'فوق2') {
      pointKey = 'up2';
      pointLabel = 'فوق 2';
    } else if (rawTarget === 'فوق') {
      pointKey = 'up';
      pointLabel = 'فوق';
    } else if (rawTarget === 'vip' || rawTarget.includes('اي') || rawTarget.includes('بي')) {
      pointKey = 'vip';
      pointLabel = 'VIP';
    }

    if (!pointKey) {
      sendChatMessage(`⚠️ يرجى تحديد النقطة بدقة (تحت / فوق / فوق 2 / vip). مثال: "الغاء تعيين نقطة تحت"`, '#E74C3C');
      return;
    }

    if (!botConfig.teleportPoints || !botConfig.teleportPoints[pointKey]) {
      sendChatMessage(`⚠️ نقطة "${pointLabel}" غير معينة مسبقاً في الغرفة.`, '#E74C3C');
      return;
    }

    delete botConfig.teleportPoints[pointKey];
    saveGlobalTeleportPoints(botConfig.teleportPoints);
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: botConfig.teleportPoints, roomId: botConfig.roomId });
    }
    sendChatMessage(`🗑️ تم إلغاء وحذف تعيين نقطة "${pointLabel}" بنجاح من الغرفة!`, '#2ECC71');
    sendLog('info', `🗑️ تم إلغاء وحذف تعيين نقطة ${pointLabel} بواسطة @${sender}`);
    return;
  }

  // 2. Save Bot Home Position Command ("احفظ" / "احفظ المكان" / "احفظ مكانك" / "تثبيت البوت" / "تثبيت مكانك" / "savepos")
  const saveHomeMatch = normalizedMsg.match(/^(?:!|\/)?(?:احفظ|حفظ|احفظ[\s_]*المكان|احفظ[\s_]*مكانك|تثبيت[\s_]*البوت|تثبيت[\s_]*مكانك|savepos|save_pos)$/i);
  if (saveHomeMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، حفظ وتثبيت موقع البوت مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_save_home_' + Date.now() }));
    }
    const pos = getUserCurrentPosition(sender);
    botConfig.saved_position = pos;
    botConfig.fixed_position = pos;
    botConfig.botHome = pos;
    botConfig.standing_position = pos;
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

    // Immediately move bot physically to that spot and anchor it
    restoreBotToSavedHomePosition();

    sendChatMessage(`📍✅ تم حفظ مكان البوت والانتقال إليه فوراً وتثبيته عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! سيعود البوت تلقائياً إلى هذا المكان عند كل دخول أو إعادة اتصال.`, '#2ECC71');
    sendLog('info', `📍 تم تثبيت وحفظ موقع البوت ومقره الدائم بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // ==========================================
  // 📏 BOT HEIGHT COMMANDS ("طول بوت" / "طول 1/2/3/4..")
  // ==========================================
  // 1. Display Available Bot Heights ("طول بوت" / "طول البوت" / "اطوال البوت" / "طول")
  const isBotHeightListCmd = /^(?:!|\/)?(?:طول[\s_]*البوت|طول[\s_]*بوت|اطوال[\s_]*البوت|أطوال[\s_]*البوت|اطوال[\s_]*بوت|أطوال[\s_]*بوت|خيارات[\s_]*الطول|كم[\s_]*طول[\s_]*البوت|قائمة[\s_]*الطول|bot[\s_]*height|heights|طول)$/i.test(normalizedMsg.trim());
  if (isBotHeightListCmd) {
    displayBotHeightOptions(sender);
    return;
  }

  // 2. Change Bot Height Directly ("طول 1", "طول 2", "طول 3", "طول 4", ..., "طول [رقم/اسم]") - For Room Owner & Spiritual Owner
  const botHeightChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:طول|ارتفاع|height)[\s_]+([0-9/.\s\u0600-\u06FF]+)$/i);
  if (botHeightChangeMatch) {
    handleBotHeightChange(sender, senderUserId, botHeightChangeMatch[1].trim());
    return;
  }

  // A. Set Bottom Point ("تعيين نقطة تحت [X Y Z]", "تحديد نقطة تحت", "احفظ نقطة تحت", "تثبيت نقطة تحت", "تثبيت تحت", "set down", "!setdown")
  const setBottomMatch = normalizedMsg.match(/^(?:!|\/)?(?:تعيين|تحديد|احفظ|حفظ|تثبيت|ثبت|set)[\s_]*(?:نقطة|النقطة|point)?[\s_]*(?:تحت|down)(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setBottomMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين نقاط الانتقال مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    let pos;
    if (setBottomMatch[1] && setBottomMatch[2] && setBottomMatch[3]) {
      pos = {
        x: formatPosNumber(parseFloat(setBottomMatch[1])),
        y: formatPosNumber(parseFloat(setBottomMatch[2])),
        z: formatPosNumber(parseFloat(setBottomMatch[3])),
        facing: 'FrontRight'
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_down_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }
    if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
    botConfig.teleportPoints.down = pos;
    saveGlobalTeleportPoints(botConfig.teleportPoints);
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: botConfig.teleportPoints, roomId: botConfig.roomId });
    }
    sendChatMessage(`📍 تم حفظ وتعيين نقطة "تحت" بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! يمكن للجميع الانتقال إليها عبر أمر "تحت".`, '#2ECC71');
    sendLog('info', `📍 تم تعيين نقطة "تحت" بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // B. Set Top Point ("تعيين نقطة فوق [X Y Z]", "تحديد نقطة فوق", "احفظ نقطة فوق", "تثبيت نقطة فوق", "تثبيت فوق", "set up", "!setup")
  const setTopMatch = normalizedMsg.match(/^(?:!|\/)?(?:تعيين|تحديد|احفظ|حفظ|تثبيت|ثبت|set)[\s_]*(?:نقطة|النقطة|point)?[\s_]*(?:فوق|up)(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setTopMatch && !normalizedMsg.includes('فوق 2') && !normalizedMsg.includes('فوق2') && !normalizedMsg.includes('up2')) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين نقاط الانتقال مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    let pos;
    if (setTopMatch[1] && setTopMatch[2] && setTopMatch[3]) {
      pos = {
        x: formatPosNumber(parseFloat(setTopMatch[1])),
        y: formatPosNumber(parseFloat(setTopMatch[2])),
        z: formatPosNumber(parseFloat(setTopMatch[3])),
        facing: 'FrontRight'
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_up_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }
    if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
    botConfig.teleportPoints.up = pos;
    saveGlobalTeleportPoints(botConfig.teleportPoints);
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: botConfig.teleportPoints, roomId: botConfig.roomId });
    }
    sendChatMessage(`📍 تم حفظ وتعيين نقطة "فوق" بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! يمكن للجميع الانتقال إليها عبر أمر "فوق".`, '#2ECC71');
    sendLog('info', `📍 تم تعيين نقطة "فوق" بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // B2. Set Top 2 Point ("تعيين نقطة فوق 2 [X Y Z]", "تحديد نقطة فوق 2", "احفظ نقطة فوق 2", "تثبيت نقطة فوق 2", "تثبيت فوق 2", "set up2", "set up 2")
  const setTop2Match = normalizedMsg.match(/^(?:!|\/)?(?:تعيين|تحديد|احفظ|حفظ|تثبيت|ثبت|set)[\s_]*(?:نقطة|النقطة|point)?[\s_]*(?:فوق[\s_]*2|up[\s_]*2)(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setTop2Match) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين نقاط الانتقال مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    let pos;
    if (setTop2Match[1] && setTop2Match[2] && setTop2Match[3]) {
      pos = {
        x: formatPosNumber(parseFloat(setTop2Match[1])),
        y: formatPosNumber(parseFloat(setTop2Match[2])),
        z: formatPosNumber(parseFloat(setTop2Match[3])),
        facing: 'FrontRight'
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_up2_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }
    if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
    botConfig.teleportPoints.up2 = pos;
    saveGlobalTeleportPoints(botConfig.teleportPoints);
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: botConfig.teleportPoints, roomId: botConfig.roomId });
    }
    sendChatMessage(`📍 تم حفظ وتعيين نقطة "فوق 2" بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! يمكن للجميع الانتقال إليها عبر أمر "فوق 2".`, '#2ECC71');
    sendLog('info', `📍 تم تعيين نقطة "فوق 2" بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // C. Set VIP Point ("تعيين نقطة vip [X Y Z]", "تحديد نقطة vip", "احفظ نقطة vip", "تثبيت vip", "set vip", "!setvip")
  const setVipMatch = normalizedMsg.match(/^(?:!|\/)?(?:تعيين|تحديد|احفظ|حفظ|تثبيت|ثبت|set)[\s_]*(?:نقطة|النقطة|point)?[\s_]*(?:vip|في[\s_]*اي[\s_]*بي)(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setVipMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين نقاط الانتقال مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    let pos;
    if (setVipMatch[1] && setVipMatch[2] && setVipMatch[3]) {
      pos = {
        x: formatPosNumber(parseFloat(setVipMatch[1])),
        y: formatPosNumber(parseFloat(setVipMatch[2])),
        z: formatPosNumber(parseFloat(setVipMatch[3])),
        facing: 'FrontRight'
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_vip_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }
    if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
    botConfig.teleportPoints.vip = pos;
    saveGlobalTeleportPoints(botConfig.teleportPoints);
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    if (process.send) {
      process.send({ type: 'UPDATE_TELEPORT_POINTS', teleportPoints: botConfig.teleportPoints, roomId: botConfig.roomId });
    }
    sendChatMessage(`👑📍 تم حفظ وتعيين نقطة "VIP" بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! مخصصة للمشرفين والمالك عبر أمر "vip".`, '#F1C40F');
    sendLog('info', `👑 تم تعيين نقطة VIP بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // Helper to reliably resolve a teleport point (checking botConfig, room storage, bot_data file, and global storage)
  const resolveTeleportPoint = (key) => {
    // 1. Direct in-memory check with coordinates validation
    if (botConfig?.teleportPoints && botConfig.teleportPoints[key] && typeof botConfig.teleportPoints[key] === 'object' && ('x' in botConfig.teleportPoints[key])) {
      return botConfig.teleportPoints[key];
    }
    // 2. Check room file if roomId is known
    const roomId = botConfig?.roomId || botMeta?.roomId;
    if (roomId) {
      const roomFile = path.join(process.cwd(), 'data', `room_tp_${roomId}.json`);
      if (fs.existsSync(roomFile)) {
        try {
          const roomData = JSON.parse(fs.readFileSync(roomFile, 'utf-8'));
          if (roomData && roomData[key] && typeof roomData[key] === 'object' && ('x' in roomData[key])) {
            if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
            botConfig.teleportPoints[key] = roomData[key];
            return roomData[key];
          }
        } catch (e) {}
      }
    }
    // 3. Check bot data JSON file on disk
    if (fs.existsSync(BOT_DATA_PATH)) {
      try {
        const botData = JSON.parse(fs.readFileSync(BOT_DATA_PATH, 'utf-8'));
        if (botData?.teleportPoints && botData.teleportPoints[key] && typeof botData.teleportPoints[key] === 'object' && ('x' in botData.teleportPoints[key])) {
          if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
          botConfig.teleportPoints[key] = botData.teleportPoints[key];
          return botData.teleportPoints[key];
        }
      } catch (e) {}
    }
    // 4. Global teleport points storage
    const globalTp = getGlobalTeleportPoints();
    if (globalTp && globalTp[key] && typeof globalTp[key] === 'object' && ('x' in globalTp[key])) {
      if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
      botConfig.teleportPoints[key] = globalTp[key];
      return globalTp[key];
    }
    return null;
  };

  // D. Teleport to Bottom Point ("تحت", "!تحت", "/تحت", "انزل تحت", "نقل تحت", "الانتقال تحت", "نزول", "انزل", "down", "!down")
  const goDownMatch = normalizedMsg.match(/^(?:!|\/)?(?:تحت|انزل[\s_]*تحت|نقل[\s_]*تحت|الانتقال[\s_]*تحت|نزول|انزل|down)$/i);
  if (goDownMatch) {
    const pt = resolveTeleportPoint('down');
    if (!pt) {
      sendChatMessage(`⚠️ لم يتم تعيين نقطة "تحت" بعد في هذه الغرفة. (يمكن للمشرفين تعيينها عبر: "تعيين نقطة تحت")`, '#E74C3C');
      return;
    }
    const realId = resolveRealUserId(senderUserId, sender);
    const ok = teleportUserToPosition(realId, sender, pt.x, pt.y, pt.z, pt.facing);
    if (ok) {
      // Execute command silently without reply message per user request
      sendLog('info', `🚀 تم نقل @${sender} إلى نقطة "تحت" بدون رسالة رد.`);
    } else {
      sendChatMessage(`⚠️ تعذر نقل @${sender}. تأكد من تواجدك بالغرفة ومنح البوت رتبة مصمم Designer أو مشرف في إعدادات الغرفة.`, '#E74C3C');
    }
    return;
  }

  // E2. Teleport to Top 2 Point ("فوق 2", "فوق2", "!فوق 2", "!فوق2", "/فوق 2", "اطلع فوق 2", "نقل فوق 2", "الانتقال فوق 2", "صعود 2", "up2", "up 2")
  const goUp2Match = normalizedMsg.match(/^(?:!|\/)?(?:فوق[\s_]*2|اطلع[\s_]*فوق[\s_]*2|نقل[\s_]*فوق[\s_]*2|الانتقال[\s_]*فوق[\s_]*2|صعود[\s_]*2|up[\s_]*2)$/i);
  if (goUp2Match) {
    const pt = resolveTeleportPoint('up2');
    if (!pt) {
      sendChatMessage(`⚠️ لم يتم تعيين نقطة "فوق 2" بعد في هذه الغرفة. (يمكن للمشرفين تعيينها عبر: "تعيين نقطة فوق 2")`, '#E74C3C');
      return;
    }
    const realId = resolveRealUserId(senderUserId, sender);
    const ok = teleportUserToPosition(realId, sender, pt.x, pt.y, pt.z, pt.facing);
    if (ok) {
      // Execute command silently without reply message per user request
      sendLog('info', `🚀 تم نقل @${sender} إلى نقطة "فوق 2" بدون رسالة رد.`);
    } else {
      sendChatMessage(`⚠️ تعذر نقل @${sender}. تأكد من تواجدك بالغرفة ومنح البوت رتبة مصمم Designer أو مشرف في إعدادات الغرفة.`, '#E74C3C');
    }
    return;
  }

  // E. Teleport to Top Point ("فوق", "!فوق", "/فوق", "اطلع فوق", "نقل فوق", "الانتقال فوق", "صعود", "اطلع", "up", "!up")
  const goUpMatch = normalizedMsg.match(/^(?:!|\/)?(?:فوق|اطلع[\s_]*فوق|نقل[\s_]*فوق|الانتقال[\s_]*فوق|صعود|اطلع|up)$/i);
  if (goUpMatch && !normalizedMsg.includes('2')) {
    const pt = resolveTeleportPoint('up');
    if (!pt) {
      sendChatMessage(`⚠️ لم يتم تعيين نقطة "فوق" بعد في هذه الغرفة. (يمكن للمشرفين تعيينها عبر: "تعيين نقطة فوق")`, '#E74C3C');
      return;
    }
    const ptFinal = pt;
    const realId = resolveRealUserId(senderUserId, sender);
    const ok = teleportUserToPosition(realId, sender, ptFinal.x, ptFinal.y, ptFinal.z, ptFinal.facing);
    if (ok) {
      // Execute command silently without reply message per user request
      sendLog('info', `🚀 تم نقل @${sender} إلى نقطة "فوق" بدون رسالة رد.`);
    } else {
      sendChatMessage(`⚠️ تعذر نقل @${sender}. تأكد من تواجدك بالغرفة ومنح البوت رتبة مصمم Designer أو مشرف في إعدادات الغرفة.`, '#E74C3C');
    }
    return;
  }

  // F. Teleport to VIP Point ("vip", "!vip", "/vip", "في اي بي", "صعود الى vip", "صعود الى نقطة vip", "نقطة vip")
  const goVipMatch = normalizedMsg.match(/^(?:!|\/)?(?:vip|في[\s_]*اي[\s_]*بي|الفي[\s_]*اي[\s_]*بي|(?:فوق|صعود|انتقال|نقل|صعدني|ارفعني|وديني|خذني|اطلع)(?:[\s_]+(?:إلى|الي|ل))?(?:[\s_]+نقطة)?[\s_]*vip|نقطة[\s_]*vip|teleport[\s_]*vip|tp[\s_]*vip)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:vip|في[\s_]*اي[\s_]*بي|الفي[\s_]*اي[\s_]*بي|(?:فوق|صعود|انتقال|نقل|صعدني|ارفعني|وديني|خذني|اطلع)(?:[\s_]+(?:إلى|الي|ل))?(?:[\s_]+نقطة)?[\s_]*vip|نقطة[\s_]*vip|teleport[\s_]*vip|tp[\s_]*vip)$/i);
  if (goVipMatch) {
    if (roleLevel < 2) {
      sendChatMessage(`🔒 عفواً @${sender}، منطقة VIP مخصصة حصرياً لأصحاب أهلية VIP والمشرفين ومالك الغرفة! (رتبتك: مستخدم عادي)`, '#E74C3C');
      return;
    }
    const pt = resolveTeleportPoint('vip');
    if (!pt) {
      sendChatMessage(`⚠️ لم يتم تعيين نقطة "VIP" بعد في هذه الغرفة. (يمكن للمشرفين تعيينها عبر: "تعيين نقطة vip")`, '#E74C3C');
      return;
    }
    const realId = resolveRealUserId(senderUserId, sender);
    const ok = teleportUserToPosition(realId, sender, pt.x, pt.y, pt.z, pt.facing);
    if (ok) {
      // Execute command silently without reply message per user request
      sendLog('info', `👑✨ تم نقل @${sender} إلى منطقة VIP بدون رسالة رد.`);
    } else {
      sendChatMessage(`⚠️ تعذر نقل @${sender}. تأكد من منح البوت رتبة مصمم Designer أو مشرف في إعدادات الغرفة.`, '#E74C3C');
    }
    return;
  }

  // ============================================================================
  // 💃 DANCE ZONE COMMANDS (مناطق ونقاط الرقص التلقائية غير المكررة في حلقة لا نهائية)
  // ============================================================================

  // 1. Cancel / Delete Dance Zones:
  const isDeleteAllZones = normalizedMsg.match(/^(?:!|\/|#)?(?:الغاء|إلغاء|حذف|مسح|ازالة|إزالة|del|delete|remove|clear)[\s_]*(?:كل|جميع|all)?[\s_]*(?:مناطق|نقاط)?[\s_]*(?:الرقص|رقص|dance|dancezones|dance_zones)[\s_]*(?:كلها|جميعها|all)?$/i);
  const cancelSpecificZoneMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:الغاء|إلغاء|حذف|مسح|ازالة|إزالة|del|delete|remove|clear)[\s_]*(?:تعيين[\s_]+)?(?:منطقة|منطقه|نقطة|نقطه|النطاق|نطاق)?[\s_]*(?:الرقص|رقص|dance|dancezone|dance_zone)(?:\s+(?:رقم|#))?(?:\s*([0-9]+))?$/i);

  if ((isDeleteAllZones && normalizedMsg.includes('كل') || normalizedMsg.includes('جميع') || normalizedMsg.includes('مناطق') || normalizedMsg.includes('نقاط')) || cancelSpecificZoneMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، إلغاء وحذف مناطق الرقص مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    if (!botConfig.danceZones || Object.keys(botConfig.danceZones).length === 0) {
      sendChatMessage(`📍 لا توجد أي مناطق أو نقاط رقص معينة حالياً في الغرفة لحذفها.`, '#3498DB');
      return;
    }

    // A) Delete ALL zones
    if ((isDeleteAllZones && (normalizedMsg.includes('كل') || normalizedMsg.includes('جميع') || normalizedMsg.includes('مناطق') || normalizedMsg.includes('نقاط'))) || normalizedMsg.includes('cleardancezones')) {
      botConfig.danceZones = {};
      try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

      // Immediately stop all dancing users and send stop emote
      for (const cleanUser of Array.from(activeDanceZoneUsers.keys())) {
        stopUserDanceZone(cleanUser, true);
      }
      checkAllPlayersDanceZones();

      sendChatMessage(`🗑️ تم حذف وإلغاء جميع مناطق ونقاط الرقص بنجاح من الغرفة وتوقف جميع اللاعبين عن الرقص! ✨`, '#2ECC71');
      sendLog('info', `🗑️ تم مسح جميع مناطق الرقص بواسطة @${sender}`);
      return;
    }

    // B) Delete Specific Zone or Single Zone
    let targetZoneNum = cancelSpecificZoneMatch && cancelSpecificZoneMatch[1] ? parseInt(cancelSpecificZoneMatch[1], 10) : null;
    const existingZoneKeys = Object.keys(botConfig.danceZones);

    if (targetZoneNum === null) {
      if (existingZoneKeys.length === 1) {
        targetZoneNum = parseInt(existingZoneKeys[0], 10);
      } else {
        // Multiple zones exist, delete all or instruct
        botConfig.danceZones = {};
        try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

        for (const cleanUser of Array.from(activeDanceZoneUsers.keys())) {
          stopUserDanceZone(cleanUser, true);
        }
        checkAllPlayersDanceZones();

        sendChatMessage(`🗑️ تم حذف وإلغاء جميع مناطق الرقص (${existingZoneKeys.length} منطقة) وتوقف الرقص فوراً!`, '#2ECC71');
        sendLog('info', `🗑️ تم مسح مناطق الرقص بواسطة @${sender}`);
        return;
      }
    }

    const zKey = String(targetZoneNum);
    if (!botConfig.danceZones[zKey]) {
      sendChatMessage(`⚠️ منطقة/نقطة الرقص #${targetZoneNum} غير موجودة. اكتب "مناطق الرقص" لعرض النقاط المعينة.`, '#E74C3C');
      return;
    }

    delete botConfig.danceZones[zKey];
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

    // Immediately stop all players who were dancing in that zone or no longer in any zone
    for (const [cleanUser, entry] of Array.from(activeDanceZoneUsers.entries())) {
      const p = roomPlayers.get(cleanUser);
      if (!p || isPlayerInAnyDanceZone(p) === false || String(entry.currentZoneId) === String(targetZoneNum)) {
        stopUserDanceZone(cleanUser, true);
      }
    }
    checkAllPlayersDanceZones();

    sendChatMessage(`🗑️ تم إلغاء وحذف منطقة/نقطة الرقص #${targetZoneNum} بنجاح وتوقف الرقص عن اللاعبين بداخلها!`, '#2ECC71');
    sendLog('info', `🗑️ تم إلغاء منطقة الرقص #${targetZoneNum} بواسطة @${sender}`);
    return;
  }

  // 2. Set / Define Dance Zone: "تعيين منطقة رقص 1", "تعيين نقطة رقص 1", "تحديد منطقة رقص", "setdancezone 1"
  const setDanceZoneMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين|تحديد|اضافة|إضافة|حفظ|احفظ|set)[\s_]*(?:منطقة|منطقه|نقطة|نقطه|النطاق|نطاق)?[\s_]*(?:الرقص|رقص|dance|dancezone|dance_zone)(?:\s+(?:رقم|#))?(?:\s*([0-9]+))?(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setDanceZoneMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين مناطق الرقص مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    if (!botConfig.danceZones) botConfig.danceZones = {};
    let zoneNum = setDanceZoneMatch[1] ? parseInt(setDanceZoneMatch[1], 10) : null;
    if (!zoneNum) {
      // Find next available integer
      let maxNum = 0;
      Object.keys(botConfig.danceZones).forEach(k => {
        const n = parseInt(k, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      zoneNum = maxNum + 1;
    }

    const zKey = String(zoneNum);
    let pos;

    if (setDanceZoneMatch[2] && setDanceZoneMatch[3] && setDanceZoneMatch[4]) {
      pos = {
        x: formatPosNumber(parseFloat(setDanceZoneMatch[2])),
        y: formatPosNumber(parseFloat(setDanceZoneMatch[3])),
        z: formatPosNumber(parseFloat(setDanceZoneMatch[4]))
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_dance_zone_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }

    botConfig.danceZones[zKey] = {
      id: zoneNum,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      radius: 1.1, // Tight, single-spot 1.1-tile precision
      setBy: sender,
      createdAt: Date.now()
    };

    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}

    sendChatMessage(`💃📍 تم تعيين وحفظ منطقة/نقطة الرقص #${zoneNum} بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! أي لاعب يقف في هذه النقطة سيرقص تلقائياً حلقة لا نهائية من الرقصات غير المكررة، ويتوقف الرقص فور خروجه أو حذف النقطة 🎶✨`, '#2ECC71');
    sendLog('info', `💃 تم تعيين منطقة الرقص #${zoneNum} بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);

    // Check players immediately
    setTimeout(checkAllPlayersDanceZones, 150);
    return;
  }

  // 3. List Active Dance Zones: "مناطق الرقص", "نقاط الرقص", "مناطق رقص", "نقاط رقص", "dancezones"
  const listDanceZonesMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:مناطق[\s_]*الرقص|نقاط[\s_]*الرقص|مناطق[\s_]*رقص|نقاط[\s_]*رقص|قائمة[\s_]*مناطق[\s_]*الرقص|dancezones|dance_zones)$/i);
  if (listDanceZonesMatch) {
    const zones = Object.values(botConfig.danceZones || {});
    if (zones.length === 0) {
      sendChatMessage(`📍 لا توجد مناطق رقص معينة حالياً في الغرفة. لتعيين نقطة رقص جديدة: "تعيين منطقة رقص 1" وأنت واقف في المكان المطلوب.`, '#3498DB');
    } else {
      let msg = `💃 قائمة مناطق ونقاط الرقص النشطة (${zones.length} منطقة):\n`;
      zones.forEach(z => {
        msg += `• نقطة #${z.id}: (X: ${z.x} | Y: ${z.y} | Z: ${z.z})\n`;
      });
      msg += `💡 للإلغاء: "الغاء منطقة رقص [رقم]" أو "حذف كل مناطق الرقص"`;
      sendChatMessage(msg, '#2ECC71');
    }
    return;
  }

  // 1. Save Outfit Command: e.g. "احفظ طقم 100:بدلة", "احفظ طقم :100بدلة", "احفظ طقم 100 بدلة", "احفظ طقم بدلة", "!save_outfit ..."
  const saveOutfitCmdMatch = message.trim().match(/^(?:!|\/)?(?:احفظ\s*طقم|حفظ\s*طقم|احفظ_طقم|saveoutfit|save_outfit)(?:\s*:?\s*)(.*)$/i);
  if (saveOutfitCmdMatch) {
    saveCustomOutfitFromChat(saveOutfitCmdMatch[1].trim(), sender);
    return;
  }

  // ============================================================================
  // 💃 DANCE ASSIGNMENT & SHORTCUT CHAT SYSTEM (نظام تعيين وحفظ الرقصات والاختصارات)
  // ============================================================================

  // 1. Assign Dance by Number & URL/ID: "تعيين رقصة 23 https://high.rs/item?id=dance-macarena&type=emote"
  const setDanceCmdMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*رقصة|تعيين[\s_]*رقصه|اضافة[\s_]*رقصة|اضافة[\s_]*رقصه|اضف[\s_]*رقصة|اضف[\s_]*رقصه|إضافة[\s_]*رقصة|إضافة[\s_]*رقصه|إضف[\s_]*رقصة|حفظ[\s_]*رقصة|حفظ[\s_]*رقصه|احفظ[\s_]*رقصة|إحفظ[\s_]*رقصة|سجل[\s_]*رقصة|سجل[\s_]*رقصه|تسجيل[\s_]*رقصة|تغيير[\s_]*رقصة|تغيير[\s_]*رقصه|set[\s_]*dance|set[\s_]*emote|add[\s_]*dance|add[\s_]*emote)(?:\s+(?:رقم|#)?\s*([0-9]+))?(?:\s+|:|=)(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/|#)?(?:تعيين[\s_]*رقصه|اضافه[\s_]*رقصه|اضف[\s_]*رقصه|حفظ[\s_]*رقصه|احفظ[\s_]*رقصه|سجل[\s_]*رقصه|تسجيل[\s_]*رقصه|تغيير[\s_]*رقصه|set[\s_]*dance|set[\s_]*emote|add[\s_]*dance|add[\s_]*emote)(?:\s+(?:رقم|#)?\s*([0-9]+))?(?:\s+|:|=)(.+)$/i);

  const setDanceCmdMatchReverse = !setDanceCmdMatch ? (
    normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*رقصة|تعيين[\s_]*رقصه|اضافة[\s_]*رقصة|اضافة[\s_]*رقصه|اضف[\s_]*رقصة|اضف[\s_]*رقصه|إضافة[\s_]*رقصة|إضافة[\s_]*رقصه|إضف[\s_]*رقصة|حفظ[\s_]*رقصة|حفظ[\s_]*رقصه|احفظ[\s_]*رقصة|إحفظ[\s_]*رقصة|سجل[\s_]*رقصة|سجل[\s_]*رقصه|تسجيل[\s_]*رقصة|تغيير[\s_]*رقصة|تغيير[\s_]*رقصه|set[\s_]*dance|set[\s_]*emote|add[\s_]*dance|add[\s_]*emote)\s+(https?:\/\/\S+|[a-zA-Z0-9_\-]+)\s+(?:رقم|\s+#)?\s*([0-9]+)$/i) ||
    normalizedCmd.match(/^(?:!|\/|#)?(?:تعيين[\s_]*رقصه|اضافه[\s_]*رقصه|اضف[\s_]*رقصه|حفظ[\s_]*رقصه|احفظ[\s_]*رقصه|سجل[\s_]*رقصه|تسجيل[\s_]*رقصه|تغيير[\s_]*رقصه|set[\s_]*dance|set[\s_]*emote|add[\s_]*dance|add[\s_]*emote)\s+(https?:\/\/\S+|[a-zA-Z0-9_\-]+)\s+(?:رقم|\s+#)?\s*([0-9]+)$/i)
  ) : null;

  if (setDanceCmdMatch || setDanceCmdMatchReverse) {
    if (!isOwnerOrAllowed) {
      sendChatMessage(`🔒 عفواً @${sender}، تعيين وتعديل الرقصات مخصص للمالك والمشرفين فقط.`, '#E74C3C');
      return;
    }

    const explicitNum = setDanceCmdMatch ? (setDanceCmdMatch[1] ? parseInt(setDanceCmdMatch[1], 10) : null) : parseInt(setDanceCmdMatchReverse[2], 10);
    const rawLinkOrId = setDanceCmdMatch ? setDanceCmdMatch[2].trim() : setDanceCmdMatchReverse[1].trim();
    const cleanEmoteId = extractEmoteIdFromInput(rawLinkOrId) || rawLinkOrId.trim();

    if (!cleanEmoteId || cleanEmoteId.length < 2) {
      sendChatMessage(`⚠️ عفواً @${sender}، يرجى وضع رابط أو معرّف صحيح للرقصة!\nمثال: تعيين رقصة 23 https://high.rs/item?id=dance-macarena&type=emote`, '#E74C3C');
      return;
    }

    if (explicitNum !== null && explicitNum <= 0) {
      sendChatMessage(`⚠️ عفواً @${sender}، رقم (0) مخصص لإيقاف الرقص ولا يمكن تعيينه كرقصة!`, '#E74C3C');
      return;
    }

    let customList = getGlobalCustomEmotes();

    // ⛔ نظام تجنب تكرار الرقصات: ينطبق فقط وحصرياً على الرقصات المعينة يدوياً (custom emotes)
    const existingManualSlot = findManualEmoteSlot(cleanEmoteId, explicitNum);
    if (existingManualSlot !== null && explicitNum !== null && existingManualSlot !== explicitNum) {
      sendLog('warn', `❌ رفض تعيين رقصة #${explicitNum} (${cleanEmoteId}) بطلب من @${sender}: الرقصة معينة يدوياً بالفعل في رقصة رقم #${existingManualSlot}`);
      sendChatMessage(`❌ فشل التعيين: هذه الرقصة (${cleanEmoteId}) معينة يدوياً بالفعل في رقصة رقم #${existingManualSlot}!\n💡 ستبقى في رقم #${existingManualSlot} لتجنب تكرار الرقصات.`, '#E74C3C');
      return;
    }

    let danceNum = explicitNum;
    if (!danceNum) {
      if (existingManualSlot !== null) {
        danceNum = existingManualSlot;
      } else {
        let nextAvailable = 1;
        while (customList.some(x => Number(x.id) === nextAvailable)) {
          nextAvailable++;
        }
        danceNum = nextAvailable;
      }
    }

    const nameArText = `رقصة #${danceNum} (${cleanEmoteId}) 💃`;
    const savedEmoteRecord = {
      id: danceNum,
      emoteStringId: cleanEmoteId,
      url: rawLinkOrId.includes('http') ? rawLinkOrId : `https://high.rs/item?id=${cleanEmoteId}&type=emote`,
      nameAr: nameArText,
      nameEn: cleanEmoteId,
      triggerWord: undefined,
      category: 'dance',
      createdAt: Date.now(),
      createdBy: sender
    };

    // Update in-memory HIGHRISE_EMOTES_MAP
    HIGHRISE_EMOTES_MAP[danceNum] = {
      id: cleanEmoteId,
      nameAr: nameArText
    };

    // Update custom_emotes.json file
    const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
    const existingIdx = customList.findIndex(x => Number(x.id) === danceNum);
    if (existingIdx !== -1) {
      savedEmoteRecord.triggerWord = customList[existingIdx].triggerWord;
      customList[existingIdx] = { ...customList[existingIdx], ...savedEmoteRecord };
    } else {
      customList.push(savedEmoteRecord);
    }
    customList.sort((a, b) => Number(a.id) - Number(b.id));

    try {
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(customList, null, 2), 'utf-8');
    } catch (e) {}

    // Update local bot config
    botConfig.customEmotes = customList;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    // Send IPC to main server to sync to all other bots and web UI
    try {
      if (process.send) {
        process.send({ type: 'SAVE_CUSTOM_EMOTE', emote: savedEmoteRecord });
      }
    } catch (e) {}

    // Calculate next available number
    let nextAvailableAfter = 1;
    while (customList.some(x => Number(x.id) === nextAvailableAfter) || nextAvailableAfter === danceNum) {
      nextAvailableAfter++;
    }

    sendLog('info', `💃 تم تعيين وتحديث رقصة رقم #${danceNum} (${cleanEmoteId}) في الموقع لجميع البوتات بطلب من @${sender}`);
    sendChatMessage(`✅ تم تعيين رقصة رقم #${danceNum} (${cleanEmoteId}) وحفظها وتطبيقها على جميع البوتات بنجاح! 💃✨ اكتب "${danceNum}" لتشغيلها.\n💡 الرقم الموالي المتاح للتعيين هو: #${nextAvailableAfter}`, '#2ECC71');
    return;
  }

  // 1.5. Delete Dance Command: "حذف رقصة 4", "مسح رقصة 4", "ازالة رقصة 4", "delete dance 4"
  const deleteDanceCmdMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:حذف|مسح|ازالة|إزالة|الغاء|إلغاء|delete|remove)[\s_]*(?:رقصة|رقصه|dance|emote)[\s_]*(?:رقم|#)?\s*([0-9]+)$/i) ||
    normalizedCmd.match(/^(?:!|\/|#)?(?:حذف|مسح|ازاله|الغاء|delete|remove)[\s_]*(?:رقصه|dance|emote)[\s_]*(?:رقم|#)?\s*([0-9]+)$/i);
  if (deleteDanceCmdMatch) {
    if (!isOwnerOrAllowed) {
      sendChatMessage(`🔒 عفواً @${sender}، حذف الرقصات مخصص للمالك والمشرفين فقط.`, '#E74C3C');
      return;
    }

    const targetDanceNum = parseInt(deleteDanceCmdMatch[1], 10);
    if (targetDanceNum <= 0) {
      sendChatMessage(`⚠️ رقم (0) هو أمر إيقاف الرقص ولا يمكن حذفه.`, '#E74C3C');
      return;
    }

    let customList = getGlobalCustomEmotes();
    const itemIdx = customList.findIndex(x => Number(x.id) === targetDanceNum);
    if (itemIdx === -1) {
      sendChatMessage(`⚠️ عفواً @${sender}، الرقصة رقم #${targetDanceNum} غير موجودة في دليل الرقصات المخصصة!`, '#E74C3C');
      return;
    }

    const deletedItem = customList[itemIdx];
    customList.splice(itemIdx, 1);
    delete HIGHRISE_EMOTES_MAP[targetDanceNum];

    const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
    try {
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(customList, null, 2), 'utf-8');
    } catch (e) {}

    botConfig.customEmotes = customList;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    try {
      if (process.send) {
        process.send({ type: 'UPDATE_CUSTOM_EMOTES', customEmotes: customList });
      }
    } catch (e) {}

    sendLog('info', `🗑️ تم حذف رقصة #${targetDanceNum} (${deletedItem.emoteStringId}) بطلب من @${sender}`);
    sendChatMessage(`🗑️ تم حذف رقصة رقم #${targetDanceNum} (${deletedItem.emoteStringId}) بنجاح!`, '#2ECC71');
    return;
  }

  // ============================================================================
  // 🏷️💃 UNIFIED SHORTCUTS SYSTEM: DANCE SHORTCUTS & PLAYER ALIASES
  // نظام شامل ومنفصل تماماً لاختصارات الرقصات واختصارات أسماء اللاعبين لمنع أي تضارب
  // ============================================================================

  // --- A. LIST & DISPLAY SHORTCUTS (عرض ودليل الاختصارات) ---
  const isDanceShortcutsList = /^(?:!|\/|#)?(?:اختصارات[\s_]*(?:رقص|الرقص|الرقصات|رقصة|رقصه)|قائمة[\s_]*اختصارات[\s_]*(?:الرقص|الرقصات|رقص)|dance[\s_]*shortcuts)$/i.test(normalizedCmd) ||
    cleanMsg === 'اختصارات رقص' || cleanMsg === 'اختصارات الرقص' || cleanMsg === 'اختصارات الرقصات' || cleanMsg === 'رقصات الاختصار';

  if (isDanceShortcutsList) {
    const danceShortcuts = (getGlobalCustomEmotes() || []).filter(e => e && e.triggerWord && String(e.triggerWord).trim().length > 0);
    if (danceShortcuts.length === 0) {
      sendChatMessage(`💃 لا توجد اختصارات رقصات مخصصة مسجلة حالياً.\n💡 لتعيين اختصار رقصة: "تعيين اختصار رقصة [الكلمة] [الرابط]"`, '#3498DB');
      return;
    }
    const formatted = danceShortcuts.map((e, idx) => `${idx + 1}. "${e.triggerWord}" ⬅️ رقصة #${e.id} (${e.emoteStringId})`).join('\n');
    sendChatMessage(`💃 قائمة اختصارات الرقصات المباشرة (${danceShortcuts.length}):\n${formatted}\n\n💡 اكتب الكلمة مباشرة في الشات لتشغيل الرقصة، واكتب "0" لإيقافها.`, '#9B59B6');
    return;
  }

  const isPlayerAliasesList = /^(?:!|\/|#)?(?:اختصارات[\s_]*(?:اللاعبين|لاعبين|الاسماء|أسماء|الاعضاء|أعضاء|المستخدمين)|قائمة[\s_]*(?:اللاعبين|اختصارات[\s_]*اللاعبين)|player[\s_]*aliases|user[\s_]*aliases)$/i.test(normalizedCmd) ||
    cleanMsg === 'اختصارات اللاعبين' || cleanMsg === 'اختصارات لاعبين' || cleanMsg === 'اختصارات الاسماء' || cleanMsg === 'اختصارات أسماء';

  if (isPlayerAliasesList) {
    const entries = Object.values(userAliases || {});
    if (entries.length === 0) {
      sendChatMessage(`📋 لا توجد اختصارات أسماء لاعبين محفوظة حالياً.\n💡 لتعيين اختصار لاعب: "اختصار @username اللقب"`, '#3498DB');
      return;
    }
    const formatted = entries.map((e, idx) => `${idx + 1}. "${e.alias}" ⬅️ @${e.username}`).join('\n');
    sendChatMessage(`🏷️ قائمة اختصارات أسماء اللاعبين (${entries.length}):\n${formatted}\n\n💡 لحذف اختصار لاعب: "حذف اختصار @username"`, '#3498DB');
    return;
  }

  const isGeneralShortcutsGuide = /^(?:!|\/|#)?(?:اختصارات|الاختصارات|قائمة[\s_]*الاختصارات|عرض[\s_]*الاختصارات|دليل[\s_]*الاختصارات|shortcuts|aliases)$/i.test(normalizedCmd) ||
    cleanMsg === 'اختصارات' || cleanMsg === 'الاختصارات' || cleanMsg === 'قائمة الاختصارات' || cleanMsg === 'عرض الاختصارات' || cleanMsg === 'دليل الاختصارات';

  if (isGeneralShortcutsGuide) {
    const danceShortcuts = (getGlobalCustomEmotes() || []).filter(e => e && e.triggerWord && String(e.triggerWord).trim().length > 0);
    const userEntries = Object.values(userAliases || {});

    let guideMsg = `📋 دليل الاختصارات المسجلة بالبوت:\n`;

    if (danceShortcuts.length > 0) {
      guideMsg += `\n💃 اختصارات الرقصات (${danceShortcuts.length}):\n` +
        danceShortcuts.slice(0, 6).map(e => `• "${e.triggerWord}" ⬅️ #${e.id}`).join(' | ');
      if (danceShortcuts.length > 6) guideMsg += ` ...وغيرها`;
      guideMsg += `\n(اكتب "اختصارات رقص" لعرض كل الرقصات)`;
    } else {
      guideMsg += `\n💃 اختصارات الرقصات: لا توجد حالياً (للتعيين: تعيين اختصار رقصة [كلمة] [رابط])`;
    }

    if (userEntries.length > 0) {
      guideMsg += `\n\n🏷️ اختصارات اللاعبين (${userEntries.length}):\n` +
        userEntries.slice(0, 5).map(e => `• "${e.alias}" ⬅️ @${e.username}`).join('\n');
      if (userEntries.length > 5) guideMsg += `...وغيرها`;
      guideMsg += `\n(اكتب "اختصارات اللاعبين" لعرض كل الألقاب)`;
    } else {
      guideMsg += `\n\n🏷️ اختصارات اللاعبين: لا توجد حالياً (للتعيين: اختصار @username اللقب)`;
    }

    sendChatMessage(guideMsg, '#3498DB');
    return;
  }

  // --- B. DELETE SHORTCUTS (حذف الاختصارات بدون تداخل) ---
  // 1. Explicit Dance Shortcut Deletion ("حذف اختصار رقصة [كلمة أو رقم]")
  const delDanceMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:حذف|الغاء|إلغاء|مسح|ازالة|إزالة|del|delete|remove)[\s_]*(?:اختصار[\s_]*رقصة|اختصار[\s_]*رقصه|dance[\s_]*shortcut)\s+(.+)$/i);
  if (delDanceMatch) {
    if (!isOwnerOrAllowed) {
      sendChatMessage(`🔒 عفواً @${sender}، حذف اختصارات الرقصات مخصص للمالك والمشرفين فقط.`, '#E74C3C');
      return;
    }
    const targetQuery = delDanceMatch[1].trim();
    const result = removeDanceShortcut(targetQuery);
    if (result) {
      sendChatMessage(`🗑️ تم حذف وإلغاء اختصار الرقصة "${result.triggerWord || targetQuery}" للرقصة رقم #${result.danceNum} بنجاح!`, '#2ECC71');
      sendLog('info', `🗑️ تم حذف اختصار الرقصة "${result.triggerWord || targetQuery}" بواسطة @${sender}`);
    } else {
      sendChatMessage(`⚠️ لم يتم العثور على اختصار رقصة بالاسم أو الرقم "${targetQuery}".`, '#E74C3C');
    }
    return;
  }

  // 2. Explicit Player Alias Deletion ("حذف اختصار لاعب @username" / "حذف اختصار @username")
  const delPlayerMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:حذف|الغاء|إلغاء|مسح|ازالة|إزالة|del|delete|remove)[\s_]*(?:اختصار[\s_]*(?:لاعب|اللاعب|مستخدم|المستخدم|اسم|الاسم|عضو)|الاختصار|alias)\s+(.+)$/i) ||
    normalizedMsg.match(/^(?:!|\/|#)?(?:حذف|الغاء|إلغاء|مسح|ازالة|إزالة|del|delete|remove)[\s_]*(?:اختصار)\s+@(.+)$/i);

  if (delPlayerMatch) {
    if (roleLevel < 3 && !isOwnerOrAllowed) {
      sendChatMessage(`🔒 عفواً @${sender}، حذف اختصارات اللاعبين مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    const rawTarget = delPlayerMatch[1].trim();
    const deletedUser = deleteUserAlias(rawTarget);
    if (deletedUser) {
      sendChatMessage(`🗑️ تم حذف وإلغاء اختصار اللاعب @${deletedUser} بنجاح!`, '#2ECC71');
      sendLog('info', `🗑️ تم حذف اختصار اللاعب @${deletedUser} بواسطة @${sender}`);
    } else {
      sendChatMessage(`⚠️ لم يتم العثور على اختصار مسجل للاعب أو اللقب "${rawTarget}".`, '#E74C3C');
    }
    return;
  }

  // 3. General Shortcut Deletion ("حذف اختصار [target]")
  const delGeneralMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:حذف|الغاء|إلغاء|مسح|ازالة|إزالة|del|delete|remove)[\s_]*(?:اختصار|shortcut)\s+(.+)$/i);
  if (delGeneralMatch) {
    if (!isOwnerOrAllowed && roleLevel < 3) {
      sendChatMessage(`🔒 عفواً @${sender}، حذف الاختصارات مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    const rawTarget = delGeneralMatch[1].trim();
    // First try: Player Alias
    const deletedUser = deleteUserAlias(rawTarget);
    if (deletedUser) {
      sendChatMessage(`🗑️ تم حذف اختصار اللاعب @${deletedUser} بنجاح!`, '#2ECC71');
      sendLog('info', `🗑️ تم حذف اختصار اللاعب @${deletedUser} بواسطة @${sender}`);
      return;
    }
    // Second try: Dance Shortcut
    const deletedDance = removeDanceShortcut(rawTarget);
    if (deletedDance) {
      sendChatMessage(`🗑️ تم حذف اختصار الرقصة "${deletedDance.triggerWord || rawTarget}" (رقصة #${deletedDance.danceNum}) بنجاح!`, '#2ECC71');
      sendLog('info', `🗑️ تم حذف اختصار الرقصة "${deletedDance.triggerWord || rawTarget}" بواسطة @${sender}`);
      return;
    }

    sendChatMessage(`⚠️ لم يتم العثور على اختصار لاعب أو اختصار رقصة باسم "${rawTarget}".\n💡 لحذف اختصار لاعب: "حذف اختصار @username"\n💡 لحذف اختصار رقصة: "حذف اختصار رقصة [الكلمة]"`, '#E74C3C');
    return;
  }

  // --- C. SET PLAYER ALIAS (تعيين اختصار لاعب / اسم) ---
  // Matches:
  // "اختصار @username اللقب"
  // "اختصار لاعب @username اللقب"
  // "تعيين اختصار @username اللقب"
  // "تعيين اختصار لاعب @username اللقب"
  // "اضافة اختصار @username اللقب"
  // "alias @username [alias]"
  const explicitPlayerAliasCmd = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*)?(?:اختصار[\s_]*(?:لاعب|اللاعب|مستخدم|المستخدم|اسم|الاسم|عضو|العضو)|alias[\s_]*(?:player|user)?)\s+(?:@|\()?([a-zA-Z0-9._]+)(?:\))?\s+(.+)$/i);
  const mentionPlayerAliasCmd = !explicitPlayerAliasCmd ? normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*اختصار|اضافة[\s_]*اختصار|اضف[\s_]*اختصار|إضافة[\s_]*اختصار|إضف[\s_]*اختصار|حفظ[\s_]*اختصار|احفظ[\s_]*اختصار|سجل[\s_]*اختصار|اختصار|alias|shortcut)\s+@([a-zA-Z0-9._]+)\s+(.+)$/i) : null;
  const generalAliasCmd = (!explicitPlayerAliasCmd && !mentionPlayerAliasCmd) ? normalizedMsg.match(/^(?:!|\/|#)?(?:اختصار|alias)\s+(?:@|\()?([a-zA-Z0-9._]+)(?:\))?\s+(.+)$/i) : null;

  let playerAliasMatch = explicitPlayerAliasCmd || mentionPlayerAliasCmd;
  if (!playerAliasMatch && generalAliasCmd) {
    const firstArg = generalAliasCmd[1].toLowerCase().trim();
    const secondArg = generalAliasCmd[2].toLowerCase().trim();
    // Ensure this is NOT a dance command
    const isDanceWord = firstArg === 'رقصة' || firstArg === 'رقصه' || firstArg === 'dance' || firstArg === 'emote';
    const isDanceUrlOrId = secondArg.includes('http') || secondArg.includes('high.rs') || /^(?:dance-|emote-|idle-|sit-|pose-)/.test(secondArg);
    if (!isDanceWord && !isDanceUrlOrId) {
      playerAliasMatch = generalAliasCmd;
    }
  }

  if (playerAliasMatch) {
    if (roleLevel < 3 && !isOwnerOrAllowed) {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين اختصارات اللاعبين مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    const targetUser = playerAliasMatch[1].replace(/[@()\[\]]/g, '').trim();
    const aliasPhrase = playerAliasMatch[2].trim();

    if (!targetUser || !aliasPhrase) {
      sendChatMessage(`⚠️ صيغة الأمر غير صحيحة. مثال: "اختصار @XZRZo_oBANX ادمن روحي"`, '#E74C3C');
      return;
    }

    // 🛡️ فحص التضارب مع اختصارات الرقصات
    const customList = getGlobalCustomEmotes() || [];
    const cleanAliasLower = aliasPhrase.toLowerCase().trim();
    const conflictDance = customList.find(e => e.triggerWord && e.triggerWord.toLowerCase().trim() === cleanAliasLower);
    if (conflictDance) {
      sendChatMessage(`⚠️ عفواً @${sender}، العبارة "${aliasPhrase}" مسجلة كاختصار لتشغيل رقصة (#${conflictDance.id})!\n💡 يرجى اختيار لقب آخر للاعب لتجنب التضارب بين الرقص والأسماء.`, '#E74C3C');
      return;
    }

    const cleanUser = targetUser.toLowerCase();
    userAliases[cleanUser] = {
      username: targetUser,
      alias: aliasPhrase,
      setBy: sender,
      updatedAt: Date.now()
    };

    saveUserAliases(userAliases);
    sendChatMessage(`✨ تم حفظ الاختصار بنجاح! تم ربط اللقب "${aliasPhrase}" باللاعب @${targetUser} ومحفوظ في البوت دائماً. 🏷️`, '#2ECC71');
    sendLog('info', `🏷️ تم تعيين اختصار "${aliasPhrase}" للاعب @${targetUser} بواسطة @${sender}`);
    return;
  }

  // --- D. SET DANCE SHORTCUT (تعيين اختصار رقصة) ---
  // Matches:
  // "تعيين اختصار رقصة [رقم]? [كلمة] [رابط أو معرف]"
  // "اختصار رقصة [رقم]? [كلمة] [رابط أو معرف]"
  // "اضافة اختصار رقصة [رقم]? [كلمة] [رابط أو معرف]"
  // "حفظ اختصار رقصة [رقم]? [كلمة] [رابط أو معرف]"
  // "تعيين اختصار [كلمة] [رابط أو معرف]" (where link is URL or known emote ID, and word does not start with @)
  const setDanceShortcutMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*اختصار[\s_]*رقصة|تعيين[\s_]*اختصار[\s_]*رقصه|اضافة[\s_]*اختصار[\s_]*رقصة|اضافة[\s_]*اختصار[\s_]*رقصه|اضف[\s_]*اختصار[\s_]*رقصة|إضافة[\s_]*اختصار[\s_]*رقصة|حفظ[\s_]*اختصار[\s_]*رقصة|احفظ[\s_]*اختصار[\s_]*رقصة|سجل[\s_]*اختصار[\s_]*رقصة|اختصار[\s_]*رقصة|اختصار[\s_]*رقصه|set[\s_]*dance[\s_]*shortcut|add[\s_]*dance[\s_]*shortcut)(?:\s+رقم|\s+#)?(?:\s+(\d+))?\s+([^\s:]+)(?:\s+|:)(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/|#)?(?:تعيين[\s_]*اختصار[\s_]*رقصه|اضافه[\s_]*اختصار[\s_]*رقصه|اضف[\s_]*اختصار[\s_]*رقصه|حفظ[\s_]*اختصار[\s_]*رقصه|احفظ[\s_]*اختصار[\s_]*رقصه|سجل[\s_]*اختصار[\s_]*رقصه|اختصار[\s_]*رقصه)(?:\s+رقم|\s+#)?(?:\s+(\d+))?\s+([^\s:]+)(?:\s+|:)(.+)$/i) ||
    normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]*اختصار|اضافة[\s_]*اختصار|اضف[\s_]*اختصار|إضافة[\s_]*اختصار|حفظ[\s_]*اختصار|احفظ[\s_]*اختصار)\s+([^\s@:][^\s:]*)\s+(https?:\/\/\S+|dance-\S+|emote-\S+|idle-\S+|sit-\S+|pose-\S+)$/i);

  if (setDanceShortcutMatch) {
    if (!isOwnerOrAllowed) {
      sendChatMessage(`🔒 عفواً @${sender}، تعيين اختصارات الرقصات مخصص للمالك والمشرفين فقط.`, '#E74C3C');
      return;
    }

    let explicitNum = null;
    let shortcutWord = '';
    let rawLinkOrId = '';

    if (setDanceShortcutMatch.length >= 5) {
      explicitNum = setDanceShortcutMatch[1] ? parseInt(setDanceShortcutMatch[1], 10) : null;
      shortcutWord = (setDanceShortcutMatch[2] || '').trim();
      rawLinkOrId = (setDanceShortcutMatch[3] || '').trim();
    } else {
      // Form: "تعيين اختصار [word] [url]"
      shortcutWord = (setDanceShortcutMatch[1] || '').trim();
      rawLinkOrId = (setDanceShortcutMatch[2] || '').trim();
    }

    const cleanEmoteId = extractEmoteIdFromInput(rawLinkOrId) || rawLinkOrId.trim();

    if (explicitNum !== null && explicitNum <= 0) {
      sendChatMessage(`⚠️ عفواً @${sender}، رقم (0) مخصص لإيقاف الرقص ولا يمكن تعيينه كرقصة!`, '#E74C3C');
      return;
    }

    if (shortcutWord.startsWith('@')) {
      sendChatMessage(`⚠️ عفواً @${sender}، اختصار الرقصة لا يجب أن يبدأ بـ @!\n💡 لتسجيل اختصار للاعب استخدم: "اختصار @username اللقب"`, '#E74C3C');
      return;
    }

    const cleanWordLower = shortcutWord.toLowerCase().trim();

    // 🛡️ فحص عدم استخدام كلمات التوقف أو الأوامر الأساسية
    if (cleanWordLower === '0' || cleanWordLower === 'توقف' || cleanWordLower === 'stop' || cleanWordLower === 'وقف' || cleanWordLower === 'رقصة' || cleanWordLower === 'رقصه' || cleanWordLower === 'ايقاف' || cleanWordLower === 'إيقاف') {
      sendChatMessage(`⚠️ عفواً @${sender}، كلمة "${shortcutWord}" محجوزة لإيقاف الرقص ولا يمكن استخدامها كاختصار!`, '#E74C3C');
      return;
    }

    // 🛡️ فحص التضارب مع ألقاب وأسماء اللاعبين
    const conflictUserAlias = Object.values(userAliases || {}).find(u => 
      (u.alias && u.alias.toLowerCase().trim() === cleanWordLower) ||
      (u.username && u.username.toLowerCase().trim() === cleanWordLower)
    );
    if (conflictUserAlias) {
      sendChatMessage(`⚠️ عفواً @${sender}، الكلمة "${shortcutWord}" مسجلة كاختصار للاعب @${conflictUserAlias.username}!\n💡 يرجى اختيار كلمة أخرى لاختصار الرقصة لتجنب التضارب.`, '#E74C3C');
      return;
    }

    if (!cleanEmoteId || cleanEmoteId.length < 2) {
      sendChatMessage(`⚠️ عفواً @${sender}، يرجى وضع رابط أو معرّف صحيح للرقصة مع الاختصار!\nمثال: تعيين اختصار رقصة ريست https://high.rs/item?id=dance-macarena&type=emote`, '#E74C3C');
      return;
    }

    let customList = getGlobalCustomEmotes() || [];

    // ⛔ نظام تجنب تكرار الرقصات: ينطبق على الرقصات المعينة يدوياً
    const existingManualSlot = findManualEmoteSlot(cleanEmoteId, explicitNum);
    if (explicitNum && existingManualSlot !== null && existingManualSlot !== explicitNum) {
      sendLog('warn', `❌ رفض تعيين اختصار رقصة "${shortcutWord}" للرقم #${explicitNum}: الرقصة (${cleanEmoteId}) معينة يدوياً بالفعل في رقم #${existingManualSlot}`);
      sendChatMessage(`❌ فشل التعيين: هذه الرقصة (${cleanEmoteId}) معينة يدوياً بالفعل في رقصة رقم #${existingManualSlot}!\n💡 ستبقى في رقم #${existingManualSlot} لتجنب تكرار الرقصات.`, '#E74C3C');
      return;
    }

    // Determine target dance number (explicit or matched existing manual slot or next available slot)
    let finalDanceNum = explicitNum;
    if (!finalDanceNum) {
      if (existingManualSlot !== null) {
        finalDanceNum = existingManualSlot;
      } else {
        const foundInCustom = customList.find(x => x.emoteStringId === cleanEmoteId || (x.triggerWord && x.triggerWord.toLowerCase() === shortcutWord.toLowerCase()));
        if (foundInCustom && foundInCustom.id) {
          finalDanceNum = Number(foundInCustom.id);
        } else {
          let nextAvailable = 1;
          while (customList.some(x => Number(x.id) === nextAvailable)) {
            nextAvailable++;
          }
          finalDanceNum = nextAvailable;
        }
      }
    }

    const nameArText = `رقصة ${shortcutWord} (#${finalDanceNum}) 💃`;
    const savedEmoteRecord = {
      id: finalDanceNum,
      emoteStringId: cleanEmoteId,
      url: rawLinkOrId.includes('http') ? rawLinkOrId : `https://high.rs/item?id=${cleanEmoteId}&type=emote`,
      nameAr: nameArText,
      nameEn: shortcutWord,
      triggerWord: shortcutWord,
      category: 'dance',
      createdAt: Date.now(),
      createdBy: sender
    };

    // Update in-memory HIGHRISE_EMOTES_MAP
    HIGHRISE_EMOTES_MAP[finalDanceNum] = {
      id: cleanEmoteId,
      nameAr: nameArText
    };

    // Update custom_emotes.json file
    const CUSTOM_EMOTES_FILE = path.join(process.cwd(), 'data', 'custom_emotes.json');
    const existingIdx = customList.findIndex(x => Number(x.id) === finalDanceNum || (x.triggerWord && x.triggerWord.toLowerCase() === shortcutWord.toLowerCase()));
    if (existingIdx !== -1) {
      customList[existingIdx] = { ...customList[existingIdx], ...savedEmoteRecord };
    } else {
      customList.push(savedEmoteRecord);
    }
    customList.sort((a, b) => Number(a.id) - Number(b.id));

    try {
      fs.writeFileSync(CUSTOM_EMOTES_FILE, JSON.stringify(customList, null, 2), 'utf-8');
    } catch (e) {}

    // Update local bot config
    botConfig.customEmotes = customList;
    try {
      fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
    } catch (e) {}

    // Send IPC to main server
    try {
      if (process.send) {
        process.send({ type: 'SAVE_CUSTOM_EMOTE', emote: savedEmoteRecord });
      }
    } catch (e) {}

    // Calculate next available number
    let nextAvailableAfter = 1;
    while (customList.some(x => Number(x.id) === nextAvailableAfter) || nextAvailableAfter === finalDanceNum) {
      nextAvailableAfter++;
    }

    sendLog('info', `💃 تم تعيين اختصار رقصة "${shortcutWord}" لرقم #${finalDanceNum} (${cleanEmoteId}) لجميع البوتات بطلب من @${sender}`);
    sendChatMessage(`✅ تم تعيين اختصار رقصة "${shortcutWord}" لرقم #${finalDanceNum} (${cleanEmoteId}) وحفظها وتطبيقها بنجاح! 💃 اكتب "${shortcutWord}" أو "${finalDanceNum}" لتشغيلها.\n💡 الرقم الموالي المتاح للتعيين هو: #${nextAvailableAfter}`, '#2ECC71');
    return;
  }

  // Helpful guide if user types incomplete assign commands
  if (cleanMsg === 'تعيين رقصة' || cleanMsg === 'تعيين اختصار' || cleanMsg === 'تعيين اختصار رقصة' || cleanMsg === 'اختصار رقصة') {
    sendChatMessage(`💡 طريقة تعيين الاختصارات:\n• اختصار رقصة: "تعيين اختصار رقصة ريست [رابط]"\n• اختصار لاعب: "اختصار @username اللقب"`, '#3498DB');
    return;
  }

  // Increment processed commands counter
  totalCommandsExecuted++;

  // 💥 Slap Command (كف @user / صفع @user / slap @user)
  const slapMatch = message.trim().match(/^(?:!|\/)?(?:كف|صفع|صفعة|slap)\s+(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:كف|صفع|صفعه|slap)\s+(.+)$/i);
  if (slapMatch) {
    const rawTarget = slapMatch[1].trim();
    handleSlapCommand(sender, rawTarget, senderUserId);
    return;
  }

  // 💋 Kiss Command ("بوس @username" / "بوس اختصار" / "قبل @username")
  const kissMatch = message.trim().match(/^(?:!|\/)?(?:بوس|قبل|تبويس)\s+(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:بوس|قبل|تبويس)\s+(.+)$/i);
  if (kissMatch) {
    const rawTarget = kissMatch[1].trim();
    handleKissCommand(sender, rawTarget, senderUserId);
    return;
  }
  if (cleanMsg === 'بوس' || cleanMsg === '!بوس' || cleanMsg === '/بوس') {
    sendChatMessage(`💡 للاستخدام اكتب: "بوس @username" أو "بوس [اسم/اختصار]" لتقبيل اللاعب بمؤثرات ورقصة متبادلة! 💋`, '#E91E63');
    return;
  }

  // 💥 Kick Emote Interaction Command ("ركل @username" / "ركل اختصار" / "اركل @username" / "شوت @username")
  const kickEmoteMatch = message.trim().match(/^(?:!|\/)?(?:ركل|اركل|شوت|شوته|شوتة|kickemote|kicking)\s+(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:ركل|اركل|شوت|شوته|شوتة|kickemote|kicking)\s+(.+)$/i);
  if (kickEmoteMatch) {
    const rawTarget = kickEmoteMatch[1].trim();
    handleKickInteractionCommand(sender, rawTarget, senderUserId);
    return;
  }
  if (cleanMsg === 'ركل' || cleanMsg === '!ركل' || cleanMsg === '/ركل' || cleanMsg === 'اركل') {
    sendChatMessage(`💡 للاستخدام اكتب: "ركل @username" أو "ركل [اسم/اختصار]" لتسديد ركلة حماسية تطرحه أرضاً! 💥🦵`, '#E74C3C');
    return;
  }

  // 👑🛡️ Spiritual Protection Commands (أوامر حماية المالك الروحي)
  const protectMatch = message.trim().match(/^(?:!|\/)?(?:حماية|حمايه|احمي|protect)\s+(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:حماية|حمايه|احمي|protect)\s+(.+)$/i);
  if (protectMatch) {
    const rawTarget = protectMatch[1].trim();
    handleSpiritualProtectCommand(sender, rawTarget, senderUserId, true);
    return;
  }

  const unprotectMatch = message.trim().match(/^(?:!|\/)?(?:فك[\s_]*حماية|فك[\s_]*حمايه|الغاء[\s_]*حماية|الغاء[\s_]*حمايه|إلغاء[\s_]*حماية|إلغاء[\s_]*حمايه|ازالة[\s_]*حماية|ازالة[\s_]*حمايه|unprotect)\s+(.+)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:فك[\s_]*حماية|فك[\s_]*حمايه|الغاء[\s_]*حماية|الغاء[\s_]*حمايه|إلغاء[\s_]*حماية|إلغاء[\s_]*حمايه|ازالة[\s_]*حماية|ازالة[\s_]*حمايه|unprotect)\s+(.+)$/i);
  if (unprotectMatch) {
    const rawTarget = unprotectMatch[1].trim();
    handleSpiritualProtectCommand(sender, rawTarget, senderUserId, false);
    return;
  }

  const isProtectedListQuery = /^(?:!|\/)?(?:المحميين|قائمة[\s_]*الحماية|قائمة[\s_]*المحميين|محميين|protected[\s_]*list|protected)$/i.test(normalizedCmd);
  if (isProtectedListQuery) {
    handleShowProtectedListCommand(sender);
    return;
  }

  // 📜 Bot Commands Guide (دليل الاوامر / دليل اوامر / الاوامر / اوامر / commands / help)
  const isCommandsGuideQuery = /^(?:!|\/)?(?:دليل[\s_]*(?:الاوامر|اوامر|الأوامر|أوامر|البوت|الردود)|اوامر|الاوامر|أوامر|الأوامر|ردود|commands|cmd|cmds|help)$/i.test(normalizedCmd) ||
    cleanMsg === 'اوامر' || cleanMsg === 'أوامر' || cleanMsg === 'الاوامر' || cleanMsg === 'الأوامر' || cleanMsg === 'دليل الاوامر' || cleanMsg === 'دليل أوامر' || cleanMsg === 'دليل الأوامر' || cleanMsg === 'دليل اوامر' ||
    cleanMsg === 'commands' || cleanMsg === '!commands' || cleanMsg === '/commands' || cleanMsg === 'help';

  if (isCommandsGuideQuery) {
    sendChatMessage('الرقص: 1-100 و 0 للايقاف | الازياء: ازياء | الانتقال: تحت / فوق / vip', '#FFFFFF');
    sendChatMessage('الادارة: سجن / تحرير / طرد | التحكم: سكت البوت / خدم البوت | الذكاء: AI', '#FFFFFF');
    return;
  }

  // ⚡ Dynamic Custom Commands Dispatcher (التحقق من الأوامر والردود المخصصة من الدليل)
  const activeCustomCmds = getGlobalCustomCommands();
  if (Array.isArray(activeCustomCmds) && activeCustomCmds.length > 0) {
    for (const cmd of activeCustomCmds) {
      if (cmd.enabled === false) continue;
      
      const triggers = [
        cmd.command,
        ...(Array.isArray(cmd.triggers) ? cmd.triggers : []),
        ...(Array.isArray(cmd.aliases) ? cmd.aliases : [])
      ].filter(Boolean).map(t => normalizeArabicCommand(t.toLowerCase().trim()));

      if (triggers.length === 0) continue;

      const firstWord = normalizedCmd.split(/\s+/)[0];
      const matchesExact = triggers.includes(normalizedCmd);
      const matchesPrefix = triggers.includes(firstWord);

      // Do not allow generic prefix match to hijack built-in appearance or outfit commands (e.g. "طقم 2", "بشرة 5", "شعر 6", "فم 3", "حاجب 4", "عيون 5")
      const isBuiltinAppearanceOrOutfit = /^(?:!|\/)?(?:(?:طقم|الطقم|أطقم|اطقم|الأطقم|الاطقم|لبس[\s_]+طقم|لبس[\s_]+سكن|سكن|السكن|outfit)|(?:لون[\s_]*(?:بشرة|البشرة|بشره|البشره)|بشرة|بشره|skin)|(?:لون[\s_]*(?:شعر|الشعر)|شعر|الشعر|hair)|(?:(?:لون[\s_]*)?(?:حاجب|حواجب|الحاجب|الحواجب|لحية|اللحية|لحيه|اللحيه|شنب|الشنب|شارب|الشارب)|eyebrow|beard)|(?:(?:لون[\s_]*)?(?:عيون|العيون|عين|العين)|eyes|eye)|(?:(?:لون[\s_]*)?(?:فم|الفم|شفايف|الشفاه|شفاه)|mouth|lips))/i.test(normalizedCmd);
      if (isBuiltinAppearanceOrOutfit && cmd.actionType === 'outfit') {
        continue;
      }

      if (matchesExact || (matchesPrefix && (cmd.actionType === 'slap' || cmd.actionType === 'dance' || (cmd.actionType === 'outfit' && cmd.actionPayload) || cmd.actionType === 'kiss'))) {
        const requiredLevel = Number(cmd.requiredRoleLevel || cmd.minRoleLevel || 1);
        if (roleLevel < requiredLevel) {
          sendChatMessage('للمالك فقط', '#E74C3C');
          return;
        }

        if (cmd.actionType === 'reply' || (!cmd.actionType && cmd.responseTemplate)) {
          let reply = cmd.responseTemplate || '';
          reply = reply.replace(/{sender}/g, sender).replace(/{role}/g, getRoleTitle(roleLevel));
          sendChatMessage(reply, '#2ECC71');
          return;
        } else if (cmd.actionType === 'slap') {
          const targetPart = rawTrimmed.split(/\s+/).slice(1).join(' ').trim().replace('@', '');
          handleSlapCommand(sender, targetPart, senderUserId);
          return;
        } else if (cmd.actionType === 'kiss') {
          const targetPart = rawTrimmed.split(/\s+/).slice(1).join(' ').trim().replace('@', '');
          handleKissCommand(sender, targetPart, senderUserId);
          return;
        } else if (cmd.actionType === 'dance') {
          const emoteTarget = cmd.actionPayload || '4';
          performDanceEmote(emoteTarget, sender, senderUserId, false);
          return;
        } else if (cmd.actionType === 'outfit') {
          const restArg = rawTrimmed.split(/\s+/).slice(1).join(' ').trim();
          const outfitQuery = restArg || cmd.actionPayload || '1';
          equipOutfitByQuery(outfitQuery, sender);
          return;
        } else if (cmd.actionType === 'silence_bot') {
          if (isOwnerOrSpiritual) {
            isBotSilenced = true;
            botConfig.isSilenced = true;
            saveBotConfigPersistently();
            stopBotPermanentDance();
            if (periodicGoldActive) stopPeriodicGold(sender, senderUserId, false);
            sendChatMessage('تم تسكيت البوت', '#E74C3C');
          } else {
            sendChatMessage('للمالك فقط', '#E74C3C');
          }
          return;
        } else if (cmd.actionType === 'unsilence_bot') {
          if (isOwnerOrSpiritual) {
            isBotSilenced = false;
            botConfig.isSilenced = false;
            saveBotConfigPersistently();
            sendChatMessage('تم تشغيل البوت', '#2ECC71');
          } else {
            sendChatMessage('للمالك فقط', '#E74C3C');
          }
          return;
        } else if (cmd.responseTemplate) {
          let reply = cmd.responseTemplate;
          reply = reply.replace(/{sender}/g, sender).replace(/{role}/g, getRoleTitle(roleLevel));
          sendChatMessage(reply, '#2ECC71');
          return;
        }
      }
    }
  }

  // 2. Check for Custom Emote Trigger Words (Direct Keyword Match in Chat e.g. "نجم", "سكوبا", "موديل", "ريست", "جوست")
  const allCustomEmotes = getGlobalCustomEmotes() || [];
  const mergedCustomList = [...allCustomEmotes];
  if (botConfig?.customEmotes && Array.isArray(botConfig.customEmotes)) {
    for (const em of botConfig.customEmotes) {
      if (em && !mergedCustomList.some(x => Number(x.id) === Number(em.id))) {
        mergedCustomList.push(em);
      }
    }
  }

  const stopKeywords = ['0', 'stop', 'توقف', 'وقف', 'ايقاف', 'إيقاف'];
  if (cleanMsg === '0' || cleanMsg === '٠' || cleanMsg === '!0' || cleanMsg === '/0' || cleanMsg === '#0') {
    performDanceEmote('0', sender, senderUserId, false);
    return;
  }
  const matchedCustomWord = !stopKeywords.includes(cleanMsg) ? mergedCustomList.find(c => 
    c.triggerWord && c.triggerWord.toLowerCase().trim() === cleanMsg
  ) : null;
  if (matchedCustomWord) {
    // Automatically loops continuously until another dance or "0" is said
    performDanceEmote(matchedCustomWord.triggerWord, sender, senderUserId, true);
    return;
  }

  // 3. Check for Loop Dance Command (e.g. "Loop 5", "loop 5", "/loop 5", "!loop 5", "loop5", "تكرار 5", "كرر 5", "لوب 5")
  const loopCmdMatch = normalizedMsg.match(/^(?:!|\/)?(?:loop|لوب|تكرار|كرر|تكرير)\s*[:#-]?\s*(?:رقصة|رقصه|حركية|حركيه|حركة|حركه|dance|emote)?\s*([0-9a-zA-Z\u0600-\u06FF\s_-]+)$/i);
  if (loopCmdMatch) {
    const rawTarget = loopCmdMatch[1].trim();
    if (rawTarget === '0' || rawTarget === 'توقف' || rawTarget === 'stop' || rawTarget === 'وقف') {
      performDanceEmote('0', sender, senderUserId, false);
      return;
    }
    performDanceEmote(rawTarget, sender, senderUserId, true);
    return;
  }

  const singleLoopMatch = normalizedMsg.match(/^(?:!|\/)?(?:loop|لوب|تكرار|كرر)$/i);
  if (singleLoopMatch) {
    performDanceEmote('4', sender, senderUserId, true);
    return;
  }

  // 4. Check for Targeted Emote Shortcut Commands (e.g. "عناق", "ضم", "ضمني", "hug", "قبلة", "بوسة", "kiss")
  if (cleanMsg === 'عناق' || cleanMsg === 'ضم' || cleanMsg === 'ضمني' || cleanMsg === 'hug' || cleanMsg === '!hug') {
    performDanceEmote('emote-hug', sender, senderUserId, false, 'emote-hug');
    return;
  }
  if (cleanMsg === 'قبلة' || cleanMsg === 'بوسة' || cleanMsg === 'kiss' || cleanMsg === '!kiss') {
    performDanceEmote('emote-kiss', sender, senderUserId, false, 'emote-kiss');
    return;
  }

  // 5. Check if user requests dance LIST explicitly: e.g. "رقصات", "الرقصات", "قائمة الرقصات", "دليل رقصات", "دليل الرقصات", "dances", "!dances"
  if (
    cleanMsg === 'رقصات' || cleanMsg === 'الرقصات' || cleanMsg === 'قائمة الرقصات' ||
    cleanMsg === 'دليل رقصات' || cleanMsg === 'دليل الرقصات' || cleanMsg === 'دليل رقصة' ||
    cleanMsg === 'dances' || cleanMsg === '!dances' || cleanMsg === '/dances' ||
    cleanMsg === '!رقصات' || cleanMsg === '/رقصات'
  ) {
    const dancesArray = Object.entries(HIGHRISE_EMOTES_MAP)
      .filter(([k]) => k !== '0')
      .map(([k, v]) => `${k}. ${v.nameAr}`);

    sendChatMessage(`💃 قائمة رقصات وحركيات اللعبة المتاحة (${dancesArray.length} رقصة) - اكتب رقم الرقصة لمرة واحدة (مثال: "5")، أو اكتب (Loop 5 /loop 5) للتكرار بدون توقف، واكتب "0" للإيقاف:`, '#9B59B6');

    const CHUNK_SIZE = 5;
    for (let i = 0; i < dancesArray.length; i += CHUNK_SIZE) {
      const chunk = dancesArray.slice(i, i + CHUNK_SIZE);
      const formattedChunk = chunk.join(' | ');
      const delay = 350 + Math.floor(i / CHUNK_SIZE) * 400;
      setTimeout(() => sendChatMessage(formattedChunk, '#1ABC9C'), delay);
    }
    return;
  }

  // 6. Check for "Dance With Me" or "Dance All" special triggers
  if (cleanMsg === 'رقصني' || cleanMsg === 'ارقص معي' || cleanMsg === 'dance with me' || cleanMsg === 'dance me') {
    const freeKeys = Object.keys(HIGHRISE_EMOTES_MAP).filter(k => k !== '0' && !isPaidHighriseEmote(HIGHRISE_EMOTES_MAP[k]?.id));
    const randEmote = freeKeys[Math.floor(Math.random() * freeKeys.length)] || '4';
    performDanceEmote(String(randEmote), sender, senderUserId, false);
    sendChatMessage(`🕺 تم تفعيل الرقصة رقم #${randEmote} لك يا @${sender} 🔥`, '#9B59B6');
    return;
  }

  if (cleanMsg === 'رقص الجميع' || cleanMsg === 'ارقصوا' || cleanMsg === 'الكل يرقص' || cleanMsg === 'dance all' || cleanMsg === 'party') {
    const freeKeys = Object.keys(HIGHRISE_EMOTES_MAP).filter(k => k !== '0' && !isPaidHighriseEmote(HIGHRISE_EMOTES_MAP[k]?.id));
    const randEmote = freeKeys[Math.floor(Math.random() * freeKeys.length)] || '4';
    for (const [pUser, pData] of roomPlayers.entries()) {
      if (pData && pData.id && !String(pData.id).startsWith('usr_')) {
        performDanceEmote(String(randEmote), pData.username || pUser, pData.id, false);
      }
    }
    sendChatMessage(`🎉 حفلة رقص في الغرفة! جميع اللاعبين يرقصون بالحركية رقم #${randEmote} 🔥💃🕺`, '#FFD700');
    return;
  }

  if (cleanMsg === 'رقص عشوائي' || cleanMsg === 'ارقص عشوائي' || cleanMsg === 'عشوائي' || cleanMsg === 'random dance') {
    const freeKeys = Object.keys(HIGHRISE_EMOTES_MAP).filter(k => k !== '0' && !isPaidHighriseEmote(HIGHRISE_EMOTES_MAP[k]?.id));
    const randEmote = freeKeys[Math.floor(Math.random() * freeKeys.length)] || '4';
    performDanceEmote(String(randEmote), sender, senderUserId, false);
    return;
  }

  // ============================================================================
  // 💃🕺 TARGET PLAYER DANCE: "ترقيص @username 4" / "رقص @username 4" / "رقص ادمن روحي 4" / "رقص 4 @username"
  // ============================================================================
  const targetDanceMatch = normalizedMsg.match(/^(?:!|\/)?(ترقيص|رقص|ارقص)\s+(.+)$/i);
  if (targetDanceMatch) {
    const verb = targetDanceMatch[1].toLowerCase();
    const argsStr = targetDanceMatch[2].trim();

    let resolvedTargetUsername = null;
    let resolvedDanceQuery = null;

    // Pattern 1: @username [dance]
    const atFirstMatch = argsStr.match(/^@([a-zA-Z0-9._]+)(?:\s+(.+))?$/i);
    if (atFirstMatch) {
      resolvedTargetUsername = atFirstMatch[1].trim();
      resolvedDanceQuery = (atFirstMatch[2] || '').trim() || '4';
    }

    // Pattern 2: [dance] @username
    if (!resolvedTargetUsername) {
      const atSecondMatch = argsStr.match(/^(.+?)\s+@([a-zA-Z0-9._]+)$/i);
      if (atSecondMatch) {
        resolvedTargetUsername = atSecondMatch[2].trim();
        resolvedDanceQuery = atSecondMatch[1].trim();
      }
    }

    // Pattern 3: If verb is "ترقيص" (always targeted at another player)
    if (!resolvedTargetUsername && verb === 'ترقيص') {
      const parts = argsStr.split(/\s+/);
      if (parts.length >= 2) {
        const lastPart = parts[parts.length - 1];
        const possibleUserStr = parts.slice(0, -1).join(' ');
        const testResolved = resolveUserFromInput(possibleUserStr);
        if (testResolved && (testResolved.toLowerCase() !== possibleUserStr.toLowerCase() || roomPlayers.has(testResolved.toLowerCase()))) {
          resolvedTargetUsername = testResolved;
          resolvedDanceQuery = lastPart;
        } else {
          const firstPart = parts[0];
          const testFirst = resolveUserFromInput(firstPart);
          resolvedTargetUsername = testFirst;
          resolvedDanceQuery = parts.slice(1).join(' ');
        }
      } else {
        resolvedTargetUsername = resolveUserFromInput(argsStr);
        resolvedDanceQuery = '4';
      }
    }

    // Pattern 4: "رقص [alias] [dance]" (only if argsStr matches a known player alias or in-room player)
    if (!resolvedTargetUsername && (verb === 'رقص' || verb === 'ارقص')) {
      const parts = argsStr.split(/\s+/);
      if (parts.length >= 2) {
        for (let i = parts.length - 1; i >= 1; i--) {
          const leadStr = parts.slice(0, i).join(' ');
          const trailStr = parts.slice(i).join(' ');
          const resolvedLead = resolveUserFromInput(leadStr);
          const isKnownAlias = resolvedLead.toLowerCase() !== leadStr.toLowerCase();
          const isInRoom = roomPlayers.has(resolvedLead.toLowerCase());

          if (isKnownAlias || isInRoom) {
            resolvedTargetUsername = resolvedLead;
            resolvedDanceQuery = trailStr;
            break;
          }
        }
      }
    }

    if (resolvedTargetUsername) {
      const cleanTarget = resolvedTargetUsername.replace('@', '').trim().toLowerCase();
      const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username && p.username.toLowerCase() === cleanTarget);

      if (!targetPlayer || !targetPlayer.id || String(targetPlayer.id).startsWith('usr_')) {
        sendChatMessage(`⚠️ اللاعب @${resolvedTargetUsername} غير متواجد حالياً في الغرفة.`, '#E74C3C');
        return;
      }

      performDanceEmote(resolvedDanceQuery || '4', targetPlayer.username, targetPlayer.id, false);
      sendChatMessage(`💃 جاري ترقيص @${targetPlayer.username} بالحركية (${resolvedDanceQuery || '4'})! 🔥`, '#9B59B6');
      return;
    }
  }

  // 7. Check for general Dance triggers (e.g. "رقص", "ارقص", "ارقصي", "دانس", "dance")
  const danceCmdMatch = normalizedMsg.match(/^(?:!|\/)?(?:رقص|رقصة|ارقص|دانس|dance|ارقصي|تارقص)\s*(.*)$/i);
  if (danceCmdMatch) {
    const targetQuery = danceCmdMatch[1].trim();
    if (targetQuery) {
      if (targetQuery === '0' || targetQuery === '٠') {
        performDanceEmote('0', sender, senderUserId, false);
      } else {
        performDanceEmote(targetQuery, sender, senderUserId, true);
      }
    } else {
      // Standalone "ارقص" / "رقص" / "dance" -> Start dance #4 with automatic loop
      performDanceEmote('4', sender, senderUserId, true);
    }
    return;
  }

  // 7. Check for save outfit command from chat (e.g. "احفظ طقم 30 سكن كول", "حفظ طقم كول", "احفظ سكن", "حفظ طقم 4")
  const saveOutfitMatch = rawTrimmed.match(/^(?:!|\/)?(?:احفظ|إحفظ|حفظ|تسجيل|سجل|تخزين|خزن|save)\s*(?:طقم|الطقم|سكن|السكن|اللبس|لبس)\s*(.*)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:احفظ|حفظ|تسجيل|سجل|تخزين|خزن|save)\s*(?:طقم|الطقم|سكن|السكن|اللبس|لبس)\s*(.*)$/i);
  if (saveOutfitMatch) {
    const rawOutfitArgs = saveOutfitMatch[1].trim();
    saveCustomOutfitFromChat(rawOutfitArgs, sender);
    return;
  }

  // 8. Check if user requests the outfit list (دليل طقم / دليل اطقم / ازياء / أزياء / اطقم / دليل الملابس / سكنات)
  const isOutfitGuideQuery = /^(?:!|\/)?(?:دليل[\s_]*(?:طقم|اطقم|الاطقم|الازياء|الملابس|سكنات|السكنات|لبس|اللبس|طقوم|الطقوم|بدل|البدل)|اطقم|الاطقم|ازياء|الازياء|سكنات|السكنات|ملابس|الملابس|طقوم|الطقوم|outfits|outfit|skins|skin)$/i.test(normalizedCmd) ||
    cleanMsg === 'ازياء' || cleanMsg === 'أزياء' || cleanMsg === 'الازياء' || cleanMsg === 'الأزياء' || 
    cleanMsg === '!ازياء' || cleanMsg === '!أزياء' || cleanMsg === '/ازياء' || cleanMsg === '/أزياء' ||
    cleanMsg === 'outfits' || cleanMsg === '!outfits' || cleanMsg === '/outfits' ||
    cleanMsg === 'اطقم' || cleanMsg === 'أطقم' || cleanMsg === 'الاطقم' || cleanMsg === 'الأطقم' ||
    cleanMsg === 'ملابس' || cleanMsg === 'الملابس' || cleanMsg === 'دليل الملابس' || cleanMsg === 'دليل الاطقم' || cleanMsg === 'دليل الأزياء' || cleanMsg === 'دليل طقم' || cleanMsg === 'دليل الطقم';

  if (isOutfitGuideQuery) {
    const allOutfits = getCombinedOutfits();
    sendChatMessage(`👗 دليل أطقم وسكنات البوت (${allOutfits.length} طقم). لتغيير اللبس اكتب "لبس طقم [رقم]" (مثال: "لبس طقم 4")، ولحفظ اللبس الحالي اكتب "احفظ طقم [اسم/رقم]":`, '#9B59B6');

    const CHUNK_SIZE = 4;
    for (let i = 0; i < allOutfits.length; i += CHUNK_SIZE) {
      const chunk = allOutfits.slice(i, i + CHUNK_SIZE);
      const formattedChunk = chunk.map((p) => `#${p.num || (i + 1)} ${stripEmojisAndSymbols(p.name) || p.name}`).join(' | ');
      const delay = 250 + Math.floor(i / CHUNK_SIZE) * 350;
      setTimeout(() => sendChatMessage(formattedChunk, '#3498DB'), delay);
    }
    return;
  }

  // ==========================================
  // 🎨 BOT APPEARANCE COMMANDS (بشرة / شعر / حاجب ولحية وشنب / عيون)
  // ==========================================

  // --- 1. SKIN COLOR COMMANDS (بشرة البوت) ---
  // A. Change skin color (e.g. "بشرة 5", "بشره 5", "بشرة رقم 5", "لون بشرة 5", "لون البشرة 5", "skin 5")
  const skinChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:لون[\s_]*(?:بشرة|البشرة|بشره|البشره)|بشرة|بشره|skin)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:لون[\s_]*(?:بشرة|البشرة|بشره|البشره)|بشرة|بشره|skin)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i);
  if (skinChangeMatch) {
    const targetColorNum = skinChangeMatch[1].trim();
    changeBotAppearanceColor('skin', targetColorNum, sender, senderUserId);
    return;
  }

  // B. Query skin colors list (e.g. "بشرة البوت", "بشرة بوت", "لون بشرة", "لون البشرة", "بشرة", "بشره", "الوان بشرة", "الوان البشرة", "skin")
  const isSkinListCmd = /^(?:!|\/)?(?:بشرة[\s_]*(?:البوت|بوت)?|بشره[\s_]*(?:البوت|بوت)?|لون[\s_]*(?:بشرة|البشرة|بشره|البشره)[\s_]*(?:البوت|بوت)?|الوان[\s_]*(?:بشرة|البشرة|بشره|البشره)|دليل[\s_]*(?:البشرة|البشره)|skin)$/i.test(normalizedCmd) ||
    cleanMsg === 'بشرة' || cleanMsg === 'بشره' || cleanMsg === 'بشرة البوت' || cleanMsg === 'بشره البوت' ||
    cleanMsg === 'لون بشرة' || cleanMsg === 'لون بشره' || cleanMsg === 'لون البشرة' || cleanMsg === 'لون البشره' ||
    cleanMsg === 'الوان بشرة' || cleanMsg === 'الوان بشره' || cleanMsg === 'الوان البشرة' || cleanMsg === 'الوان البشره' ||
    cleanMsg === 'skin' || cleanMsg === '!skin';
  if (isSkinListCmd) {
    sendSkinColorList(sender);
    return;
  }

  // --- 2. HAIR COLOR COMMANDS (لون شعر) ---
  // A. Change hair color (e.g. "شعر 6", "شعر رقم 6", "لون شعر 6", "لون الشعر 6", "hair 6")
  const hairChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:لون[\s_]*(?:شعر|الشعر)|شعر|الشعر|hair)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:لون[\s_]*(?:شعر|الشعر)|شعر|الشعر|hair)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i);
  if (hairChangeMatch) {
    const targetColorNum = hairChangeMatch[1].trim();
    changeBotAppearanceColor('hair', targetColorNum, sender, senderUserId);
    return;
  }

  // B. Query hair colors list (e.g. "لون شعر", "لون الشعر", "شعر البوت", "شعر بوت", "شعر", "الوان شعر", "الوان الشعر", "دليل الشعر", "hair")
  const isHairListCmd = /^(?:!|\/)?(?:شعر[\s_]*(?:البوت|بوت)?|الشعر[\s_]*(?:البوت|بوت)?|لون[\s_]*(?:شعر|الشعر)[\s_]*(?:البوت|بوت)?|الوان[\s_]*(?:شعر|الشعر)|دليل[\s_]*الشعر|hair)$/i.test(normalizedCmd) ||
    cleanMsg === 'شعر' || cleanMsg === 'الشعر' || cleanMsg === 'شعر البوت' || cleanMsg === 'شعر بوت' ||
    cleanMsg === 'لون شعر' || cleanMsg === 'لون الشعر' || cleanMsg === 'الوان شعر' || cleanMsg === 'الوان الشعر' ||
    cleanMsg === 'hair' || cleanMsg === '!hair';
  if (isHairListCmd) {
    sendHairColorList(sender);
    return;
  }

  // --- 3. EYEBROW / BEARD / MUSTACHE COLOR COMMANDS (لون حاجب ولحية وشنب) ---
  // A. Change eyebrow/beard/mustache color (e.g. "لون حاجب 4", "حاجب 4", "حواجب 4", "لحية 4", "لحيه 4", "شنب 4", "شارب 4", "eyebrow 4", "beard 4")
  const eyebrowChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:لون[\s_]*)?(?:حاجب|حواجب|الحاجب|الحواجب|لحية|اللحية|لحيه|اللحيه|شنب|الشنب|شارب|الشارب|eyebrow|beard)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:لون[\s_]*)?(?:حاجب|حواجب|الحاجب|الحواجب|لحية|اللحية|لحيه|اللحيه|شنب|الشنب|شارب|الشارب|eyebrow|beard)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i);
  if (eyebrowChangeMatch) {
    const targetColorNum = eyebrowChangeMatch[1].trim();
    changeBotAppearanceColor('eyebrow', targetColorNum, sender, senderUserId);
    return;
  }

  // B. Query eyebrow/beard/mustache list (e.g. "لون حاجب", "حاجب", "حواجب", "حواجب البوت", "لحية", "لحيه", "شنب", "شارب", "الوان الحواجب", "eyebrow", "beard")
  const isEyebrowListCmd = /^(?:!|\/)?(?:(?:لون[\s_]*)?(?:حاجب|حواجب|الحاجب|الحواجب|لحية|اللحية|لحيه|اللحيه|شنب|الشنب|شارب|الشارب)[\s_]*(?:البوت|بوت)?|الوان[\s_]*(?:حواجب|الحواجب|حاجب)|دليل[\s_]*(?:حواجب|حاجب|لحية)|eyebrow|beard)$/i.test(normalizedCmd) ||
    cleanMsg === 'حاجب' || cleanMsg === 'الحاجب' || cleanMsg === 'حواجب' || cleanMsg === 'الحواجب' ||
    cleanMsg === 'لحية' || cleanMsg === 'لحيه' || cleanMsg === 'اللحية' || cleanMsg === 'اللحيه' ||
    cleanMsg === 'شنب' || cleanMsg === 'الشنب' || cleanMsg === 'شارب' || cleanMsg === 'الشارب' ||
    cleanMsg === 'لون حاجب' || cleanMsg === 'لون الحاجب' || cleanMsg === 'لون حواجب' || cleanMsg === 'لون الحواجب' ||
    cleanMsg === 'لون لحية' || cleanMsg === 'لون لحيه' || cleanMsg === 'لون شنب' ||
    cleanMsg === 'حاجب البوت' || cleanMsg === 'حواجب البوت' || cleanMsg === 'لحية البوت' || cleanMsg === 'شنب البوت' ||
    cleanMsg === 'الوان الحواجب' || cleanMsg === 'الوان حاجب' || cleanMsg === 'eyebrow' || cleanMsg === 'beard';
  if (isEyebrowListCmd) {
    sendEyebrowColorList(sender);
    return;
  }

  // --- 4. EYE COLOR COMMANDS (لون عيون بوت) ---
  // A. Change eyes color (e.g. "عيون 5", "عين 5", "لون عيون 5", "لون عيون بوت 5", "لون العيون 5", "eyes 5", "eye 5")
  const eyeChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:(?:لون[\s_]*)?(?:عيون|العيون|عين|العين)[\s_]*(?:بوت|البوت)?|eyes|eye)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:(?:لون[\s_]*)?(?:عيون|العيون|عين|العين)[\s_]*(?:بوت|البوت)?|eyes|eye)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i);
  if (eyeChangeMatch) {
    const targetColorNum = eyeChangeMatch[1].trim();
    changeBotAppearanceColor('eye', targetColorNum, sender, senderUserId);
    return;
  }

  // B. Query eye colors list (e.g. "لون عيون بوت", "لون عيون البوت", "لون عيون", "لون العيون", "عيون البوت", "عيون بوت", "عيون", "عين", "الوان العيون", "eyes", "eye")
  const isEyeListCmd = /^(?:!|\/)?(?:(?:لون[\s_]*)?(?:عيون|العيون|عين|العين)[\s_]*(?:البوت|بوت)?|الوان[\s_]*(?:عيون|العيون)|دليل[\s_]*(?:عيون|العيون)|eyes|eye)$/i.test(normalizedCmd) ||
    cleanMsg === 'عين' || cleanMsg === 'العين' || cleanMsg === 'عيون' || cleanMsg === 'العيون' ||
    cleanMsg === 'لون عيون' || cleanMsg === 'لون العيون' || cleanMsg === 'لون عيون بوت' || cleanMsg === 'لون عيون البوت' ||
    cleanMsg === 'عيون البوت' || cleanMsg === 'عيون بوت' || cleanMsg === 'عين البوت' ||
    cleanMsg === 'الوان عيون' || cleanMsg === 'الوان العيون' || cleanMsg === 'eyes' || cleanMsg === 'eye';
  if (isEyeListCmd) {
    sendEyeColorList(sender);
    return;
  }

  // --- 5. MOUTH / LIPS COLOR COMMANDS (لون فم / شفايف) ---
  // A. Change mouth color (e.g. "فم 5", "لون فم 5", "لون الفم 5", "فم رقم 5", "شفايف 5", "mouth 5", "lips 5")
  const mouthChangeMatch = normalizedMsg.match(/^(?:!|\/)?(?:(?:لون[\s_]*)?(?:فم|الفم|شفايف|الشفاه|شفاه|mouth|lips)[\s_]*(?:بوت|البوت)?)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:(?:لون[\s_]*)?(?:فم|الفم|شفايف|الشفاه|شفاه|mouth|lips)[\s_]*(?:بوت|البوت)?)[\s_]*(?:رقم[\s_]*)?([0-9]+)$/i);
  if (mouthChangeMatch) {
    const targetColorNum = mouthChangeMatch[1].trim();
    changeBotAppearanceColor('mouth', targetColorNum, sender, senderUserId);
    return;
  }

  // B. Query mouth colors list (e.g. "لون فم", "لون الفم", "فم البوت", "فم بوت", "فم", "الفم", "شفايف", "شفايف البوت", "الوان فم", "mouth", "lips")
  const isMouthListCmd = /^(?:!|\/)?(?:(?:لون[\s_]*)?(?:فم|الفم|شفايف|الشفاه|شفاه)[\s_]*(?:البوت|بوت)?|الوان[\s_]*(?:فم|الفم|شفايف)|دليل[\s_]*(?:فم|الفم|شفايف)|mouth|lips)$/i.test(normalizedCmd) ||
    cleanMsg === 'فم' || cleanMsg === 'الفم' || cleanMsg === 'شفايف' || cleanMsg === 'الشفاه' ||
    cleanMsg === 'لون فم' || cleanMsg === 'لون الفم' || cleanMsg === 'لون فم بوت' || cleanMsg === 'لون فم البوت' ||
    cleanMsg === 'فم البوت' || cleanMsg === 'فم بوت' || cleanMsg === 'شفايف البوت' ||
    cleanMsg === 'الوان فم' || cleanMsg === 'الوان الفم' || cleanMsg === 'mouth' || cleanMsg === 'lips';
  if (isMouthListCmd) {
    sendMouthColorList(sender);
    return;
  }

  // 9. Equip outfit command: "طقم 10", "طقم10", "طقم 2", "الطقم 10", "لبس طقم 10", "!طقم 10", "outfit 10", "سكن 3"
  const outfitCmdMatch = normalizedMsg.match(/^(?:!|\/)?(?:طقم|الطقم|أطقم|اطقم|الأطقم|الاطقم|لبس[\s_]+طقم|لبس[\s_]+سكن|سكن|السكن|outfit)[\s_]*(.*)$/i) ||
    rawTrimmed.match(/^(?:!|\/)?(?:طقم|الطقم|أطقم|اطقم|الأطقم|الاطقم|لبس[\s_]+طقم|لبس[\s_]+سكن|سكن|السكن|outfit)[\s_]*(.*)$/i) ||
    normalizedCmd.match(/^(?:!|\/)?(?:طقم|الطقم|أطقم|اطقم|الأطقم|الاطقم|لبس[\s_]+طقم|لبس[\s_]+سكن|سكن|السكن|outfit)[\s_]*(.*)$/i);
  if (outfitCmdMatch) {
    const targetQuery = (outfitCmdMatch[1] || '').trim();
    if (targetQuery) {
      equipOutfitByQuery(targetQuery, sender);
      return;
    } else {
      sendChatMessage(`⚠️ يرجى كتابة رقم أو اسم الطقم بعد الأمر (مثال: طقم 2 أو طقم 10). اكتب "ازياء" لرؤية قائمة الأطقم المتاحة.`, '#E74C3C');
      return;
    }
  }

  // Standalone number selection & Dance Emote commands:
  // ANY NUMBER (1, 2, 3... 130...) triggers that dance emote directly for the user (automatically loops continuously without typing loop)!
  // Number 0: Stop Dance Emote (strictly stops looping, not a dance)
  const danceNumMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:رقصة|رقصه|رقص|ارقص|ارقصي|رقصني|حركية|حركيه|حركة|حركه|رقم|dance|emote)?\s*([0-9]+)$/i);
  if (danceNumMatch) {
    const rawNumStr = danceNumMatch[1];
    const numVal = parseInt(rawNumStr, 10);

    if (numVal === 0) {
      performDanceEmote('0', sender, senderUserId, false);
      return;
    }

    // Trigger repeating loop dance emote automatically without needing 'loop'!
    performDanceEmote(rawNumStr, sender, senderUserId, true);
    return;
  }

  // 10. Check if user requests bot to wear like another user (e.g. "البس مثل @username", "البس مثل mohamed", "البس مثلي", "البس نفسي")
  const wearLikeMatch = normalizedMsg.match(/^(?:!|\/)?(?:البس|إلبس|ارتد|ارتدي|قلد|wear)\s+(?:مثل|كما|نفس|like|ك|مثلما)\s*[:@-]?\s*(.*)$/i) ||
                        normalizedMsg.match(/^(?:!|\/)?(?:البس|إلبس|ارتد|ارتدي|قلد)\s*(?:مثلي|نفسي)$/i);
  if (wearLikeMatch) {
    let targetUser = (wearLikeMatch[1] || '').trim();
    if (!targetUser || targetUser === 'ي' || targetUser === 'مثلي' || targetUser === 'نفسي' || targetUser === 'انا' || targetUser === 'أنا') {
      targetUser = sender;
    }
    handleWearLikeUserCommand(targetUser, sender, senderUserId);
    return;
  }

  // 11. Check if user requests bot to wear items from URL or ID (e.g. "البس https://high.rs/item?id=... + https://...")
  const wearMatch = message.trim().match(/^(?:!|\/)?(?:البس|إلبس|ارتد|ارتدي|wear|dress)(?:\s*:?\s*)(.*)$/i);
  if (wearMatch) {
    const rawTarget = wearMatch[1].trim();
    if (rawTarget) {
      equipMultipleItemsByChat(rawTarget, sender, senderUserId);
      return;
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، يرجى وضع رابط القطع مفصولة بعلامة (+) أو معرّفها بعد الأمر. مثال: البس https://high.rs/item?id=shirt-n_hmjacketred&type=clothing+https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing`, '#E74C3C');
      return;
    }
  }

  // 12. Check if user requests bot to unequip/remove item (e.g. "خلع", "خلع 1", "خلع الشعر", "خلع الكل", "حدف https://...")
  const removeMatch = message.trim().match(/^(?:!|\/)?(?:حذف|حدف|احذف|اخلع|خلع|ازالة|إزالة|remove|unequip)(?:\s*:?\s*)(.*)$/i);
  if (removeMatch) {
    const rawTarget = removeMatch[1].trim();
    unequipSingleItemByChat(rawTarget, sender);
    return;
  }

  // 13. Quick Pose & Action Shortcuts
  if (cleanMsg === 'جلوس' || cleanMsg === 'اقعد' || cleanMsg === 'sit') {
    performDanceEmote('idle-loop-sitfloor', sender, senderUserId, false, 'idle-loop-sitfloor');
    return;
  }
  if (cleanMsg === 'انبطاح' || cleanMsg === 'انبطح' || cleanMsg === 'lay') {
    performDanceEmote('idle_layingdown2', sender, senderUserId, false, 'idle_layingdown2');
    return;
  }
  if (cleanMsg === 'تشجيع' || cleanMsg === 'شجع' || cleanMsg === 'cheer') {
    performDanceEmote('dance-cheerleader', sender, senderUserId, false, 'dance-cheerleader');
    return;
  }
  if (cleanMsg === 'ضحك' || cleanMsg === 'هههه' || cleanMsg === 'ههههه' || cleanMsg === 'giggle' || cleanMsg === 'laugh') {
    performDanceEmote('emote-giggle', sender, senderUserId, false, 'emote-giggle');
    return;
  }

  // Come / Follow Player Command (تعال / الحقني / follow / come)
  if (cleanMsg === 'تعال' || cleanMsg === 'الحقني' || cleanMsg === 'follow' || cleanMsg === 'come' || cleanMsg === 'تعال هنا' || cleanMsg === 'تعالي') {
    const senderPos = getUserCurrentPosition(sender);
    botWalkToPosition(senderPos.x, senderPos.y, senderPos.z, senderPos.facing);
    sendChatMessage(`🏃 جاري التوجه إليك يا @${sender}...`, '#3498DB');
    return;
  }

  // Return to Bot Fixed Home (ارجع / مكانك / بيتك / home / back)
  if (cleanMsg === 'ارجع' || cleanMsg === 'مكانك' || cleanMsg === 'بيتك' || cleanMsg === 'home' || cleanMsg === 'back' || cleanMsg === 'ارجعي') {
    const homePos = botConfig.botHome || botConfig.saved_position || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
    botWalkToPosition(homePos.x, homePos.y, homePos.z, homePos.facing);
    sendChatMessage(`🏠 جاري العودة للموقع الأساسي...`, '#2ECC71');
    return;
  }

  // Check Wallet / Gold (محفظة / ذهب / فلوس / wallet / gold)
  if (cleanMsg === 'محفظة' || cleanMsg === 'ذهب' || cleanMsg === 'فلوس' || cleanMsg === 'رصيد' || cleanMsg === 'wallet' || cleanMsg === 'gold') {
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      safeSendWebSocket({ _type: 'GetWalletRequest', rid: 'wallet_' + Date.now() }, true);
    }
    sendChatMessage(`💰 جاري فحص رصيد محفظة البوت والذهب من الخادم... (لتوزيع 1 قولد للمتواجدين، اكتب: go gold)`, '#F1C40F');
    return;
  }

  // 9. Info & Utility Commands: stats, players, myrole, refresh, autodance, pull
  if (cleanMsg === 'احصائيات' || cleanMsg === 'حالة' || cleanMsg === 'stats' || cleanMsg === '!stats') {
    const uptimeSec = Math.floor((Date.now() - connectedAtTime) / 1000);
    sendChatMessage(`📊 [إحصائيات البوت والغرفة المباشرة] | 👥 اللاعبون: ${roomPlayers.size} | ⚡ Ping: ${pingLatencyMs}ms | ⏱️ Uptime: ${uptimeSec}s | 🔢 الأوامر: ${totalCommandsExecuted}`, '#1ABC9C');
    return;
  }

  if (cleanMsg === 'لاعبين' || cleanMsg === 'اللاعبين' || cleanMsg === 'قائمة_اللاعبين' || cleanMsg === 'players' || cleanMsg === '!players') {
    const playersList = Array.from(roomPlayers.values()).map(p => `@${p.username}`).join(' | ');
    sendChatMessage(`👥 المتواجدون حالياً في الغرفة (${roomPlayers.size}): ${playersList || 'لا يوجد لاعبين'}`, '#3498DB');
    return;
  }

  if (cleanMsg === 'رتبتي' || cleanMsg === 'رتبة' || cleanMsg === 'رتبتي؟' || cleanMsg === 'من انا' || cleanMsg === 'myrole' || cleanMsg === 'role') {
    const title = getRoleTitle(roleLevel);
    sendChatMessage(`🛡️ أهلاً @${sender}! رتبتك المسجلة في النظام هي: ${title} (المستوى ${roleLevel}).`, '#9B59B6');
    return;
  }

  if (cleanMsg === 'الرتب' || cleanMsg === 'قائمة الرتب' || cleanMsg === 'من المالك' || cleanMsg === 'المشرفين' || cleanMsg === 'roles' || cleanMsg === '!roles') {
    const spiritualList = Array.isArray(botConfig.roles?.spiritualOwners) && botConfig.roles.spiritualOwners.length > 0 
      ? botConfig.roles.spiritualOwners 
      : ['XZRZo_oBANX', 'M.h_a.me.d_O_O'];
    const spiritualStr = spiritualList.map(s => `@${String(s).replace('@', '')}`).join(' و ');
    const roomOwner = botConfig.roles?.ownerUsername || currentSessionInfo.roomOwnerUsername || 'غير محدد';
    const allAdmins = Array.from(new Set([
      ...(botConfig.roles?.admins || []),
      ...(botConfig.roles?.moderators || []),
      ...Array.from(currentSessionInfo.roomModeratorUsernames || [])
    ]));
    const adminsStr = allAdmins.length > 0 ? allAdmins.map(a => `@${a}`).join(', ') : 'لا يوجد';
    const allVips = Array.from(new Set(botConfig.roles?.vips || []));
    const vipsStr = allVips.length > 0 ? allVips.map(v => `@${v}`).join(', ') : 'لا يوجد';
    sendChatMessage(`👑✨ الملاك الروحيون للبوت: ${spiritualStr} | 👑 مالك الغرفة: @${roomOwner} | 🛡️ المشرفون: ${adminsStr} | ⭐ VIP: ${vipsStr}`, '#F1C40F');
    return;
  }

  // Sync Room Roles & Moderators Command ("تحديث المشرفين", "تزامن الرتب", "تحديث الرتب", "sync roles")
  const syncRolesMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تحديث|تزامن|تجديد|مزامنة|sync)[\s_]*(?:المشرفين|المشرفون|الرتب|رتب|الصلاحيات|admins|mods|roles|moderators)$/i);
  if (syncRolesMatch) {
    if (roleLevel >= 3 || isOwnerOrAllowed) {
      sendChatMessage(`🔄 جاري مزامنة وتحديث صلاحيات ومشرفي الغرفة من سيرفرات Highrise...`, '#3498DB');
      syncRoomPermissionsAndModerators().then(() => {
        const modCount = currentSessionInfo.roomModeratorUsernames.size;
        const modNames = Array.from(currentSessionInfo.roomModeratorUsernames).map(u => `@${u}`).join(', ');
        sendChatMessage(`✅ تم تحديث الرتب بنجاح! تم التعرف على ${modCount} مشرف: (${modNames || 'لا يوجد'}).`, '#2ECC71');
      }).catch(() => {
        sendChatMessage(`⚠️ اكتمل فحص الرتب من قاعدة بيانات الغرفة.`, '#F1C40F');
      });
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، تحديث الرتب مخصص للمشرفين ومالك الغرفة.`, '#E74C3C');
    }
    return;
  }

  // In-Chat Role Assignment & Promotion Commands:
  // 1. Promote / Add Moderator: "مشرف @user" / "تعيين مشرف @user" / "اضف مشرف @user" / "ترقية مشرف @user"
  const addAdminMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]+مشرف|اضافة[\s_]+مشرف|إضافة[\s_]+مشرف|اضف[\s_]+مشرف|أضف[\s_]+مشرف|ترقية[\s_]+مشرف|مشرف|add[\s_]+admin|set[\s_]+mod)\s+@?([a-zA-Z0-9._]+)$/i);
  if (addAdminMatch) {
    if (roleLevel >= 3 || sender.toLowerCase() === 'xzrzo_obanx') {
      const targetUname = addAdminMatch[1].trim().replace('@', '');
      const cleanTarget = targetUname.toLowerCase();
      
      promoteModeratorInConfig(targetUname);
      
      const p = roomPlayers.get(cleanTarget);
      if (p && p.id) {
        safeSendWebSocket({
          _type: 'ChangeRoomPrivilegeRequest',
          user_id: String(p.id),
          permissions: { moderator: true, designer: false }
        });
      }

      sendLog('info', `🛡️ تم ترقية @${targetUname} إلى رتبة مشرف الغرفة بطلب من @${sender}`);
      sendChatMessage(`🛡️✨ تم منح رتبة (مشرف الغرفة) وكافة صلاحيات الإدارة للاعب @${targetUname} بنجاح يا @${sender}! 👑`, '#2ECC71');
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، تعيين وترقية المشرفين مخصص للمشرفين ومالك الغرفة والمالك الروحي فقط.`, '#E74C3C');
    }
    return;
  }

  // 2. Remove Moderator: "الغاء مشرف @user" / "حذف مشرف @user" / "تنزيل مشرف @user"
  const removeAdminMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:الغاء[\s_]+مشرف|إلغاء[\s_]+مشرف|حذف[\s_]+مشرف|تنزيل[\s_]+مشرف|remove[\s_]+admin|del[\s_]+mod)\s+@?([a-zA-Z0-9._]+)$/i);
  if (removeAdminMatch) {
    if (roleLevel >= 3 || sender.toLowerCase() === 'xzrzo_obanx') {
      const targetUname = removeAdminMatch[1].trim().replace('@', '');
      const cleanTarget = targetUname.toLowerCase();

      if (botConfig.roles && botConfig.roles.admins) {
        botConfig.roles.admins = botConfig.roles.admins.filter(a => String(a).replace('@', '').trim().toLowerCase() !== cleanTarget);
      }
      if (botConfig.roles && botConfig.roles.moderators) {
        botConfig.roles.moderators = botConfig.roles.moderators.filter(m => String(m).replace('@', '').trim().toLowerCase() !== cleanTarget);
      }
      currentSessionInfo.roomModeratorUsernames.delete(cleanTarget);

      const p = roomPlayers.get(cleanTarget);
      if (p) {
        p.isModerator = false;
        p.roleLevel = getPlayerRoleLevel(targetUname, p.id);
        if (p.id) {
          currentSessionInfo.roomModeratorIds.delete(String(p.id));
          safeSendWebSocket({
            _type: 'ChangeRoomPrivilegeRequest',
            user_id: String(p.id),
            permissions: { moderator: false, designer: false }
          });
        }
      }

      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      try {
        if (process.send) {
          process.send({ type: 'UPDATE_ROLES', botId, roles: botConfig.roles });
          process.send({ type: 'UPDATE_CONFIG', config: botConfig });
        }
      } catch (e) {}

      sendLog('info', `🗑️ تم إلغاء رتبة الإشراف عن @${targetUname} بطلب من @${sender}`);
      sendChatMessage(`🗑️ تم إلغاء رتبة الإشراف عن @${targetUname} بنجاح.`, '#E74C3C');
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، إلغاء رتبة المشرفين مخصص للمشرفين ومالك الغرفة والمالك الروحي فقط.`, '#E74C3C');
    }
    return;
  }

  // 3. Remove VIP: "no vip @user" / "الغاء vip @user" / "حذف vip @user"
  const removeVipMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:no[\s_]*vip|نو[\s_]*vip|لا[\s_]*vip|الغاء[\s_]+vip|إلغاء[\s_]+vip|حذف[\s_]+vip|تنزيل[\s_]+vip|سحب[\s_]+vip|remove[\s_]+vip|del[\s_]+vip)\s+@?([a-zA-Z0-9._\-\u0600-\u06FF]+)$/i);
  if (removeVipMatch) {
    if (roleLevel >= 3 || isOwnerOrAllowed) {
      const targetUname = removeVipMatch[1].trim().replace('@', '');
      const cleanTarget = targetUname.toLowerCase();

      if (botConfig.roles && botConfig.roles.vips) {
        botConfig.roles.vips = botConfig.roles.vips.filter(v => v.toLowerCase() !== cleanTarget);
      }

      const p = roomPlayers.get(cleanTarget);
      if (p) {
        p.isVip = false;
        p.roleLevel = getPlayerRoleLevel(targetUname, p.id);
      }

      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      try {
        if (process.send) {
          process.send({ type: 'UPDATE_ROLES', botId, roles: botConfig.roles });
        }
      } catch (e) {}

      sendLog('info', `🗑️ تم إلغاء أهلية VIP عن @${targetUname} بطلب من @${sender}`);
      sendChatMessage(`🚫 تم إلغاء أهلية صعود نقطة VIP عن @${targetUname} فوراً بنجاح.`, '#E74C3C');
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، إلغاء أهلية VIP مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
    }
    return;
  }

  // 4. Promote / Add VIP: "vip @user" / "تعيين vip @user" / "اضف vip @user" / "ترقية vip @user"
  const addVipMatch = normalizedMsg.match(/^(?:!|\/|#)?(?:تعيين[\s_]+vip|اضافة[\s_]+vip|إضافة[\s_]+vip|اضف[\s_]+vip|أضف[\s_]+vip|ترقية[\s_]+vip|منح[\s_]+vip|اعطاء[\s_]+vip|إعطاء[\s_]+vip|في[\s_]*اي[\s_]*بي|vip|add[\s_]+vip)\s+@?([a-zA-Z0-9._\-\u0600-\u06FF]+)$/i);
  if (addVipMatch) {
    if (roleLevel >= 3 || isOwnerOrAllowed) {
      const targetUname = addVipMatch[1].trim().replace('@', '');
      const cleanTarget = targetUname.toLowerCase();

      if (!botConfig.roles) botConfig.roles = {};
      if (!botConfig.roles.vips) botConfig.roles.vips = [];
      if (!botConfig.roles.vips.some(v => v.toLowerCase() === cleanTarget)) {
        botConfig.roles.vips.push(targetUname);
      }

      const p = roomPlayers.get(cleanTarget);
      if (p) {
        p.isVip = true;
        p.roleLevel = Math.max(p.roleLevel || 1, 2);
      }

      try {
        fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
      } catch (e) {}

      try {
        if (process.send) {
          process.send({ type: 'UPDATE_ROLES', botId, roles: botConfig.roles });
        }
      } catch (e) {}

      sendLog('info', `⭐ تم منح أهلية صعود VIP للمستخدم @${targetUname} بطلب من @${sender}`);
      sendChatMessage(`⭐👑 تم منح أهلية وإمكانية صعود نقطة VIP للمستخدم @${targetUname} بنجاح! يمكنه الآن استخدام أمر (vip) للصعود! ✨`, '#F1C40F');
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، منح أهلية VIP مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
    }
    return;
  }

  if (cleanMsg === 'تنعش' || cleanMsg === 'تنشيط' || cleanMsg === 'اعادة' || cleanMsg === 'refresh' || cleanMsg === 'heal') {
    if (wsClient && wsClient.readyState === WebSocket.OPEN) {
      const outfitArray = buildOutfitPayload(currentEquippedItemIds);
      sendOutfitRequest(outfitArray, 'manual_heal');
    }
    sendChatMessage(`🔄 تم تنشيط القناة وتحديث ألوان وطقم البوت بنجاح يا @${sender}! ✨`, '#2ECC71');
    return;
  }

  if (cleanMsg === 'ترقيص_تلقائي' || cleanMsg === 'ترقيص' || cleanMsg === 'autodance') {
    if (isOwnerOrAllowed) {
      botConfig.autoDanceOnJoin = !(botConfig.autoDanceOnJoin !== false);
      const statusStr = botConfig.autoDanceOnJoin !== false ? 'مفعل 🟢 (سيرقص البوت لكل من يدخل الغرفة)' : 'معطل 🔴';
      sendChatMessage(`💃 تم تغيير وضع ترقيص اللاعبين تلقائياً عند الدخول إلى: ${statusStr}`, '#9B59B6');
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، هذا الأمر مخصص للرتب الأعلى.`, '#E74C3C');
    }
    return;
  }

  // Pull / Bring Player Commands (سحب / اسحب / اجلب / جلب / هات / pull / bring)
  const pullMatch = message.trim().match(/^(?:!|\/)?(?:سحب|اسحب|اجلب|جلب|هات|pull|bring)\s+(.+)/i);
  if (pullMatch) {
    const rawTarget = pullMatch[1].trim();
    const targetUser = resolveUserFromInput(rawTarget).replace('@', '').trim();
    if (roleLevel >= 2 || isOwnerOrAllowed) {
      const cleanTarget = targetUser.toLowerCase();
      const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);

      if (!targetPlayer || !targetPlayer.id || String(targetPlayer.id).startsWith('usr_')) {
        sendChatMessage(`⚠️ اللاعب @${targetUser} غير متواجد حالياً في الغرفة أو لم تتم مزامنة موقعه بعد.`, '#E74C3C');
        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          try { wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'sync_on_pull_' + Date.now() })); } catch (e) {}
        }
        return;
      }

      const senderPos = getUserCurrentPosition(sender);
      const ok = teleportUserToPosition(targetPlayer.id, targetUser, senderPos.x, senderPos.y, senderPos.z, senderPos.facing);
      if (ok) {
        sendLog('info', `🧲 تم سحب اللاعب @${targetUser} بناءً على أمر @${sender}`);
        sendChatMessage(`🧲 تم سحب @${targetUser} بنجاح إلى موقعك!`, '#3380FF');
      } else {
        sendChatMessage(`⚠️ تعذر سحب @${targetUser} (يرجى التأكد من صلاحية Designer أو Moderator للبوت).`, '#E74C3C');
      }
    } else {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر السحب يتطلب رتبة VIP أو مشرف.`, '#E74C3C');
    }
    return;
  }

  // Teleport Target Player to Point (انقل @user فوق / انقل @user تحت / انقل @user vip)
  const tpTargetMatch = message.trim().match(/^(?:!|\/)?(?:انقل|نقل|teleport)\s+(.+?)\s+(فوق|تحت|vip|سجن)$/i);
  if (tpTargetMatch) {
    if (roleLevel < 3 && !isOwnerOrAllowed) {
      sendChatMessage(`⚠️ عفواً @${sender}، نقل اللاعبين لنقاط معينة مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    const rawTarget = tpTargetMatch[1].trim();
    const targetUser = resolveUserFromInput(rawTarget).replace('@', '').trim();
    const dest = tpTargetMatch[2].toLowerCase();
    let pt = null;
    if (dest === 'تحت') pt = resolveTeleportPoint('down');
    else if (dest === 'فوق') pt = resolveTeleportPoint('up');
    else if (dest === 'vip') pt = resolveTeleportPoint('vip');
    else if (dest === 'سجن') pt = resolveTeleportPoint('jail');

    if (!pt) {
      sendChatMessage(`⚠️ نقطة (${dest}) غير معينة بعد في الغرفة.`, '#E74C3C');
      return;
    }

    const cleanTarget = targetUser.toLowerCase();
    const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);

    if (!targetPlayer || !targetPlayer.id || String(targetPlayer.id).startsWith('usr_')) {
      sendChatMessage(`⚠️ اللاعب @${targetUser} غير متواجد حالياً في الغرفة.`, '#E74C3C');
      return;
    }

    const ok = teleportUserToPosition(targetPlayer.id, targetUser, pt.x, pt.y, pt.z, pt.facing);
    if (ok) {
      sendChatMessage(`🚀 تم نقل @${targetUser} إلى نقطة (${dest}) بنجاح!`, '#3498DB');
    } else {
      sendChatMessage(`⚠️ تعذر نقل @${targetUser} (تأكد من رتبة البوت في الغرفة).`, '#E74C3C');
    }
    return;
  }

  // ============================================================================
  // 🚀 COMMAND: "روح @اسم مستخدم" / "روح (اسم مستخدم)" / "روح اختصار"
  // نقل المشرف / مالك الغرفة / الأدمن الروحي إلى مكان ذلك المستخدم فورياً
  // ============================================================================
  const gotoUserMatch = message.trim().match(/^(?:!|\/)?(?:روح|اذهب[\s_]*(?:إلى|الى)?|انتقل[\s_]*(?:إلى|الى)?|goto)\s+(.+)$/i);
  if (gotoUserMatch) {
    if (roleLevel < 3 && !isOwnerOrAllowed) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر "روح" مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    const rawTargetInput = gotoUserMatch[1].trim();
    const resolvedUsername = resolveUserFromInput(rawTargetInput);
    const cleanTarget = resolvedUsername.replace(/[@()\[\]]/g, '').trim().toLowerCase();

    if (cleanTarget === sender.toLowerCase()) {
      sendChatMessage(`⚠️ أنت بالفعل في مكانك يا @${sender}!`, '#F39C12');
      return;
    }

    const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username && p.username.toLowerCase() === cleanTarget);

    if (!targetPlayer || !targetPlayer.id || String(targetPlayer.id).startsWith('usr_')) {
      sendChatMessage(`⚠️ اللاعب @${resolvedUsername} غير متواجد حالياً في الغرفة أو لم يتم رصد إحداثياته بعد.`, '#E74C3C');
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        try { wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'sync_on_goto_' + Date.now() })); } catch (e) {}
      }
      return;
    }

    // Determine target location
    let targetPos = null;
    if (targetPlayer.position && typeof targetPlayer.position.x !== 'undefined') {
      targetPos = {
        x: formatPosNumber(targetPlayer.position.x),
        y: formatPosNumber(targetPlayer.position.y),
        z: formatPosNumber(targetPlayer.position.z),
        facing: normalizeFacing(targetPlayer.position.facing)
      };
    } else {
      targetPos = getUserCurrentPosition(targetPlayer.username);
    }

    if (!targetPos || typeof targetPos.x === 'undefined') {
      sendChatMessage(`⚠️ تعذر تحديد إحداثيات اللاعب @${targetPlayer.username} بدقة حالياً.`, '#E74C3C');
      return;
    }

    // Teleport the command caller (supervisor / owner / spiritual admin) to target player
    const senderRealId = resolveRealUserId(senderUserId, sender);
    const ok = teleportUserToPosition(senderRealId, sender, targetPos.x, targetPos.y, targetPos.z, targetPos.facing || 'FrontRight');

    if (ok) {
      sendLog('info', `🚀 تم نقل @${sender} (رتبة: ${getRoleTitle(roleLevel)}) إلى مكان اللاعب @${targetPlayer.username} عند (${targetPos.x}, ${targetPos.y}, ${targetPos.z})`);
      sendChatMessage(`🚀 تم نقلك بنجاح يا @${sender} إلى مكان اللاعب @${targetPlayer.username}! 📍`, '#2ECC71');
    } else {
      sendChatMessage(`⚠️ تعذر نقلك يا @${sender}. يرجى التأكد من رتبة البوت (Designer / Moderator) في الغرفة.`, '#E74C3C');
    }
    return;
  }

  // Mute Command ("كتم @username [مدة]" / "كتم اللقب [مدة]" / "اسكت @username" / "mute @username")
  const muteMatch = message.trim().match(/^(?:!|\/)?(?:كتم|اسكت|صمت|mute)\s+(.+?)(?:\s+(\d+))?$/i);
  if (muteMatch) {
    const rawUser = muteMatch[1].trim();
    const targetUser = resolveUserFromInput(rawUser).replace('@', '').trim();
    const duration = parseInt(muteMatch[2] || '300', 10);
    const targetRole = getPlayerRoleLevel(targetUser);

    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر الكتم مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }
    if (!canModerateTarget(sender, roleLevel, targetUser)) {
      sendChatMessage(`🛡️ لا يمكنك كتم @${targetUser}! (المشرفون والمالك لديهم حصانة كاملة)`, '#E74C3C');
      return;
    }

    const targetPlayer = Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUser.toLowerCase());
    const targetId = targetPlayer ? targetPlayer.id : ('usr_' + targetUser);

    muteUserInRoom(targetId, targetUser, duration);
    sendLog('info', `🔇 تم كتم @${targetUser} لمدة ${Math.round(duration/60)} دقيقة بواسطة @${sender}`);
    sendChatMessage(`🔇 تم كتم المستخدم @${targetUser} لمدة ${Math.round(duration/60)} دقيقة بواسطة @${sender}.`, '#E74C3C');
    return;
  }

  // Unmute Command ("فك كتم @username" / "فك كتم اللقب" / "unmute @username")
  const unmuteMatch = message.trim().match(/^(?:!|\/)?(?:فك[\s_]*كتم|الغاء[\s_]*كتم|تكلم|unmute)\s+(.+)$/i);
  if (unmuteMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، إلغاء الكتم مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    const rawUser = unmuteMatch[1].trim();
    const targetUser = resolveUserFromInput(rawUser).replace('@', '').trim();
    const targetPlayer = Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUser.toLowerCase());
    const targetId = targetPlayer ? targetPlayer.id : ('usr_' + targetUser);

    unmuteUserInRoom(targetId, targetUser);
    sendChatMessage(`🔊 تم إلغاء كتم المستخدم @${targetUser} بنجاح.`, '#2ECC71');
    return;
  }

  // Jail Command ("سجن @username" / "سجن اللقب" / "حبس @username" / "jail @username")
  const jailMatch = message.trim().match(/^(?:!|\/)?(?:سجن|اسجن|حبس|احبس|jail)\s+(.+)$/i);
  if (jailMatch) {
    const rawUser = jailMatch[1].trim();
    const targetUser = resolveUserFromInput(rawUser).replace('@', '').trim();

    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر السجن مخصص لمالك الغرفة والمشرفين والمالك الروحي فقط.`, '#E74C3C');
      return;
    }
    if (!canModerateTarget(sender, roleLevel, targetUser)) {
      sendChatMessage(`🛡️ لا يمكنك سجن @${targetUser}! (المالك الروحي ومالك الغرفة والمشرفون لديهم حصانة كاملة من السجن)`, '#E74C3C');
      return;
    }

    const cleanTarget = targetUser.toLowerCase();
    const targetPlayer = roomPlayers.get(cleanTarget) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);
    const targetId = targetPlayer ? targetPlayer.id : ('usr_' + targetUser);

    const jailed = jailUserInRoom(targetId, targetUser, sender);
    if (!jailed) {
      sendChatMessage(`🛡️ لا يمكن سجن @${targetUser}! (الأدمن والمالك الروحي لديه حصانة أبدية مطلقة من السجن)`, '#E74C3C');
      return;
    }
    sendChatMessage(`⛓️🚫 تم إرسال @${targetUser} إلى سجن السماء الأبدي بواسطة @${sender}! (تم منع الحركة وسحب الشاشة حتى يتم تحريره بأمر "تحرير @${targetUser}") 🔒`, '#E74C3C');
    return;
  }

  // Unjail / Free Command ("تحرير @username" / "تحرير(@username)" / "تحرير نفسي" / "تحرير الكل")
  const unjailMatch = rawTrimmed.match(/^(?:!|\/)?(?:تحرير|حرر|فك[\s_]*سجن|الغاء[\s_]*سجن|إلغاء[\s_]*سجن|عفو|اطلاق|إطلاق|unjail|free|release)(?:[\s_]+|[(\[])?([^)\].]*)[)\]]?$/i);
  if (unjailMatch) {
    const rawUserArg = (unjailMatch[1] || '').trim();
    const cleanUserArg = rawUserArg.replace(/[@()\[\]{}'"]/g, '').trim().toLowerCase();

    // Check "تحرير الكل" or "عفو عام"
    if (!cleanUserArg || cleanUserArg === 'الكل' || cleanUserArg === 'الجميع' || cleanUserArg === 'all') {
      const isSenderSpiritualAll = Boolean(
        isSpiritualOwner(sender, senderUserId) || 
        isUserOwnerOrSpiritual(sender, senderUserId) ||
        (sender && String(sender).toLowerCase().includes('xzrzo'))
      );
      if (roleLevel < 3 && !isOwnerOrSpiritual && !isSenderSpiritualAll) {
        sendChatMessage(`⚠️ عفواً @${sender}، أمر العفو العام مخصص لمالك الغرفة والمشرفين والمالك الروحي فقط.`, '#E74C3C');
        return;
      }
      const freedCount = activeJailedUsers.size;
      for (const jName of Array.from(activeJailedUsers.keys())) {
        unjailUserInRoom(jName, sender);
      }
      activeJailedUsers.clear();
      saveJailedUsers();
      sendChatMessage(`🕊️✨ عفو عام! تم تحرير جميع السجناء (${freedCount}) من سجن السماء بنجاح بواسطة @${sender}! 🌟`, '#2ECC71');
      return;
    }

    // Check "تحرير نفسي" or self unjail
    let targetUser = cleanUserArg;
    if (cleanUserArg === 'نفسي' || cleanUserArg === 'انا' || cleanUserArg === 'أنا' || cleanUserArg === 'me' || cleanUserArg === 'myself' || cleanUserArg === sender.toLowerCase()) {
      targetUser = sender;
    } else {
      targetUser = resolveUserFromInput(rawUserArg).replace(/[@()\[\]{}'"]/g, '').trim();
    }
    const cleanTarget = targetUser.toLowerCase();

    const isSenderSpiritual = Boolean(
      isSpiritualOwner(sender, senderUserId) || 
      isUserOwnerOrSpiritual(sender, senderUserId) ||
      (sender && String(sender).toLowerCase().includes('xzrzo'))
    );
    const isTargetSpiritualCheck = Boolean(
      cleanTarget === 'xzrzo_obanx' ||
      cleanTarget === 'xzrzoobanx' ||
      cleanTarget === 'm.h_a.me.d_o_o' ||
      cleanTarget === 'ادمن روحي' ||
      cleanTarget === 'الادمن الروحي' ||
      cleanTarget === 'ادمن_روحي' ||
      cleanTarget === 'المالك الروحي' ||
      cleanTarget.includes('روحي') ||
      cleanTarget.includes('xzrzo') ||
      isSpiritualOwner(cleanTarget) ||
      isUserOwnerOrSpiritual(cleanTarget)
    );

    if (roleLevel < 3 && !isOwnerOrSpiritual && !isSenderSpiritual && !isTargetSpiritualCheck) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر التحرير وإلغاء السجن مخصص لمالك الغرفة والمشرفين والمالك الروحي فقط.`, '#E74C3C');
      return;
    }

    const isTargetOwnerOrSpiritual = Boolean(
      cleanTarget === 'xzrzo_obanx' ||
      cleanTarget === 'xzrzoobanx' ||
      cleanTarget === 'm.h_a.me.d_o_o' ||
      cleanTarget === 'ادمن روحي' ||
      cleanTarget === 'الادمن الروحي' ||
      cleanTarget === 'ادمن_روحي' ||
      cleanTarget === 'المالك الروحي' ||
      isSpiritualOwner(cleanTarget) ||
      isUserOwnerOrSpiritual(cleanTarget)
    );

    // Call unjailUserInRoom which purges all alias variations and teleports user to floor
    const result = unjailUserInRoom(targetUser, sender);
    if (result && result.success) {
      const pos = result.restorePos;
      sendChatMessage(`🕊️✨ تم تحرير @${targetUser} من السجن بنجاح وإعادته إلى الأرض (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z}) بواسطة @${sender}! 🌟`, '#2ECC71');
    } else if (isTargetOwnerOrSpiritual) {
      sendChatMessage(`🕊️✨ تم تأكيد تحرير وحصانة الأدمن الروحي @${targetUser} بنجاح! 🌟`, '#2ECC71');
    } else {
      sendChatMessage(`🔓 تم تحرير @${targetUser} وإلغاء أمر سجنه بنجاح.`, '#2ECC71');
    }
    return;
  }

  // Set Jail Location ("تعيين نقطة سجن [X Y Z]" / "تحديد نقطة سجن")
  const setJailMatch = rawTrimmed.match(/^(?:!|\/)?(?:تعيين|تحديد|احفظ|حفظ|set)[\s_]*(?:نقطة|النقطة)?[\s_]*(?:سجن|السجن|jail)(?:\s+([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+))?$/i);
  if (setJailMatch) {
    if (roleLevel < 3) {
      sendChatMessage(`⚠️ تعيين نقطة السجن مخصص للمشرفين والمالك فقط.`, '#E74C3C');
      return;
    }
    let pos;
    if (setJailMatch[1] && setJailMatch[2] && setJailMatch[3]) {
      pos = {
        x: formatPosNumber(parseFloat(setJailMatch[1])),
        y: formatPosNumber(parseFloat(setJailMatch[2])),
        z: formatPosNumber(parseFloat(setJailMatch[3])),
        facing: 'FrontRight'
      };
    } else {
      if (wsClient && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'pos_set_jail_' + Date.now() }));
      }
      pos = getUserCurrentPosition(sender);
    }
    if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
    botConfig.teleportPoints.jail = pos;
    try { fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8'); } catch (e) {}
    sendChatMessage(`⛓️📍 تم تعيين نقطة "السجن" بنجاح عند الإحداثيات (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z})! سيتم نقل المسجونين إليها تلقائياً.`, '#E74C3C');
    sendLog('info', `⛓️ تم تعيين نقطة السجن بواسطة @${sender} عند (${pos.x}, ${pos.y}, ${pos.z})`);
    return;
  }

  // Ban Command ("ban @username" / "حظر @username" / "حظر اللقب" - 5 mins)
  const banMatch = message.trim().match(/^(?:!|\/)?(?:حظر|ban|احظر)\s+(.+)$/i);
  if (banMatch) {
    const rawUser = banMatch[1].trim();
    const targetUser = resolveUserFromInput(rawUser).replace('@', '').trim();

    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر الحظر مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    if (!canModerateTarget(sender, roleLevel, targetUser)) {
      sendChatMessage(`🛡️ لا يمكنك حظر @${targetUser}! (الأدمن الروحي ومالك الغرفة والمشرفون لديهم حصانة كاملة من الحظر)`, '#E74C3C');
      return;
    }

    const targetPlayer = Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUser.toLowerCase());
    const targetId = targetPlayer ? targetPlayer.id : ('usr_' + targetUser);

    banUserFromRoom(targetId, targetUser, 300); // 5 Minutes
    sendLog('info', `🚫 تم حظر اللاعب @${targetUser} لمدة 5 دقائق بواسطة @${sender}`);
    sendChatMessage(`🚫 تم حظر المستخدم @${targetUser} لمدة 5 دقائق من الغرفة بواسطة @${sender}.`, '#E74C3C');
    return;
  }

  // Kick Command ("طرد @username" / "طرد نفسي" / "طردي" / "kick @username" / "kick me")
  const kickMatch = message.trim().match(/^(?:!|\/)?(?:طرد|اطرد|kick)(?:\s+@?([a-zA-Z0-9._\u0600-\u06FF]+)|ي)?$/i);
  if (kickMatch || cleanMsg === 'طردي' || cleanMsg === 'اطردني' || cleanMsg === 'kick me' || cleanMsg === '!kick me') {
    let rawTarget = kickMatch ? (kickMatch[1] || '').trim() : '';
    if (!rawTarget && (cleanMsg === 'طردي' || cleanMsg === 'اطردني' || cleanMsg === 'kick me' || cleanMsg === '!kick me')) {
      rawTarget = sender;
    }
    if (rawTarget === 'نفسي' || rawTarget === 'myself' || rawTarget === 'me') {
      rawTarget = sender;
    }
    const targetUser = resolveUserFromInput(rawTarget).replace('@', '').trim();

    if (roleLevel < 3) {
      sendChatMessage(`⚠️ عفواً @${sender}، أمر الطرد مخصص للمشرفين ومالك الغرفة والأدمن الروحي فقط.`, '#E74C3C');
      return;
    }

    if (!canModerateTarget(sender, roleLevel, targetUser)) {
      sendChatMessage(`🛡️ لا يمكنك طرد @${targetUser}! (الأدمن الروحي ومالك الغرفة والمشرفون لديهم حصانة كاملة من الطرد)`, '#E74C3C');
      return;
    }

    const cleanTarget = targetUser.toLowerCase();
    const isSelfKick = cleanTarget === sender.toLowerCase() || (senderUserId && (cleanTarget === 'xzrzo_obanx' || cleanTarget === 'نفسي'));
    const targetPlayer = Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === cleanTarget);
    const targetId = isSelfKick && senderUserId ? senderUserId : (targetPlayer ? targetPlayer.id : ('usr_' + targetUser));

    kickUserFromRoom(targetId, targetUser);
    sendLog('info', `👢 تم طرد اللاعب @${targetUser} بواسطة @${sender}`);
    sendChatMessage(`👢 تم طرد المستخدم @${targetUser} بنجاح من الغرفة بواسطة @${sender}.`, '#E74C3C');
    return;
  }

  // Built-in Commands handling (!, /, or plain text)
  if (
    cleanMsg === 'اوامر' || cleanMsg === 'أوامر' || 
    cleanMsg === '!اوامر' || cleanMsg === '!أوامر' || 
    cleanMsg === 'help' || cleanMsg === '!help' || cleanMsg === '/help'
  ) {
    sendChatMessage('الرقص: 1-100 و 0 للايقاف', '#FFFFFF');
    sendChatMessage('الازياء: ازياء', '#FFFFFF');
    sendChatMessage('الانتقال: تحت / فوق / vip', '#FFFFFF');
    sendChatMessage('الادارة: سجن / تحرير / طرد', '#E74C3C');
    sendChatMessage('التحكم: سكت البوت / خدم البوت', '#E74C3C');
    sendChatMessage('الذكاء: AI / NO AI', '#9B59B6');
    return;
  }

  // If Room AI Chat is active in the room OR user has active AI session and message was not matched by any previous command, respond via AI!
  if (isRoomAiChatEnabled || activeAiUsers.has(sender.toLowerCase())) {
    // 🛡️ حماية منع حلقات التكرار بين البوتات (Anti-Bot Loop): لا يرد الذكاء الاصطناعي على رسائل بوت آخر في نفس الغرفة لمنع التكرار اللانهائي
    const senderLower = sender.toLowerCase();
    const isOtherBot = (
      senderLower.startsWith('bot_') || 
      senderLower.endsWith('_bot') || 
      senderLower.endsWith('bot') || 
      senderLower.startsWith('bot-') ||
      senderLower.includes('[bot]')
    ) && roleLevel < 2;

    if (!isOtherBot) {
      handleAiChatResponse(sender, rawTrimmed, senderUserId);
    }
    return;
  }
  } catch (err) {
    sendLog('error', `⚠️ حدث استثناء أثناء تنفيذ الأمر: ${err?.message || err}`);
  }
}

// Setup Periodic Message Broadcaster
function resetPeriodicTimer() {
  if (periodicTimer) {
    clearInterval(periodicTimer);
    periodicTimer = null;
  }

  if (botConfig.periodic && botConfig.periodic.enabled && botConfig.periodic.messages.length > 0) {
    const intervalMs = Math.max(0.5, botConfig.periodic.intervalMinutes || 4) * 60 * 1000;
    let msgIndex = 0;

    periodicTimer = setInterval(() => {
      if (isBotSilenced) return;
      const msgs = botConfig.periodic.messages;
      if (msgs.length === 0) return;
      const rawMsg = msgs[msgIndex % msgs.length];
      msgIndex++;
      sendChatMessage(rawMsg, botConfig.periodic.color);
    }, intervalMs);

    sendLog('info', `تم جدول البث الدوري للرسائل كل ${botConfig.periodic.intervalMinutes || 4} دقيقة.`);
  }
}

// Deduplication and Debounce Maps for Join Events
const userLastWelcomeMap = new Map(); // usernameLower -> timestamp
const pendingWelcomeTimers = new Map(); // usernameLower -> NodeJS.Timeout

// User Joined Event Handler
function handleUserJoin(username, userId = null, initialPos = null, initialOutfit = null) {
  const cleanJoinUser = (username || '').trim().toLowerCase();
  const isMod = Boolean(
    (userId && currentSessionInfo.roomModeratorIds.has(String(userId))) ||
    currentSessionInfo.roomModeratorUsernames.has(cleanJoinUser)
  );
  const isOwner = Boolean(
    (userId && currentSessionInfo.roomOwnerId && String(userId) === String(currentSessionInfo.roomOwnerId)) ||
    (botConfig.roles?.ownerUsername && botConfig.roles.ownerUsername.toLowerCase() === cleanJoinUser)
  );
  const roleLevel = isOwner ? 4 : (isMod ? 3 : getPlayerRoleLevel(username, userId));
  const existing = roomPlayers.get(cleanJoinUser);
  const player = {
    id: userId || existing?.id || ('user_' + Math.random().toString(36).substring(2, 7)),
    username,
    roleLevel,
    isModerator: isMod || existing?.isModerator || false,
    isOwner: isOwner || existing?.isOwner || false,
    outfit: (initialOutfit && Array.isArray(initialOutfit)) ? initialOutfit : (existing?.outfit || []),
    position: initialPos ? {
      x: formatPosNumber(initialPos.x),
      y: formatPosNumber(initialPos.y),
      z: formatPosNumber(initialPos.z),
      facing: initialPos.facing || 'Front'
    } : (existing?.position || { x: 0, y: 0, z: 0, facing: 'Front' }),
    joinedAt: Date.now()
  };

  roomPlayers.set(cleanJoinUser, player);
  updateRoomPlayers();
  sendLog('join', `دخل اللاعب @${username} إلى الغرفة (الرتبة: ${roleLevel})`);

  // If bot permanent dance is active, immediately replay the emote so newly joined player sees the bot dancing right away!
  if (botConfig?.botPermanentDance?.enabled && currentPermanentEmoteId && wsClient && wsClient.readyState === WebSocket.OPEN) {
    safeSendWebSocket({
      _type: 'EmoteRequest',
      emote_id: currentPermanentEmoteId,
      rid: `bot_welcome_emote_${Date.now()}`
    });
  }

  // If this user has an active dance loop (e.g. they returned or reconnected), smoothly resume their loop!
  const userLoop = activeUserDanceLoops.get(cleanJoinUser);
  if (userLoop && !userLoop.cancelled && !activeJailedUsers.has(cleanJoinUser)) {
    if (userId && !String(userId).startsWith('usr_')) {
      userLoop.targetUserId = String(userId).trim();
    }
    setTimeout(() => {
      if (wsClient && wsClient.readyState === WebSocket.OPEN && userLoop.targetUserId && !userLoop.cancelled) {
        safeSendWebSocket({
          _type: 'EmoteRequest',
          target_user_id: userLoop.targetUserId,
          user_id: userLoop.targetUserId,
          emote_id: userLoop.emoteStringId,
          rid: `resume_join_${cleanJoinUser}_${Date.now()}`
        });
      }
    }, 1200);
  }

  // 1. Check Persistent Sky Jail (سجن السماء الأبدي) - حصانة أبدية للملاك الروحيين ومالك الغرفة
  const isImmuneFromJail = Boolean(
    isOwner ||
    isUserOwnerOrSpiritual(username, userId) ||
    isSpiritualOwner(username, userId) ||
    roleLevel >= 4 ||
    cleanJoinUser === "xzrzo_obanx" ||
    cleanJoinUser === "xzrzoobanx" ||
    cleanJoinUser === "m.h_a.me.d_o_o" ||
    cleanJoinUser === "ادمن روحي" ||
    cleanJoinUser === "الادمن الروحي" ||
    cleanJoinUser === "ادمن_روحي" ||
    cleanJoinUser === "المالك الروحي" ||
    cleanJoinUser === "مالك روحي" ||
    cleanJoinUser.includes("روحي") ||
    cleanJoinUser.includes("xzrzo")
  );
  if (isImmuneFromJail) {
    activeJailedUsers.delete(cleanJoinUser);
    activeJailedUsers.delete('xzrzo_obanx');
    activeJailedUsers.delete('xzrzoobanx');
    activeJailedUsers.delete('m.h_a.me.d_o_o');
    activeJailedUsers.delete('ادمن روحي');
    activeJailedUsers.delete('الادمن الروحي');
    activeJailedUsers.delete('ادمن_روحي');
    activeJailedUsers.delete('المالك الروحي');
    activeJailedUsers.delete('مالك روحي');
    activeJailedUsers.delete('63b7d984f9a6a9504638b59a');
    activeJailedUsers.delete('6a7764a30dd713626b1e02b0');
    saveJailedUsers();
    // If user position upon join was in sky jail (y >= 1000), safely return them to ground (0, 0, 0)
    if (initialPos && typeof initialPos.y === 'number' && initialPos.y >= 1000 && userId) {
      teleportUserToPosition(userId, username, 0, 0, 0, 'FrontRight');
    }
  } else if (activeJailedUsers.has(cleanJoinUser)) {
    const jInfo = activeJailedUsers.get(cleanJoinUser);
    if (userId && !jInfo.userId) {
      jInfo.userId = userId;
      saveJailedUsers();
    }
    const realUid = userId || jInfo.userId || ('usr_' + cleanJoinUser);

    // Immediately teleport and lock the player in the sky void above the room
    teleportUserToPosition(realUid, username, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
    setTimeout(() => {
      teleportUserToPosition(realUid, username, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
    }, 400);
    setTimeout(() => {
      teleportUserToPosition(realUid, username, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
    }, 1200);

    sendLog('warn', `⛓️ اللاعب المسجون @${username} دخل الغرفة وتم نقله فوراً وحبسه في سجن السماء الأبدي.`);
    sendChatMessage(`⛓️ تنبيه: اللاعب @${username} مسجون في السماء بأمر سابق ولا يمكنه الحركة حتى يتم تحريره بأمر (تحرير @${username}) 🔒`, '#E74C3C');
    return; // Stop processing welcomes or auto-actions for jailed user
  }

  // Check Temporary 5-Minute Bans
  if (temporaryBansMap.has(username.toLowerCase())) {
    const unbanTime = temporaryBansMap.get(username.toLowerCase());
    if (Date.now() < unbanTime) {
      const remainingSec = Math.ceil((unbanTime - Date.now()) / 1000);
      const remainingMin = Math.ceil(remainingSec / 60);
      sendLog('warn', `تم طرد المحظور مؤقتاً @${username} (متبقي ${remainingMin} دقيقة).`);
      kickUserFromRoom(userId || ('usr_' + username), username);
      sendChatMessage(`🚫 عفواً @${username}، أنت محظور مؤقتاً من الغرفة لمتبقي (${remainingMin} دقيقة).`, '#E74C3C');
      return;
    } else {
      temporaryBansMap.delete(username.toLowerCase());
    }
  }

  // Check Auto-Kick List
  if (botConfig.security.autoKickList && botConfig.security.autoKickList.some(u => u.toLowerCase() === username.toLowerCase())) {
    if (roleLevel < 4) { // Immunity check
      sendLog('warn', `تم طرد المحظور @${username} تلقائياً عند الدخول.`);
      roomPlayers.delete(username.toLowerCase());
      updateRoomPlayers();
      sendChatMessage(`🚫 تم طرد المحظور تلقائياً @${username}`, '#E74C3C');
      return;
    }
  }

  // Check VIP Floor Defense
  if (botConfig.security.vipFloorEnabled && roleLevel < 2) {
    sendLog('warn', `لاعب غير VIP @${username} دخل منطقة VIP - يتم سحبه تلقائياً.`);
    sendChatMessage(`⚠️ عذراً @${username}، منطقة VIP مخصصة للرتب الخاصة فقط!`, '#E74C3C');
  }

  // Handle Welcome Message with Delay & Debounce (prevents double welcome messages)
  const now = Date.now();
  const lastWelcomed = userLastWelcomeMap.get(cleanJoinUser) || 0;
  const isRecent = (now - lastWelcomed) < 20000;

  if (!isRecent && botConfig.welcome && botConfig.welcome.enabled && !isBotSilenced) {
    if (pendingWelcomeTimers.has(cleanJoinUser)) {
      clearTimeout(pendingWelcomeTimers.get(cleanJoinUser));
      pendingWelcomeTimers.delete(cleanJoinUser);
    }

    const delayMs = Math.max(100, (botConfig.welcome.delay || 0) * 1000);
    const timer = setTimeout(() => {
      pendingWelcomeTimers.delete(cleanJoinUser);
      // Check if user is still in room
      if (!roomPlayers.has(cleanJoinUser) || isBotSilenced) return;

      userLastWelcomeMap.set(cleanJoinUser, Date.now());

      let msg = null;
      // Check targeted welcomes first
      if (botConfig.welcome.targeted && (botConfig.welcome.targeted[username] || botConfig.welcome.targeted[cleanJoinUser])) {
        msg = botConfig.welcome.targeted[username] || botConfig.welcome.targeted[cleanJoinUser];
      } else if (Array.isArray(botConfig.welcome.messages) && botConfig.welcome.messages.length > 0) {
        const randomIndex = Math.floor(Math.random() * botConfig.welcome.messages.length);
        msg = botConfig.welcome.messages[randomIndex];
      } else {
        msg = '<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨';
      }

      if (msg) {
        const formattedWelcome = msg.replace(/@username/gi, `@${username}`).replace(/@{user}/gi, `@${username}`);
        sendChatMessage(formattedWelcome, botConfig.welcome.color);
      }
    }, delayMs);

    pendingWelcomeTimers.set(cleanJoinUser, timer);
  }

  // Optional Auto-Dance on User Join (ترقيص اللاعب تلقائياً فقط إذا تم تفعيله اختيارياً من الإعدادات)
  if (botConfig.autoDanceOnJoin === true && !isBotSilenced) {
    const danceDelayMs = Math.max(700, ((botConfig.welcome?.delay || 1) * 800));
    setTimeout(() => {
      if (roomPlayers.has(username.toLowerCase())) {
        const maxEmotesCount = Math.max(1, Object.keys(HIGHRISE_EMOTES_MAP).length - 1);
        const randEmote = Math.floor(Math.random() * maxEmotesCount) + 1;
        
        // Execute welcoming dance emote for the entering user
        performDanceEmote(String(randEmote), username, userId, false);
        sendChatMessage(`💃 أهلاً وسهلاً بك يا @${username}! تم تفعيل الرقصة رقم #${randEmote} لك 🔥🎉`, '#9B59B6');
      }
    }, danceDelayMs);
  }

  // Run custom script join handlers
  for (const handler of customScriptHandlers.onJoin) {
    try {
      handler(username, roleLevel);
    } catch (e) {
      sendLog('error', `خطأ في البرمجية المخصصة (onJoin): ${e.message}`);
    }
  }
}

// User Left Event Handler
function handleUserLeave(username) {
  const cleanUser = (username || '').toLowerCase();
  if (activeUserDanceTimers.has(cleanUser)) {
    clearInterval(activeUserDanceTimers.get(cleanUser));
    activeUserDanceTimers.delete(cleanUser);
  }
  if (typeof stopUserDanceZone === 'function') {
    stopUserDanceZone(cleanUser, false);
  }

  if (roomPlayers.has(cleanUser)) {
    roomPlayers.delete(cleanUser);
    updateRoomPlayers();
    sendLog('leave', `غادر اللاعب @${username} الغرفة.`);

    if (botConfig.goodbye && botConfig.goodbye.enabled && !isBotSilenced) {
      const msgs = Array.isArray(botConfig.goodbye.messages) && botConfig.goodbye.messages.length > 0
        ? botConfig.goodbye.messages
        : ['<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username'];
      const randomIndex = Math.floor(Math.random() * msgs.length);
      const rawMsg = msgs[randomIndex];
      const formattedGoodbye = rawMsg.replace(/@username/gi, `@${username}`).replace(/@{user}/gi, `@${username}`);
      sendChatMessage(formattedGoodbye, botConfig.goodbye.color);
    }

    // Run custom script leave handlers
    for (const handler of customScriptHandlers.onLeave) {
      try {
        handler(username);
      } catch (e) {
        sendLog('error', `خطأ في البرمجية المخصصة (onLeave): ${e.message}`);
      }
    }
  }
}

// Compile & Safe Execute Custom Code
function applyCustomCode(codeString) {
  customScriptHandlers = { onChat: [], onJoin: [], onLeave: [] };
  if (!codeString || !codeString.trim()) return;

  try {
    const context = {
      bot: {
        id: botId,
        name: botMeta?.name,
        realName: botMeta?.botRealName
      },
      chat: (msg, color) => sendChatMessage(msg, color),
      teleport: (user, x, y, z) => sendLog('info', `[CustomScript] Teleport @${user} to (${x},${y},${z})`),
      dance: (emoteId) => { botConfig.currentEmote = emoteId; sendLog('info', `[CustomScript] Dance #${emoteId}`); },
      kick: (user) => handleUserLeave(user),
      onChat: (fn) => typeof fn === 'function' && customScriptHandlers.onChat.push(fn),
      onUserJoin: (fn) => typeof fn === 'function' && customScriptHandlers.onJoin.push(fn),
      onUserLeave: (fn) => typeof fn === 'function' && customScriptHandlers.onLeave.push(fn),
      console: {
        log: (...args) => sendLog('info', `[CodeLog] ${args.join(' ')}`),
        error: (...args) => sendLog('error', `[CodeLog] ${args.join(' ')}`)
      }
    };

    const runScript = new Function(...Object.keys(context), codeString);
    runScript(...Object.values(context));
    sendLog('info', '✨ تم تطبيق الأكواد البرمجية المخصصة بنجاح.');
  } catch (err) {
    sendLog('error', `خطأ أثناء تنفيذ الكود البرمجي المخصص: ${err.message}`);
  }
}

// Initialize Bot Simulation Room Players
function seedInitialRoomPlayers() {
  const initialUsers = [
    { name: botConfig.roles.ownerUsername || 'RoomOwner', role: 4 },
    { name: 'Alex_Highrise', role: 1 },
    { name: 'VIP_Guest', role: 2 },
    { name: 'Moderator_Sam', role: 3 }
  ];

  for (const u of initialUsers) {
    roomPlayers.set(u.name.toLowerCase(), {
      id: 'usr_' + Math.random().toString(36).substring(2, 7),
      username: u.name,
      roleLevel: u.role,
      position: { x: Math.floor(Math.random() * 8), y: 0, z: Math.floor(Math.random() * 8) },
      facing: 'Front',
      joinedAt: Date.now()
    });
  }
  updateRoomPlayers();
}

let reconnectAttempts = 0;
let lastErrorWas429 = false;
let lastErrorWasMultilogin = false;
let lastFatalTokenError = false;
let globalHealthCheckTimer = null;
let lastActivityTime = Date.now();
let lastKeepaliveSentTime = Date.now();
let consecutiveUnansweredProbes = 0;

// 1. حساب وقت التأخير الذكي لإعادة المحاولة (Fast-Recovery Highrise SDK Pattern)
function calculateDelay(attempt, reason = '') {
  const cleanReason = String(reason).toLowerCase();
  
  // إذا كان الخطأ بسبب ضغط أو قيود معدل الطلبات (429 Rate Limit)
  if (cleanReason.includes('rate_limit') || cleanReason.includes('429') || lastErrorWas429) {
    const exp = Math.min(attempt, 4);
    return Math.round(3000 * Math.pow(1.25, exp) + Math.random() * 800);
  }
  
  // إذا كان الخطأ بسبب تعارض جلسة دخول متعددة (Multilogin - نفس التوكن في موقع آخر)
  if (cleanReason.includes('multilogin') || lastErrorWasMultilogin) {
    const exp = Math.min(attempt, 3);
    return Math.round(4000 * Math.pow(1.2, exp) + Math.random() * 1000);
  }

  // إذا كان التوكن غير صالح بشكل مؤكد
  if (lastFatalTokenError) {
    return 15000;
  }

  // التأخير القياسي العادي السريع المتوافق مع Highrise Bot SDK:
  // المحاولات سريعة جداً (1s -> 1.5s -> 2.2s -> max 4s) لإبقاء الغرفة حية ومنع إغلاق السيرفر لها
  const base = 1000;
  const factor = 1.4;
  const exp = Math.min(Math.max(attempt - 1, 0), 3);
  const delay = Math.min(base * Math.pow(factor, exp), 4000);
  const jitter = Math.floor(Math.random() * 400);
  return Math.round(delay + jitter);
}

// 2. إرسال إشارة نبضة دورية رسمية متوافقة 100% مع سيرفرات Highrise
function sendKeepalivePing() {
  if (wsClient && wsClient.readyState === WebSocket.OPEN) {
    try {
      // إرسال حزمة Highrise Keepalive الرسمية
      wsClient.send(JSON.stringify({ _type: 'KeepaliveRequest' }));
      if (typeof wsClient.ping === 'function') {
        wsClient.ping();
      }
      lastPingTime = Date.now();
      lastKeepaliveSentTime = Date.now();
      // ملاحظة دقيقة: لا نحدث lastActivityTime هنا، بل ننتظر استجابة الخادم الفعلية (message أو pong) لكشف السيرفر المتجمد أو المقبس الميت فوراً
    } catch (e) {}
  }
}

// Schedule Auto Reconnect System with Ultra-Resilience & Instant Recovery
function scheduleReconnect(reason = 'انقطع الاتصال', forcedDelay = null) {
  if (isIntentionallyStopped) return;
  if (reconnectTimer) return; // يوجد مؤقت مجدول مسبقاً لمنع التكرار

  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }

  reconnectAttempts += 1;
  const delay = forcedDelay !== null ? forcedDelay : calculateDelay(reconnectAttempts, reason);
  const delaySec = (delay / 1000).toFixed(1);

  if (lastFatalTokenError) {
    updateStatus('error', 'رمز API Token غير موجود أو تم إلغاؤه من Highrise. يرجى تحديث التوكن في الإعدادات.');
    sendLog('error', `🚫 توقف الاتصال المؤقت: رمز API Token غير صالح أو غير موجود في سيرفر Highrise. سيتم التحقق مجدداً بعد ${delaySec} ثانية أو عند تحديث التوكن.`);
  } else if (lastErrorWas429) {
    updateStatus('reconnecting', `خطأ 429 (تزامن الجلسة): إعادة المحاولة #${reconnectAttempts} بعد ${delaySec} ثوانٍ...`);
    sendLog('warn', `⏳ 429: توكن البوت قيد التزامن. إعادة المحاولة #${reconnectAttempts} بعد ${delaySec} ثوانٍ...`);
  } else if (lastErrorWasMultilogin) {
    updateStatus('reconnecting', `تم كشف جلسة نشطة (Multilogin): إعادة المحاولة #${reconnectAttempts} بعد ${delaySec} ثوانٍ...`);
    sendLog('warn', `⏳ تم كشف جلسة نشطة سابقة. جاري تفريغ الجلسة والعودة للغرفة خلال ${delaySec} ثوانٍ...`);
  } else {
    updateStatus('reconnecting', `إعادة الاتصال الذكي #${reconnectAttempts} خلال ${delaySec} ثانية...`);
    sendLog('warn', `🔄 [حارس الاتصال الدائم 24/7] ${reason}. إعادة المحاولة #${reconnectAttempts} بعد ${delaySec} ثانية...`);
  }

  // إغلاق المقبس القديم بأمان وتنظيفه
  if (wsClient) {
    try {
      wsClient.removeAllListeners();
      if (typeof wsClient.terminate === 'function') {
        wsClient.terminate();
      } else {
        wsClient.close();
      }
    } catch (e) {}
    wsClient = null;
  }

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (!isIntentionallyStopped) {
      loadState(); // Ensure fresh bot tokens and metadata before reconnecting
      connectToHighriseWebSocket();
    }
  }, delay);
}

// Global Safety Fallback Check: Runs every 4s to guarantee bot is never stranded
if (!globalHealthCheckTimer) {
  globalHealthCheckTimer = setInterval(() => {
    if (isIntentionallyStopped) return;
    const isSocketOpen = wsClient && wsClient.readyState === WebSocket.OPEN;
    const isConnecting = wsClient && wsClient.readyState === WebSocket.CONNECTING;

    // Detect stalled connection attempt (stuck in CONNECTING > 12s)
    if (isConnecting && wsClient && wsClient._connectingSince && (Date.now() - wsClient._connectingSince > 12000)) {
      sendLog('warn', `⚠️ مقبس الاتصال معلق في وضع الاتصال. جاري إعادة المحاولة الفورية...`);
      try { wsClient.terminate(); } catch (e) {}
      wsClient = null;
      scheduleReconnect('connecting_timeout', 1000);
      return;
    }

    if (!isSocketOpen && !isConnecting && !reconnectTimer) {
      sendLog('warn', `🛡️ [حارس الاستجابة الفورية]: تم كشف غياب البوت عن الغرفة. جاري إعادته فوراً...`);
      scheduleReconnect('فحص الأمان التلقائي السريع', 600);
    }
  }, 4000);
}

// Top-Level IPC Heartbeat: Keeps parent process (server.ts) accurately informed of WebSocket health 24/7
setInterval(() => {
  if (process.send) {
    try {
      const isConnected = Boolean(wsClient && wsClient.readyState === WebSocket.OPEN);
      process.send({
        type: 'ipc_heartbeat',
        botId,
        isWsOpen: isConnected,
        readyState: wsClient ? wsClient.readyState : -1,
        reconnectAttempts,
        timestamp: Date.now()
      });
    } catch (e) {}
  }
}, 5000);

// Periodic Room Moderators and Privileges Synchronization (every 2.5 minutes)
setInterval(() => {
  if (wsClient && wsClient.readyState === WebSocket.OPEN && !isIntentionallyStopped) {
    syncRoomPermissionsAndModerators().catch(() => {});
  }
}, 150000);

// Connect Highrise WebSocket Engine
function connectToHighriseWebSocket() {
  if (isIntentionallyStopped) return;

  const token = (botMeta?.apiToken || '').trim();
  const rawRoom = (botMeta?.ownedRoomId || botMeta?.roomId || '').trim();

  let cleanRoomId = rawRoom;
  const hex24Match = rawRoom.match(/([a-f0-9]{24})/i);
  if (hex24Match) {
    cleanRoomId = hex24Match[1];
  }

  if (!token || !cleanRoomId) {
    sendLog('error', `❌ تعذر فتح WebSocket: الرمز API Token أو معرف الغرفة غير مكتمل.`);
    updateStatus('error', 'بيانات الاتصال غير مكتملة (يرجى إدخال التوكن ومعرف الغرفة)');
    return;
  }

  sendLog('info', `📡 جاري فتح قناة WebSocket مباشرة مع Highrise (الغرفة: ${cleanRoomId})...`);

  try {
    if (wsClient) {
      try { wsClient.removeAllListeners(); wsClient.terminate(); } catch (e) {}
      wsClient = null;
    }

    wsClient = new WebSocket('wss://highrise.game/web/botapi', {
      headers: {
        'room-id': cleanRoomId,
        'api-token': token,
        'user-agent': 'highrise-python-bot-sdk/25.1.0'
      },
      handshakeTimeout: 10000
    });
    wsClient._connectingSince = Date.now();

    wsClient.on('open', () => {
      sendLog('info', `⚡ تم فتح قناة WebSocket المباشرة بنجاح مع سيرفرات Highrise وبدء التواجد 24/7!`);
      lastErrorWas429 = false;
      lastFatalTokenError = false;
      lastErrorWasMultilogin = false;
      reconnectAttempts = 0; // Reset reconnection attempts on verified open
      connectedAtTime = Date.now();
      lastPongTime = Date.now();
      lastActivityTime = Date.now();
      lastKeepaliveSentTime = Date.now();
      consecutiveUnansweredProbes = 0;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }

      // 🛡️ 1. نبضات القلب الدورية الرسمية (Heartbeat Probes) كل 12 ثانية (تمنع كود 1006 و Idle Timeout)
      if (keepAliveInterval) clearInterval(keepAliveInterval);
      sendKeepalivePing();
      let heartbeatCycle = 0;
      keepAliveInterval = setInterval(() => {
        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          sendKeepalivePing();
          heartbeatCycle++;

          // مزامنة دورية ثنائية الاتجاه كل 36 ثانية (3 دورات) لتأكيد استجابة الخادم
          if (heartbeatCycle % 3 === 0) {
            try { wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'sync_users_' + Date.now() })); } catch (e) {}
          }

          // حراسة سجن السماء المستمرة
          if (activeJailedUsers.size > 0) {
            for (const [jName, jInfo] of activeJailedUsers.entries()) {
              if (
                jName === 'xzrzo_obanx' || 
                jName === 'xzrzoobanx' || 
                jName === 'm.h_a.me.d_o_o' || 
                jName === 'ادمن روحي' || 
                jName === 'الادمن الروحي' || 
                jName === 'ادمن_روحي' || 
                jName === 'المالك الروحي' || 
                jName === '3' || 
                isUserOwnerOrSpiritual(jName) || 
                isSpiritualOwner(jName)
              ) {
                activeJailedUsers.delete(jName);
                saveJailedUsers();
                continue;
              }
              if (roomPlayers.has(jName)) {
                const p = roomPlayers.get(jName);
                const uid = jInfo.userId || p.id;
                teleportUserToPosition(uid, jName, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
              }
            }
          }
        }
      }, 12000);

      // Listen to native WebSocket PONG frames
      wsClient.on('pong', () => {
        lastPongTime = Date.now();
        lastActivityTime = Date.now();
        consecutiveUnansweredProbes = 0;
        if (lastPingTime) {
          pingLatencyMs = Math.max(10, Math.min(999, Date.now() - lastPingTime));
        }
      });

      // Start Bot Permanent Dance (dance-duckwalk)
      setTimeout(() => {
        startBotPermanentDance();
      }, 1000);

      // 🛡️ 2. مراقب القنوات الصامتة والجامدة (Dead-Socket Watchdog & Room Keep-Alive)
      if (watchdogInterval) clearInterval(watchdogInterval);
      watchdogInterval = setInterval(() => {
        const now = Date.now();
        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          const silentElapsed = now - lastActivityTime;

          // نبضة Keepalive دورية كل 14 ثانية (متوافقة مع Highrise SDK KEEPALIVE_RATE=15s)
          if (silentElapsed > 14000) {
            sendKeepalivePing();
          }

          // 🌟 إبقاء الغرفة حية حتى لو كان البوت وحيداً (تمنع نوم أو إغلاق سيرفر Highrise للغرفة)
          // سيرفر Highrise يغلق الغرف الفارغة إذا لم يكن هناك استعلام نشط
          if (silentElapsed > 20000 || roomPlayers.size <= 1) {
            try {
              wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'keep_room_alive_' + Date.now() }));
            } catch (e) {}
          }

          // إذا انقطعت استجابة Highrise لأكثر من 35 ثانية (فشل الرد على نبضات Keepalive)، فالمقبس ميت (Half-Open TCP)
          if (silentElapsed > 35000) {
            sendLog('warn', `🚨 [Watchdog] انقطع رد سيرفر Highrise منذ ${Math.round(silentElapsed / 1000)} ثانية (Dead Socket). جاري إعادة الاتصال الفوري لإبقاء البوت والغرفة حيين...`);
            totalReconnectCount++;
            try { wsClient.terminate(); } catch (e) {}
            scheduleReconnect('dead_socket_timeout', 1000);
            return;
          }

          // Emit supervision telemetry via IPC to Server Watchdog
          const uptimeSec = Math.floor((now - connectedAtTime) / 1000);
          if (process.send) {
            try {
              process.send({
                type: 'supervision_metrics',
                metrics: {
                  botId,
                  status: 'running',
                  health: silentElapsed < 45000 ? 'HEALTHY' : 'HEALING',
                  pingMs: pingLatencyMs,
                  uptimeSeconds: uptimeSec,
                  reconnectCount: totalReconnectCount,
                  commandsProcessed: totalCommandsExecuted,
                  lastPongTime: lastActivityTime,
                  isOutfitModeActive: false
                }
              });
            } catch (e) {}
          }
        }
      }, 10000);
    });

    wsClient.on('message', (data) => {
      try {
        lastPongTime = Date.now();
        lastActivityTime = Date.now();
        consecutiveUnansweredProbes = 0;
        if (reconnectAttempts > 0) {
          reconnectAttempts = 0;
        }
        if (lastPingTime) {
          pingLatencyMs = Math.max(12, Math.min(999, Date.now() - lastPingTime));
        }

        const payload = JSON.parse(data.toString());

        // 1. Zero-Gravity Instant Teleport Trigger (Fast-Track Event Parser)
        if (botConfig.zeroGravityEnabled) {
          const eventType = String(payload._type || payload.type || payload.event || '').toLowerCase();
          const hasMovementData = Boolean(
            payload.destination ||
            payload.target_position ||
            payload.coordinates ||
            payload.indicator ||
            payload.coords ||
            payload.anchor_position ||
            payload.hit_position ||
            payload.click_position ||
            (payload.user && (payload.user.destination || payload.user.target_position || payload.user.coordinates || payload.user.indicator)) ||
            eventType.includes('indicator') ||
            eventType.includes('floor') ||
            eventType.includes('anchor') ||
            eventType.includes('click') ||
            eventType.includes('moved') ||
            eventType.includes('teleport')
          );

          if (hasMovementData) {
            handleZeroGravityInstantTeleport(payload);
          }
        }

        // 2. Continuous 3D Room Players Position Tracking
        const uObj = payload.user || payload.target_user || payload.sender || {};
        let posUser = uObj.username || payload.username;
        const posUid = uObj.id || uObj.user_id || payload.user_id || payload.id;
        let rawPosData = payload.position || payload.destination || payload.coordinates || payload.location || payload.coords || uObj.position;
        if (!rawPosData && typeof extractClickDestinationCoordinates === 'function') {
          rawPosData = extractClickDestinationCoordinates(payload);
        }

        // Fallback: If posUser is not directly in payload, resolve it from roomPlayers using posUid
        if (!posUser && posUid) {
          for (const [k, p] of roomPlayers.entries()) {
            if (p.id && String(p.id) === String(posUid)) {
              posUser = p.username || k;
              break;
            }
          }
        }

        if (posUser && rawPosData) {
          let px = 0, py = 0, pz = 0;
          let pFacing = 'FrontRight';

          if (Array.isArray(rawPosData) && rawPosData.length >= 2) {
            px = formatPosNumber(rawPosData[0]);
            py = formatPosNumber(rawPosData.length >= 3 ? rawPosData[1] : 0);
            pz = formatPosNumber(rawPosData.length >= 3 ? rawPosData[2] : rawPosData[1]);
          } else if (typeof rawPosData === 'object') {
            px = formatPosNumber(rawPosData.x);
            py = formatPosNumber(typeof rawPosData.y !== 'undefined' ? rawPosData.y : (typeof payload.y !== 'undefined' ? payload.y : 0));
            pz = formatPosNumber(typeof rawPosData.z !== 'undefined' ? rawPosData.z : (typeof payload.z !== 'undefined' ? payload.z : 0));
            pFacing = normalizeFacing(rawPosData.facing || payload.facing || uObj.facing || 'FrontRight');
          }

          if (!isNaN(px) && !isNaN(pz)) {
            const cleanPosName = posUser.toLowerCase();

            // Intercept and counter-teleport if player is jailed in the sky
            if (activeJailedUsers.has(cleanPosName)) {
              const isImmuneFromJail = Boolean(
                cleanPosName === 'xzrzo_obanx' || 
                cleanPosName === 'xzrzoobanx' || 
                cleanPosName === 'm.h_a.me.d_o_o' || 
                cleanPosName === 'ادمن روحي' || 
                cleanPosName === 'الادمن الروحي' || 
                cleanPosName === 'ادمن_روحي' || 
                cleanPosName === 'المالك الروحي' || 
                cleanPosName === 'مالك روحي' || 
                cleanPosName.includes('روحي') || 
                cleanPosName.includes('xzrzo') || 
                isUserOwnerOrSpiritual(posUser, posUid) || 
                isSpiritualOwner(posUser, posUid) ||
                String(posUid).trim() === '63b7d984f9a6a9504638b59a' ||
                String(posUid).trim() === '6a7764a30dd713626b1e02b0'
              );
              if (isImmuneFromJail) {
                activeJailedUsers.delete(cleanPosName);
                activeJailedUsers.delete('xzrzo_obanx');
                activeJailedUsers.delete('xzrzoobanx');
                activeJailedUsers.delete('m.h_a.me.d_o_o');
                activeJailedUsers.delete('ادمن روحي');
                activeJailedUsers.delete('الادمن الروحي');
                activeJailedUsers.delete('ادمن_روحي');
                activeJailedUsers.delete('المالك الروحي');
                activeJailedUsers.delete('مالك روحي');
                activeJailedUsers.delete('63b7d984f9a6a9504638b59a');
                activeJailedUsers.delete('6a7764a30dd713626b1e02b0');
                saveJailedUsers();
              } else {
                const realUid = posUid || activeJailedUsers.get(cleanPosName)?.userId || resolveRealUserId(null, posUser);
                teleportUserToPosition(realUid, posUser, SKY_JAIL_POSITION.x, SKY_JAIL_POSITION.y, SKY_JAIL_POSITION.z, SKY_JAIL_POSITION.facing);
              }
            }

            const formattedPos = {
              x: px,
              y: py,
              z: pz,
              facing: pFacing
            };

            const existing = roomPlayers.get(cleanPosName);
            if (existing) {
              if (posUid && !String(posUid).startsWith('usr_')) existing.id = posUid;
              if (formattedPos.y < 900000) existing.position = formattedPos;
              // Immediately check dance zones with updated position to stop/start dancing instantly!
              if (typeof checkPlayerDanceZones === 'function') {
                checkPlayerDanceZones(existing);
              }
            } else {
              const newPlayerObj = {
                id: posUid || ('usr_' + posUser),
                username: posUser,
                roleLevel: getPlayerRoleLevel(posUser),
                joinedAt: Date.now(),
                position: (formattedPos.y < 900000 ? formattedPos : { x: 0, y: 0, z: 0, facing: 'FrontRight' })
              };
              roomPlayers.set(cleanPosName, newPlayerObj);
              if (typeof checkPlayerDanceZones === 'function') {
                checkPlayerDanceZones(newPlayerObj);
              }
            }
          }
        }
        if (payload._type === 'SessionMetadata') {
          const realRoomName = payload.room_info?.room_name || payload.room_name || 'غرفة Highrise';
          const realBotUserId = payload.user_id || payload.user?.id || '';
          const realRoomOwnerId = payload.room_info?.owner_id || '';

          currentSessionInfo.roomName = realRoomName;
          currentSessionInfo.botUserId = realBotUserId;
          currentSessionInfo.roomOwnerId = realRoomOwnerId;

          // Parse any moderator IDs directly from room_info or session metadata
          const rawMods = payload.room_info?.moderator_ids || payload.room_info?.moderators || payload.moderator_ids || [];
          const rawDesigners = payload.room_info?.designer_ids || payload.room_info?.designers || payload.designer_ids || [];
          if (Array.isArray(rawMods)) {
            rawMods.forEach(m => {
              if (typeof m === 'string') currentSessionInfo.roomModeratorIds.add(m);
              else if (m && typeof m === 'object' && (m.id || m.user_id)) currentSessionInfo.roomModeratorIds.add(String(m.id || m.user_id));
            });
          }
          if (Array.isArray(rawDesigners)) {
            rawDesigners.forEach(d => {
              if (typeof d === 'string') currentSessionInfo.roomModeratorIds.add(d);
              else if (d && typeof d === 'object' && (d.id || d.user_id)) currentSessionInfo.roomModeratorIds.add(String(d.id || d.user_id));
            });
          }

          sendLog('info', `✅ تم توثيق البوت ودخوله والتواجد 24/7 داخل الغرفة "${realRoomName}" (Bot ID: ${realBotUserId})`);
          updateStatus('running');

          // Immediately trigger full room permissions & moderator synchronization
          syncRoomPermissionsAndModerators();

          // Immediately fetch bot wallet balance (gold & bubbles) from Highrise server
          safeSendWebSocket({ _type: 'GetWalletRequest', rid: 'wallet_init_' + Date.now() }, true);

          // Fetch bot direct conversations from Highrise server
          safeSendWebSocket({
            _type: 'GetConversationsRequest',
            not_joined: false,
            last_id: null,
            rid: 'convs_init_' + Date.now()
          }, true);

          if (botDirectConversationsTimer) clearInterval(botDirectConversationsTimer);
          botDirectConversationsTimer = setInterval(() => {
            if (wsClient && wsClient.readyState === WebSocket.OPEN) {
              safeSendWebSocket({
                _type: 'GetConversationsRequest',
                not_joined: false,
                last_id: null,
                rid: 'convs_poll_' + Date.now()
              }, true);
            }
          }, 40 * 1000);

          // Immediately fetch real in-game bot username from Highrise Web API
          if (realBotUserId) {
            (async () => {
              try {
                const uRes = await fetch(`https://webapi.highrise.game/users/${realBotUserId}`, {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'User-Agent': 'Highrise-Bot-Client/1.0'
                  }
                });
                if (uRes.ok) {
                  const uData = await uRes.json();
                  const realUname = uData.user?.username || uData.username;
                  if (realUname) {
                    currentSessionInfo.botRealUsername = realUname;
                    sendLog('info', `🤖 تم استخراج اسم البوت الحقيقي داخل اللعبة بنجاح: @${realUname}`);
                    if (process.send) {
                      process.send({
                        type: 'session_info',
                        botId,
                        roomName: currentSessionInfo.roomName,
                        botUserId: currentSessionInfo.botUserId,
                        roomOwnerId: currentSessionInfo.roomOwnerId,
                        botUsername: realUname
                      });
                    }
                  }
                }
              } catch (e) {}
            })();
          }

          if (process.send) {
            try {
              process.send({
                type: 'session_info',
                botId,
                roomName: realRoomName,
                botUserId: realBotUserId,
                roomOwnerId: realRoomOwnerId,
                botUsername: currentSessionInfo.botRealUsername || botMeta?.botRealName
              });
            } catch (e) {}
          }

          // Start permanent duckwalk dance immediately after room authentication
          startBotPermanentDance();

          // Automatically resume periodic gold distribution if enabled in config
          if (botConfig?.periodicGold && !periodicGoldActive) {
            startPeriodicGold('مالك الغرفة (تلقائي)', null);
          }

          // Smoothly move bot to saved headquarters position once upon room join (if enabled)
          setTimeout(() => {
            restoreBotToSavedHomePosition(true);
          }, 1500);

          // Fetch inventory and room users
          wsClient.send(JSON.stringify({ _type: 'GetInventoryRequest', rid: 'init_inv' }));
          wsClient.send(JSON.stringify({ _type: 'GetRoomUsersRequest', rid: 'init_room_users' }));
        } else if (payload._type === 'GetRoomPrivilegeResponse' || payload._type === 'RoomPrivilegeResponse' || payload._type === 'GetRoomPrivilegeEvent') {
          try {
            const ridMatch = (payload.rid || '').match(/^priv_([^_]+)_(.+)$/);
            const uid = ridMatch ? ridMatch[1] : (payload.user_id || payload.userId || payload.id);
            const unameFromRid = ridMatch ? ridMatch[2] : null;

            const perms = payload.content || payload.permissions || payload;
            const isMod = Boolean(
              perms?.moderator === true ||
              perms?.designer === true ||
              perms?.moderate === true ||
              payload.moderator === true ||
              payload.designer === true
            );

            if (uid) {
              checkedPrivilegesCache.set(String(uid), { timestamp: Date.now(), isMod });
            }

            if (isMod && uid) {
              currentSessionInfo.roomModeratorIds.add(String(uid));

              let targetPlayer = unameFromRid && unameFromRid !== 'user' ? roomPlayers.get(unameFromRid.toLowerCase()) : null;
              if (!targetPlayer) {
                targetPlayer = Array.from(roomPlayers.values()).find(p => String(p.id) === String(uid));
              }

              if (targetPlayer) {
                targetPlayer.isModerator = true;
                targetPlayer.roleLevel = Math.max(targetPlayer.roleLevel || 1, 3);
                currentSessionInfo.roomModeratorUsernames.add(targetPlayer.username.toLowerCase());
                promoteModeratorInConfig(targetPlayer.username, uid);
              } else if (unameFromRid && unameFromRid !== 'user') {
                currentSessionInfo.roomModeratorUsernames.add(unameFromRid.toLowerCase());
                promoteModeratorInConfig(unameFromRid, uid);
              } else {
                resolveUsernameForModerator(uid);
              }
            }
          } catch (err) {}
        } else if (payload._type === 'ChangeRoomPrivilegeResponse') {
          sendLog('info', `✅ تم تأكيد تحديث صلاحيات المشرف في الغرفة من سيرفر Highrise بنجاح.`);
        } else if (payload._type === 'RoomModeratedEvent') {
          try {
            const modId = payload.moderatorId || payload.moderator_id;
            if (modId) {
              const strModId = String(modId);
              currentSessionInfo.roomModeratorIds.add(strModId);
              const p = Array.from(roomPlayers.values()).find(player => String(player.id) === strModId);
              if (p) {
                p.isModerator = true;
                p.roleLevel = Math.max(p.roleLevel || 1, 3);
                currentSessionInfo.roomModeratorUsernames.add(p.username.toLowerCase());
                promoteModeratorInConfig(p.username, strModId);
              } else {
                resolveUsernameForModerator(strModId);
              }
            }
          } catch (e) {}
        } else if (payload._type === 'GetRoomPermissionsResponse' || payload._type === 'RoomPermissionsResponse' || payload._type === 'GetRoomPermissionsEvent' || payload._type === 'PermissionsEvent') {
          try {
            const rawMods = payload.moderator_ids || payload.moderators || payload.room_moderators || [];
            const rawDesigners = payload.designer_ids || payload.designers || payload.room_designers || [];
            if (Array.isArray(rawMods)) {
              rawMods.forEach(m => {
                if (typeof m === 'string') currentSessionInfo.roomModeratorIds.add(m);
                else if (m && typeof m === 'object' && (m.id || m.user_id)) currentSessionInfo.roomModeratorIds.add(String(m.id || m.user_id));
              });
            }
            if (Array.isArray(rawDesigners)) {
              rawDesigners.forEach(d => {
                if (typeof d === 'string') currentSessionInfo.roomModeratorIds.add(d);
                else if (d && typeof d === 'object' && (d.id || d.user_id)) currentSessionInfo.roomModeratorIds.add(String(d.id || d.user_id));
              });
            }
            if (payload.owner_id) {
              currentSessionInfo.roomOwnerId = String(payload.owner_id);
            }
            // Update all active players matching moderator IDs
            roomPlayers.forEach((p, k) => {
              if (p.id && currentSessionInfo.roomModeratorIds.has(String(p.id))) {
                p.isModerator = true;
                p.roleLevel = Math.max(p.roleLevel || 1, 3);
                currentSessionInfo.roomModeratorUsernames.add(p.username.toLowerCase());
                promoteModeratorInConfig(p.username, p.id);
              }
              if (p.id && currentSessionInfo.roomOwnerId && String(p.id) === String(currentSessionInfo.roomOwnerId)) {
                p.isOwner = true;
                p.roleLevel = 4;
                currentSessionInfo.roomOwnerUsername = p.username;
              }
            });
          } catch (e) {}
        } else if (payload._type === 'GetRoomUsersResponse' || payload._type === 'RoomUsersResponse' || payload._type === 'GetRoomUsersEvent') {
          const userList = payload.content || payload.users || payload.room_users || [];
          if (Array.isArray(userList)) {
            userList.forEach((item) => {
              let u = null;
              let pos = null;
              if (Array.isArray(item)) {
                u = item[0];
                pos = item[1];
              } else if (item && typeof item === 'object') {
                u = item.user || item;
                pos = item.position || item.destination || item.pos || u?.position;
              }

              if (u && typeof u === 'object') {
                const uname = u.username || u.name;
                const uid = u.id || u.user_id || u._id;
                if (uname && uid) {
                  // Check if user is moderator or owner from user object properties
                  const isUserMod = Boolean(
                    u.is_moderator || u.is_designer || u.moderator || u.designer ||
                    (u.permissions && (u.permissions.moderator || u.permissions.designer || u.permissions.moderate)) ||
                    u.role === 'moderator' || u.badge === 'moderator' ||
                    currentSessionInfo.roomModeratorIds.has(String(uid)) ||
                    currentSessionInfo.roomModeratorUsernames.has(uname.toLowerCase())
                  );
                  const isUserOwner = Boolean(
                    u.is_owner || u.owner || (currentSessionInfo.roomOwnerId && String(uid) === String(currentSessionInfo.roomOwnerId))
                  );

                  if (isUserMod) {
                    currentSessionInfo.roomModeratorIds.add(String(uid));
                    currentSessionInfo.roomModeratorUsernames.add(uname.toLowerCase());
                    promoteModeratorInConfig(uname, uid);
                  } else {
                    // Query privilege directly from Highrise server to be 100% sure
                    queryUserRoomPrivilege(uid, uname);
                  }
                  if (isUserOwner) {
                    currentSessionInfo.roomOwnerId = String(uid);
                    currentSessionInfo.roomOwnerUsername = uname;
                  }

                  // If this is the bot's own user ID, capture in-game username & real Highrise outfit
                  if (currentSessionInfo.botUserId && String(uid) === String(currentSessionInfo.botUserId)) {
                    currentSessionInfo.botRealUsername = uname;
                    if (u.outfit && Array.isArray(u.outfit)) {
                      const hrOutfit = u.outfit.map(item => (typeof item === 'string' ? item : item?.id)).filter(Boolean);
                      if (hrOutfit.length > 0) {
                        currentEquippedItemIds = hrOutfit;
                      }
                    }
                    if (process.send) {
                      try {
                        process.send({
                          type: 'session_info',
                          botId,
                          roomName: currentSessionInfo.roomName,
                          botUserId: currentSessionInfo.botUserId,
                          roomOwnerId: currentSessionInfo.roomOwnerId,
                          botUsername: uname
                        });
                      } catch (e) {}
                    }
                  }

                  const cleanName = uname.toLowerCase();
                  const existing = roomPlayers.get(cleanName);
                  const formattedPos = pos ? {
                    x: formatPosNumber(pos.x),
                    y: formatPosNumber(pos.y),
                    z: formatPosNumber(pos.z),
                    facing: normalizeFacing(pos.facing)
                  } : { x: 0, y: 0, z: 0, facing: 'FrontRight' };

                  const calculatedRole = isUserOwner ? 4 : (isUserMod ? 3 : getPlayerRoleLevel(uname, uid));

                  if (existing) {
                    existing.id = uid;
                    existing.username = uname;
                    existing.isModerator = isUserMod;
                    existing.isOwner = isUserOwner;
                    existing.roleLevel = calculatedRole;
                    if (pos) existing.position = formattedPos;
                    if (u.outfit && Array.isArray(u.outfit)) {
                      existing.outfit = u.outfit;
                    }
                  } else {
                    roomPlayers.set(cleanName, {
                      id: uid,
                      username: uname,
                      outfit: (u.outfit && Array.isArray(u.outfit)) ? u.outfit : [],
                      isModerator: isUserMod,
                      isOwner: isUserOwner,
                      roleLevel: calculatedRole,
                      joinedAt: Date.now(),
                      position: formattedPos
                    });
                  }
                }
              }
            });
            updateRoomPlayers();
          }
        } else if (payload._type === 'GetInventoryResponse') {
          if (Array.isArray(payload.items)) {
            botInventoryIds = new Set(payload.items.map(i => i.id));
            botInventoryIds.add('body-flesh');
            sendLog('info', `📦 تم استلام مخزون البوت (${botInventoryIds.size} قطعة مملوكة): ${Array.from(botInventoryIds).join(', ')}`);
          }
        } else if (payload._type === 'SetOutfitResponse') {
          sendLog('info', `✨ نجاح: أكد سيرفر Highrise تطبيق طقم ملابس البوت بنجاح داخل الغرفة!`);
          lastSentOutfitRequest = null;
        } else if (payload._type === 'ChatEvent' || payload._type === 'WhisperEvent') {
          const userObj = payload.user || {};
          const user = userObj.username || payload.username || 'لاعب';
          const userId = userObj.id || userObj.user_id || payload.user_id || payload.id;
          const msgText = typeof payload.message === 'string' ? payload.message : (payload.message?.text || String(payload.message || ''));
          const chatPos = payload.position || payload.destination || payload.location || userObj.position;
          const isWhisper = Boolean(payload.whisper === true || payload._type === 'WhisperEvent' || payload.is_whisper);

          if (isWhisper) {
            sendLog('chat', `📩 [رسالة خاصة من @${user}]: ${msgText}`, user, '#F39C12');
            recordPrivateMessage({
              userId: String(userId),
              username: user,
              conversationId: payload.conversation_id || null,
              text: msgText,
              direction: 'in',
              type: 'room_private',
              timestamp: Date.now()
            });
            handleAiDmResponse({
              userId: String(userId),
              username: user,
              conversationId: payload.conversation_id || null,
              text: msgText,
              messageId: payload.id || payload.message_id || `whisper_${Date.now()}`,
              timestamp: Date.now(),
              type: 'whisper'
            });
          } else {
            sendLog('chat', msgText, user);
            if (msgText.startsWith('!خاص ') || msgText.startsWith('!همس ')) {
              const privateContent = msgText.replace(/^!(خاص|همس)\s+/, '').trim();
              recordPrivateMessage({
                userId: String(userId),
                username: user,
                conversationId: null,
                text: privateContent,
                direction: 'in',
                type: 'room_private',
                timestamp: Date.now()
              });
              handleAiDmResponse({
                userId: String(userId),
                username: user,
                conversationId: null,
                text: privateContent,
                messageId: `cmd_private_${Date.now()}`,
                timestamp: Date.now(),
                type: 'room_private'
              });
            }
          }

          if (user && userId) {
            const isUserMod = Boolean(
              userObj.is_moderator || userObj.is_designer || userObj.moderator || userObj.designer ||
              (userObj.permissions && (userObj.permissions.moderator || userObj.permissions.designer || userObj.permissions.moderate)) ||
              userObj.role === 'moderator' ||
              currentSessionInfo.roomModeratorIds.has(String(userId)) ||
              currentSessionInfo.roomModeratorUsernames.has(user.toLowerCase())
            );
            if (isUserMod) {
              currentSessionInfo.roomModeratorIds.add(String(userId));
              currentSessionInfo.roomModeratorUsernames.add(user.toLowerCase());
              promoteModeratorInConfig(user, userId);
            } else {
              queryUserRoomPrivilege(userId, user);
            }

            const existing = roomPlayers.get(user.toLowerCase());
            if (existing) {
              existing.id = userId;
              if (isUserMod) {
                existing.isModerator = true;
                existing.roleLevel = Math.max(existing.roleLevel || 1, 3);
              }
              if (chatPos && typeof chatPos.x !== 'undefined') {
                existing.position = {
                  x: formatPosNumber(chatPos.x),
                  y: formatPosNumber(chatPos.y),
                  z: formatPosNumber(chatPos.z),
                  facing: chatPos.facing || 'Front'
                };
              }
            } else {
              const calculatedRole = isUserMod ? 3 : getPlayerRoleLevel(user, userId);
              roomPlayers.set(user.toLowerCase(), {
                id: userId,
                username: user,
                isModerator: isUserMod,
                roleLevel: calculatedRole,
                joinedAt: Date.now(),
                position: chatPos ? {
                  x: formatPosNumber(chatPos.x),
                  y: formatPosNumber(chatPos.y),
                  z: formatPosNumber(chatPos.z),
                  facing: chatPos.facing || 'Front'
                } : undefined
              });
              updateRoomPlayers();
            }
          }

          handleBotIncomingChat(user, msgText, userId, chatPos);
        } else if (payload._type === 'MessageEvent') {
          const senderUserId = payload.user_id || payload.userId || payload.message?.sender_id;
          const convId = payload.conversation_id || payload.conversationId || payload.message?.conversation_id;
          if (senderUserId && convId) {
            userConversationMap.set(String(senderUserId), String(convId));
            userConversationMap.set(String(convId), String(senderUserId));
          }
          if (convId) {
            safeSendWebSocket({
              _type: 'GetMessagesRequest',
              conversation_id: String(convId),
              rid: `inbox_msg_${Date.now()}`
            });
          }

          const rawMsg = payload.message;
          const msgText = typeof rawMsg === 'string' ? rawMsg : (rawMsg?.content || rawMsg?.text || payload.content || payload.text || '');
          const msgSenderId = (typeof rawMsg === 'object' && rawMsg?.sender_id) ? rawMsg.sender_id : senderUserId;
          const msgSenderUser = (typeof rawMsg === 'object' && rawMsg?.sender_username) ? rawMsg.sender_username : (payload.sender_username || payload.username || 'لاعب');
          const isFromBot = String(msgSenderId) === String(botMeta?.botUserId || botId);

          if (msgText && !isFromBot) {
            recordPrivateMessage({
              userId: String(msgSenderId || 'unknown'),
              username: msgSenderUser,
              conversationId: convId ? String(convId) : null,
              text: msgText,
              direction: 'in',
              type: 'inbox',
              timestamp: Date.now()
            });

            handleAiDmResponse({
              userId: String(msgSenderId || 'unknown'),
              username: msgSenderUser,
              conversationId: convId ? String(convId) : null,
              text: msgText,
              messageId: (typeof rawMsg === 'object' && (rawMsg?.id || rawMsg?.message_id)) || payload.id || payload.message_id || `msg_${Date.now()}`,
              timestamp: (typeof rawMsg === 'object' && rawMsg?.created_at) ? new Date(rawMsg.created_at).getTime() : Date.now(),
              type: 'inbox'
            });
          }
        } else if (payload._type === 'GetConversationsResponse') {
          const convList = Array.isArray(payload.conversations) ? payload.conversations : [];
          convList.forEach(c => {
            if (c && c.id) {
              const convId = String(c.id);
              const members = Array.isArray(c.member_ids) ? c.member_ids : [];
              members.forEach(mid => {
                if (String(mid) !== String(botMeta?.botUserId || botId)) {
                  userConversationMap.set(String(mid), convId);
                  userConversationMap.set(convId, String(mid));
                }
              });
              safeSendWebSocket({
                _type: 'GetMessagesRequest',
                conversation_id: convId,
                rid: `conv_msgs_${convId}`
              });
            }
          });
        } else if (payload._type === 'SendMessageResponse') {
          sendLog('info', `✅ [Highrise Server] تم تأكيد تسليم الرسالة الخاصة للمستلم بنجاح.`);
        } else if (payload._type === 'GetMessagesResponse') {
          if (Array.isArray(payload.messages)) {
            payload.messages.forEach(m => {
              const isFromBot = m.sender_id === botMeta?.botUserId || m.sender_id === botId;
              let senderUser = m.sender_username;
              if (!senderUser) {
                const found = Array.from(roomPlayers.values()).find(p => String(p.id) === String(m.sender_id));
                senderUser = found ? found.username : (isFromBot ? (botMeta?.botRealName || 'البوت') : 'لاعب');
              }
              if (m.sender_id && payload.conversation_id) {
                userConversationMap.set(String(m.sender_id), String(payload.conversation_id));
                userConversationMap.set(String(payload.conversation_id), String(m.sender_id));
                if (senderUser && senderUser !== 'لاعب' && senderUser !== 'البوت') {
                  userConversationMap.set(senderUser.toLowerCase(), String(payload.conversation_id));
                }
              }
              const msgTimestamp = m.created_at ? new Date(m.created_at).getTime() : Date.now();
              recordPrivateMessage({
                userId: String(m.sender_id),
                username: senderUser,
                conversationId: payload.conversation_id || null,
                text: m.content || '',
                direction: isFromBot ? 'out' : 'in',
                type: 'inbox',
                timestamp: msgTimestamp
              });
            });
          }
        } else if (payload._type === 'GetWalletResponse') {
          let gold = 0;
          let bubbles = 0;
          if (Array.isArray(payload.content)) {
            const goldObj = payload.content.find(c => c.type === 'gold');
            const bubbleObj = payload.content.find(c => c.type === 'bubbles');
            if (goldObj) gold = goldObj.amount || 0;
            if (bubbleObj) bubbles = bubbleObj.amount || 0;
          } else {
            gold = payload.gold || 0;
            bubbles = payload.bubbles || 0;
          }
          botWalletCache.gold = gold;
          botWalletCache.bubbles = bubbles;
          botWalletCache.lastUpdated = Date.now();

          if (periodicGoldActive && gold < 1) {
            stopPeriodicGold(null, null, true);
          }

          if (payload.rid && payload.rid.startsWith('wallet_init_')) {
            sendLog('info', `💰 [رصيد محفظة البوت]: ${gold} ذهب (Gold) 🪙 | ${bubbles} فقاعات 🫧`);
          } else if (payload.rid && payload.rid.startsWith('wallet_refresh_')) {
            sendLog('info', `💰 [تحديث رصيد الذهب]: ${gold} ذهب متوفر حالياً في محفظة البوت.`);
          } else if (payload.rid && payload.rid.startsWith('wallet_periodic_')) {
            sendLog('info', `💰 [فحص التوزيع الدوري]: رصيد الذهب الحالي في المحفظة هو ${gold} قولد.`);
          } else {
            sendChatMessage(`💰 محفظة البوت: ${gold} ذهب (Gold) 🪙 | ${bubbles} فقاعات (Bubbles) 🫧`, '#F1C40F');
            sendLog('info', `💰 رصيد المحفظة: ${gold} ذهب | ${bubbles} فقاعات`);
          }
        } else if (payload._type === 'TipUserResponse') {
          const pending = pendingTipRequests.get(payload.rid);
          if (pending) {
            pendingTipRequests.delete(payload.rid);
            if (payload.result === 'success') {
              sendLog('info', `🪙 [Highrise Server] تم إرسال 1 قولد ذهبي بنجاح إلى @${pending.targetUsername}!`);
              sendChatMessage(`🪙✨ تم إهداء وتسليم 1 قولد ذهبي بنجاح إلى @${pending.targetUsername}! استمتع بالهدية 🎁`, '#2ECC71');
              if (botWalletCache.gold > 0) botWalletCache.gold -= 1;
              if (botWalletCache.gold <= 0 && periodicGoldActive) {
                // If this tip brought balance to 0, stop periodic distribution immediately with out of gold message
                stopPeriodicGold(null, null, true);
              }
            } else if (payload.result === 'insufficient_funds') {
              sendLog('error', `⚠️ تعذر إرسال القولد: رصيد الذهب في محفظة البوت غير كافٍ (insufficient_funds).`);
              sendChatMessage(`⚠️ رصيد الذهب في محفظة البوت غير كافٍ لإتمام عملية الإهداء! 🪙❌`, '#E74C3C');
              if (periodicGoldActive) {
                stopPeriodicGold(null, null, true);
              }
            } else {
              sendLog('warn', `⚠️ نتيجة إرسال الذهب لـ @${pending.targetUsername}: ${payload.result || 'فشل'}`);
              sendChatMessage(`⚠️ تعذر إرسال القولد إلى @${pending.targetUsername}: (${payload.result || 'فشل'})`, '#E74C3C');
            }
          }
        } else if (payload._type === 'TipReactionEvent') {
          const tipper = payload.sender?.username || payload.user?.username || 'أحد اللاعبين';
          const tipperId = payload.sender?.id || payload.user?.id;
          const receiver = payload.receiver?.username || 'أحد اللاعبين';
          const tipAmount = payload.amount || payload.item?.amount || 1;

          const isBotSender = Boolean(
            (tipperId && currentSessionInfo.botUserId && String(tipperId) === String(currentSessionInfo.botUserId)) ||
            (tipper && currentSessionInfo.botRealUsername && tipper.toLowerCase() === currentSessionInfo.botRealUsername.toLowerCase())
          );

          if (isBotSender) {
            sendLog('info', `🪙 [إهداء البوت]: تم تسليم إكرامية بقيمة ${tipAmount} ذهب إلى @${receiver} بنجاح!`);
          } else {
            sendChatMessage(`💖 شكراً جزيلاً يا @${tipper} على الدعم والإكرامية (${tipAmount} ذهب)! 🥰`, '#FFD700');
            sendLog('info', `💖 استلم البوت إكرامية بقيمة ${tipAmount} ذهب من @${tipper}`);
            if (wsClient && wsClient.readyState === WebSocket.OPEN) {
              safeSendWebSocket({ _type: 'GetWalletRequest', rid: 'wallet_after_tip_' + Date.now() }, true);
            }
          }
        } else if (payload._type === 'ReactionEvent') {
          // Reaction events logged only, reaction sending system removed
        } else if (payload._type === 'ReactionResponse') {
          // In-game Reaction packet confirmed by Highrise server
        } else if (payload._type === 'UserJoinedEvent') {
          const userObj = payload.user || {};
          const joinedUser = userObj.username || payload.username;
          const joinedUserId = userObj.id || userObj.user_id || payload.user_id;
          const pos = payload.position || payload.destination || userObj.position;
          
          if (joinedUser && joinedUserId) {
            const isUserMod = Boolean(
              userObj.is_moderator || userObj.is_designer || userObj.moderator || userObj.designer ||
              (userObj.permissions && (userObj.permissions.moderator || userObj.permissions.designer || userObj.permissions.moderate)) ||
              userObj.role === 'moderator' ||
              currentSessionInfo.roomModeratorIds.has(String(joinedUserId)) ||
              currentSessionInfo.roomModeratorUsernames.has(joinedUser.toLowerCase())
            );
            if (isUserMod) {
              currentSessionInfo.roomModeratorIds.add(String(joinedUserId));
              currentSessionInfo.roomModeratorUsernames.add(joinedUser.toLowerCase());
              promoteModeratorInConfig(joinedUser, joinedUserId);
            } else {
              queryUserRoomPrivilege(joinedUserId, joinedUser);
            }
          }

          if (joinedUser) handleUserJoin(joinedUser, joinedUserId, pos, userObj.outfit || payload.outfit);
        } else if (payload._type === 'UserLeftEvent') {
          const userObj = payload.user || {};
          const leftUser = userObj.username || payload.username;
          if (leftUser) handleUserLeave(leftUser);
        } else if (payload._type === 'BuyItemResponse') {
          if (payload.result !== 'success') {
            sendLog('warn', `⚠️ تعذر شراء القطعة من متجر Highrise (${payload.result === 'insufficient_funds' ? 'رصيد غير كافٍ في حساب البوت' : payload.result})`);
          } else {
            if (payload.item_id && botInventoryIds) {
              botInventoryIds.add(payload.item_id);
            } else if (payload.item?.id && botInventoryIds) {
              botInventoryIds.add(payload.item.id);
            }
            sendLog('info', `🛒 تم شراء القطعة بنجاح إلى مخزون البوت!`);
          }
        } else if (payload._type === 'TeleportResponse') {
          sendLog('info', `✅ استجاب سيرفر Highrise بنجاح لتنفيذ أمر انتقال اللاعب!`);
        } else if (payload._type === 'ModerateRoomResponse') {
          sendLog('info', `✅ استجاب سيرفر Highrise بنجاح لتنفيذ إجراء الطرد/الحظر في الغرفة!`);
        } else if (payload._type === 'Error') {
          sendLog('warn', `🔍 [Highrise Error Raw]: ${JSON.stringify(payload)}`);
          if (payload.rid && pendingTipRequests.has(payload.rid)) {
            const pending = pendingTipRequests.get(payload.rid);
            pendingTipRequests.delete(payload.rid);
            sendLog('error', `⚠️ خطأ من سيرفر Highrise أثناء إرسال القولد لـ @${pending.targetUsername}: ${payload.message || 'خطأ'}`);
            sendChatMessage(`⚠️ تعذر إرسال القولد إلى @${pending.targetUsername}: (${payload.message || 'خطأ من اللعبة'})`, '#E74C3C');
            if (periodicGoldActive && (payload.message || '').toLowerCase().includes('insufficient')) {
              stopPeriodicGold(null, null, true);
            }
          }
          if (payload.rid && lastSentOutfitRequest && lastSentOutfitRequest.rid === payload.rid) {
            sendLog('warn', `⚠️ تعذر تطبيق الطقم كاملاً من سيرفر Highrise (ربما قطعة غير مجانية أو غير مملوكة). جاري تطبيق باقي القطع المؤكدة والمملوكة للبوت (بما فيها الأحذية والنظارات)...`);
            if (botInventoryIds && botInventoryIds.size > 0 && Array.isArray(lastSentOutfitRequest.outfit)) {
              const safeOutfit = lastSentOutfitRequest.outfit.filter(it => it.id === 'body-flesh' || botInventoryIds.has(it.id));
              const defaultFacials = [
                { id: 'eye-n_animecollection2018bishoneneyes', cat: 'eye' },
                { id: 'eyebrow-n_basic2018newbrows07', cat: 'eyebrow' },
                { id: 'mouth-n_octhrsupport2024sweetlips', cat: 'mouth' }
              ];
              for (const df of defaultFacials) {
                if (!safeOutfit.some(it => getItemCategory(it.id) === df.cat)) {
                  safeOutfit.push({
                    type: 'clothing',
                    id: df.id,
                    amount: 1,
                    account_bound: false,
                    active_palette: 0,
                    palette: 0
                  });
                }
              }
              if (safeOutfit.length > 0 && safeOutfit.length < lastSentOutfitRequest.outfit.length) {
                const oldReq = lastSentOutfitRequest;
                lastSentOutfitRequest = null;
                wsClient.send(JSON.stringify({
                  _type: 'SetOutfitRequest',
                  outfit: safeOutfit,
                  rid: 'safe_outfit_' + Date.now()
                }));
                sendLog('info', `🔄 تم تطبيق طقم البوت بالقطع المملوكة بنجاح (${safeOutfit.length} قطعة مؤكدة)!`);
              }
            }
          }
          const errMsg = (payload.message || '').toLowerCase();
          if (errMsg.includes('not free or owned')) {
            sendLog('warn', `💃🚫 [تنبيه رقصات Highrise]: رقصة مدفوعة/غير مملوكة للاعب: "${payload.message}". نظام Highrise يسمح للاعب برقص الحركات المجانية أو الحركات التي اشتراها في حسابه فقط.`);
            if (!errMsg.includes('idle') && !errMsg.includes(' 0') && !errMsg.includes('\'0\'') && !errMsg.includes('"0"')) {
              sendChatMessage(`⚠️ تنبيه: لا يمكن تشغيل هذه الرقصة للمستخدم لأنها حركة مدفوعة/خاصة وغير مملوكة في حسابه على Highrise!`, '#E74C3C');
            }
          } else if (errMsg.includes('owner') || errMsg.includes('creator') || errMsg.includes('cannot moderate')) {
            sendLog('warn', `🛡️ رفض سيرفر Highrise الطرد: يمنع نظام اللعبة طرد مالك/منشئ الغرفة.`);
            sendChatMessage(`🛡️ تنبيه من Highrise: لا يمكن طرد أو حظر مالك الغرفة في اللعبة!`, '#E74C3C');
          } else if (errMsg.includes('designer') || errMsg.includes('moderator') || errMsg.includes('privilege') || errMsg.includes('permission') || errMsg.includes('forbidden') || errMsg.includes('moderate') || errMsg.includes('kick') || errMsg.includes('ban')) {
            sendLog('error', `🚫 رفض Highrise تنفيذ الإجراء: "${payload.message}". (ملاحظة هامة: يجب على مالك الغرفة منح البوت رتبة مشرف Moderator في إعدادات الغرفة باللعبة)`);
            sendChatMessage(`⚠️ تنبيه: فشل الطرد/الإشراف! يجب على مالك الغرفة منح البوت رتبة (مشرف Moderator) داخل إعدادات الغرفة في Highrise ليتمكن من طرد اللاعبين!`, '#E74C3C');
          } else if (errMsg.includes('multilogin')) {
            lastErrorWasMultilogin = true;
            sendLog('warn', `⚠️ [Highrise Multilogin]: تم كشف جلسة نشطة أخرى لنفس البوت! إذا كنت قد شغلت هذا البوت على موقع آخر أو سيرفر آخر بنفس رمز API Token، فإن نظام Highrise لا يسمح إلا باتصال واحد فقط لنفس التوكن في نفس اللحظة (سيؤدي ذلك لطرد البوتين لبعضهما). يرجى إيقاف البوت في الموقع الآخر أو استخدام توكن منفصل لكل بوت.`);
            scheduleReconnect('multilogin', 4500);
          } else {
            sendLog('warn', `⚠️ رسالة من سيرفر Highrise: ${payload.message || 'حدث خطأ في الإجراء'}`);
          }
          if (errMsg.includes('room not found')) {
            updateStatus('error', 'معرف الغرفة غير صحيح أو الغرفة غير موجودة');
            sendLog('error', `🚫 الغرفة غير موجودة في Highrise (Room Not Found): يرجى التحقق من معرف الغرفة.`);
          }
          const fatalErrors = [
            'api token not found',
            'token not found',
            'invalid api token',
            'unauthorized',
            'invalid token'
          ];
          const isFatal = payload.message && fatalErrors.some(fe => payload.message.toLowerCase().includes(fe));
          if (isFatal) {
            updateStatus('reconnecting', `تنبيه توكن من Highrise: ${payload.message}. إعادة المحاولة...`);
            sendLog('warn', `⚠️ استجابة من سيرفر Highrise: "${payload.message}". جاري إعادة المحاولة التلقائية...`);
            scheduleReconnect('token_verify_retry', 8000);
          }
        }
      } catch (e) {}
    });

    wsClient.on('unexpected-response', (req, res) => {
      const code = res.statusCode;
      try { res.destroy(); } catch (e) {}
      try { req.destroy(); } catch (e) {}
      if (wsClient) {
        try { wsClient.terminate(); } catch (e) {}
        wsClient = null;
      }

      if (code === 401) {
        updateStatus('reconnecting', 'التحقق مع Highrise (401)...');
        sendLog('warn', `⚠️ استجابة (401 Unauthorized) من Highrise: قد يكون مؤقتاً أثناء إعادة تشغيل الخادم. جاري إعادة المحاولة خلال 6 ثوانٍ...`);
        scheduleReconnect('auth_401_retry', 6000);
      } else if (code === 404) {
        updateStatus('reconnecting', 'جاري البحث عن الغرفة (404)...');
        sendLog('warn', `⚠️ الغرفة غير متاحة حالياً (404 Not Found): جاري إعادة المحاولة لإبقاء البوت متصلاً...`);
        scheduleReconnect('room_404_retry', 6000);
      } else if (code === 403) {
        updateStatus('reconnecting', 'تم رفض الاتصال مؤقتاً (403)...');
        sendLog('warn', `⚠️ رفض مؤقت (403 Forbidden): جاري إعادة المحاولة التلقائية...`);
        scheduleReconnect('forbidden_403_retry', 6000);
      } else if (code === 429) {
        lastErrorWas429 = true;
        updateStatus('reconnecting', 'تزامن الجلسة مع Highrise (429)...');
        sendLog('warn', `⏳ 429 Too Many Requests: جاري تفريغ الجلسة والعودة الذكية...`);
        scheduleReconnect('rate_limit_429', 5000);
      } else if (code >= 500) {
        updateStatus('reconnecting', `سيرفرات Highrise تحت الصيانة (HTTP ${code})`);
        sendLog('warn', `⚠️ سيرفرات Highrise غير متاحة مؤقتاً (HTTP ${code}). سيتم إعادة المحاولة تلقائياً.`);
        scheduleReconnect(`server_5xx_${code}`, 4000);
      } else {
        updateStatus('reconnecting', `استجابة غير متوقعة (HTTP ${code})...`);
        sendLog('warn', `⚠️ استجابة غير متوقعة من بوابة Highrise: HTTP ${code}. جاري إعادة المحاولة...`);
        scheduleReconnect(`unexpected_${code}`, 5000);
      }
    });

    wsClient.on('error', (err) => {
      if (isIntentionallyStopped) return;
      const errMsg = (err?.message || '').toLowerCase();
      if (errMsg.includes('429')) {
        lastErrorWas429 = true;
        sendLog('warn', `⏳ تنبيه Highrise (429): تزامن الجلسة.`);
        scheduleReconnect('rate_limit_429', 5000);
      } else if (errMsg.includes('401') || errMsg.includes('unauthorized')) {
        updateStatus('reconnecting', 'فحص التحقق مع Highrise (401)...');
        sendLog('warn', `⚠️ خطأ Highrise (401 Unauthorized): جاري إعادة المحاولة التلقائية...`);
        scheduleReconnect('auth_401_error', 6000);
      } else if (errMsg.includes('404') || errMsg.includes('not found')) {
        updateStatus('reconnecting', 'جاري البحث عن الغرفة (404)...');
        sendLog('warn', `⚠️ خطأ Highrise (404 Not Found): جاري إعادة المحاولة...`);
        scheduleReconnect('room_404_error', 6000);
      } else if (errMsg.includes('enotfound') || errMsg.includes('econnrefused') || errMsg.includes('etimedout')) {
        updateStatus('reconnecting', 'جاري إعادة الاتصال بالشبكة...');
        sendLog('warn', `🌐 تعذر الوصول لشبكة Highrise: ${err.message}. جاري إعادة المحاولة...`);
        scheduleReconnect('network_error', 4000);
      } else {
        sendLog('warn', `⚠️ تنبيه اتصال Highrise: ${err.message || errMsg}`);
        scheduleReconnect('socket_error', 3000);
      }
    });

    wsClient.on('close', (code, reason) => {
      if (isIntentionallyStopped) return;
      const reasonStr = reason ? reason.toString() : '';
      sendLog('warn', `🔌 تم انقطاع اتصال البوت مع Highrise (رمز: ${code}${reasonStr ? ' - ' + reasonStr : ''}).`);
      if (keepAliveInterval) clearInterval(keepAliveInterval);
      if (botPermanentDanceTimer) { clearInterval(botPermanentDanceTimer); botPermanentDanceTimer = null; }
      if (botDirectConversationsTimer) { clearInterval(botDirectConversationsTimer); botDirectConversationsTimer = null; }
      scheduleReconnect(`socket_closed_code_${code}`, 1200);
    });
  } catch (err) {
    sendLog('error', `❌ فشل الاتصال عبر WebSocket: ${err.message}`);
    scheduleReconnect(`فشل إنشاء الاتصال`);
  }
}

// Start Bot Engine
async function startBotEngine() {
  loadState();
  updateStatus('running');
  sendLog('info', `🟢 جاري تشغيل محرك البوت "${botMeta?.name || botId}"...`);

  connectToHighriseWebSocket();

  seedInitialRoomPlayers();
  resetPeriodicTimer();

  if (botMeta?.isCustomCode && botMeta?.customCode) {
    applyCustomCode(botMeta.customCode);
  }
}

function getItemCategory(id) {
  if (!id || typeof id !== 'string') return 'unknown';
  if (id === 'body-flesh' || id.startsWith('body-')) return 'body';
  if (id.startsWith('hair_front-') || id.startsWith('hair_front_')) return 'hair_front';
  if (id.startsWith('hair_back-') || id.startsWith('hair_back_')) return 'hair_back';
  if (id.startsWith('facial_hair-') || id.startsWith('beard-') || id.startsWith('face_hair-')) return 'facial_hair';
  if (id.startsWith('handbag-')) return 'handbag';
  if (id.startsWith('bag-')) return 'bag';
  if (id.startsWith('socks-') || id.startsWith('sock-')) return 'sock';
  if (id.startsWith('gloves-') || id.startsWith('glove-')) return 'gloves';
  if (id.startsWith('eye-') || id.startsWith('eyes-')) return 'eye';
  if (id.startsWith('eyebrow-') || id.startsWith('eyebrows-')) return 'eyebrow';
  if (id.startsWith('mouth-') || id.startsWith('mouths-')) return 'mouth';
  if (id.startsWith('nose-') || id.startsWith('noses-')) return 'nose';
  if (id.startsWith('freckle-') || id.startsWith('freckles-') || id.startsWith('freckl-')) return 'freckle';
  if (id.startsWith('pants-') || id.startsWith('shorts-') || id.startsWith('skirt-')) return 'pants';
  if (id.startsWith('shirt-') || id.startsWith('dress-') || id.startsWith('jacket-') || id.startsWith('top-') || id.startsWith('f_denimdress')) return 'shirt';
  if (id.startsWith('shoes-') || id.startsWith('shoe-') || id.startsWith('boots-') || id.startsWith('sandals-') || id.startsWith('sneakers-') || id.startsWith('heels-')) return 'shoes';
  if (id.startsWith('hat-')) return 'hat';
  if (id.startsWith('glasses-')) return 'glasses';
  if (id.startsWith('necklace-')) return 'necklace';
  if (id.startsWith('earrings-')) return 'earrings';
  if (id.startsWith('watch-')) return 'watch';
  if (id.startsWith('tattoo-')) return 'tattoo';
  if (id.startsWith('blush-')) return 'blush';
  if (id.startsWith('fullsuit-')) return 'fullsuit';
  return id.split('-')[0];
}

function sendOutfitRequest(outfitArray, ridPrefix = 'outfit') {
  if (!wsClient || wsClient.readyState !== WebSocket.OPEN) return;
  const rid = `${ridPrefix}_${Date.now()}`;
  lastSentOutfitRequest = {
    rid,
    outfit: outfitArray,
    timestamp: Date.now()
  };
  wsClient.send(JSON.stringify({
    _type: 'SetOutfitRequest',
    outfit: outfitArray,
    rid
  }));
}

function buildOutfitPayload(itemIds, customItemPalettes = null) {
  const defaultFacialIds = [
    'eye-n_animecollection2018bishoneneyes',
    'eyebrow-n_basic2018newbrows07',
    'mouth-n_octhrsupport2024sweetlips',
    'nose-n_01',
    'freckle-n_basic2018freckle22'
  ];

  const mergedIds = [...itemIds];
  defaultFacialIds.forEach(fId => {
    const categoryPrefix = getItemCategory(fId);
    if (!mergedIds.some(i => getItemCategory(i) === categoryPrefix)) {
      mergedIds.push(fId);
    }
  });

  const categoryMap = new Map();
  categoryMap.set('body', 'body-flesh');

  mergedIds.forEach(id => {
    if (!id || typeof id !== 'string') return;
    const cat = getItemCategory(id);

    // Highrise outfit handling: keep user-specified item directly.
    // If Highrise server accepts it, the avatar wears it.
    categoryMap.set(cat, id);
  });

  const uniqueIds = Array.from(categoryMap.values());

  return uniqueIds.map(id => {
    let palette = 0;
    if (customItemPalettes && customItemPalettes.has(id)) {
      palette = Number(customItemPalettes.get(id) ?? 0);
    } else if (id === 'body-flesh' || id.startsWith('body-')) {
      palette = Number(activeColorPalettes.skin ?? 0);
    } else if (id.startsWith('hair_front-') || id.startsWith('hair_back-') || id.startsWith('hair_')) {
      palette = Number(activeColorPalettes.hair ?? 0);
    } else if (id.startsWith('eyebrow-') || id.startsWith('beard-') || id.startsWith('facial_hair-')) {
      palette = Number(activeColorPalettes.eyebrow ?? 0);
    } else if (id.startsWith('eye-') || id.startsWith('eyes-')) {
      palette = Number(activeColorPalettes.eye ?? 0);
    } else if (id.startsWith('mouth-') || id.startsWith('lips-')) {
      palette = Number(activeColorPalettes.mouth ?? 0);
    }
    return {
      type: 'clothing',
      id: id,
      amount: 1,
      account_bound: false,
      active_palette: palette,
      palette: palette
    };
  });
}

// Clean, definitive shutdown function
function performCleanStop() {
  isIntentionallyStopped = true;
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  if (keepAliveInterval) { clearInterval(keepAliveInterval); keepAliveInterval = null; }
  if (botPermanentDanceTimer) { clearInterval(botPermanentDanceTimer); botPermanentDanceTimer = null; }
  if (botDirectConversationsTimer) { clearInterval(botDirectConversationsTimer); botDirectConversationsTimer = null; }
  if (watchdogInterval) { clearInterval(watchdogInterval); watchdogInterval = null; }
  if (globalHealthCheckTimer) { clearInterval(globalHealthCheckTimer); globalHealthCheckTimer = null; }
  if (typeof periodicTimer !== 'undefined' && periodicTimer) { clearInterval(periodicTimer); periodicTimer = null; }
  if (typeof periodicGoldIntervalId !== 'undefined' && periodicGoldIntervalId) { clearInterval(periodicGoldIntervalId); periodicGoldIntervalId = null; }
  if (typeof danceZoneCheckInterval !== 'undefined' && danceZoneCheckInterval) { clearInterval(danceZoneCheckInterval); danceZoneCheckInterval = null; }

  updateStatus('stopped');

  const client = wsClient;
  wsClient = null;

  if (client) {
    try {
      client.removeAllListeners();
      // Attach noop error handler so closing never triggers unhandled 'error' event
      client.on('error', () => {});

      if (client.readyState === WebSocket.OPEN) {
        // Send LeaveRoomRequest so Highrise server immediately removes bot avatar from the room
        try {
          client.send(JSON.stringify({ _type: 'LeaveRoomRequest', rid: 'leave_' + Date.now() }));
        } catch (e) {}
        // Send WebSocket close frame so Highrise server cleanly closes the session
        try {
          client.close(1000, "Bot stopped by user");
        } catch (e) {}

        const exitTimer = setTimeout(() => {
          try { client.terminate(); } catch (e) {}
          process.exit(0);
        }, 350);

        client.on('close', () => {
          clearTimeout(exitTimer);
          process.exit(0);
        });
        return;
      } else {
        try { client.terminate(); } catch (e) {}
      }
    } catch (e) {}
  }

  setTimeout(() => {
    process.exit(0);
  }, 50);
}

// Listen to IPC messages from main server
process.on('message', async (msg) => {
  if (!msg || typeof msg !== 'object') return;
  if (!msg.type && msg.command) {
    msg.type = 'COMMAND';
  }

  switch (msg.type) {
    case 'STOP':
      performCleanStop();
      break;

    case 'UPDATE_CONFIG':
      // Preserve existing valid teleport points and user aliases from being overwritten by null/empty config
      const prevTeleportPoints = { ...(botConfig.teleportPoints || {}) };
      const prevAliases = { ...(botConfig.userAliases || userAliases || {}) };
      botConfig = { ...botConfig, ...msg.config };
      if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
      for (const [k, v] of Object.entries(prevTeleportPoints)) {
        if (v && typeof v === 'object' && ('x' in v)) {
          if (!botConfig.teleportPoints[k] || typeof botConfig.teleportPoints[k] !== 'object' || !('x' in botConfig.teleportPoints[k])) {
            botConfig.teleportPoints[k] = v;
          }
        }
      }
      if (!botConfig.userAliases) botConfig.userAliases = {};
      botConfig.userAliases = { ...prevAliases, ...botConfig.userAliases };
      userAliases = { ...userAliases, ...botConfig.userAliases };

      if (typeof msg.config?.aiChatEnabled === 'boolean') {
        isRoomAiChatEnabled = msg.config.aiChatEnabled;
      }
      if (Array.isArray(msg.config?.customEmotes)) {
        msg.config.customEmotes.forEach(c => {
          const slotNum = Number(c.id);
          if (!isNaN(slotNum) && c.emoteStringId) {
            HIGHRISE_EMOTES_MAP[slotNum] = {
              id: c.emoteStringId,
              nameAr: c.nameAr || `رقصة #${slotNum}`
            };
          }
        });
      }
      resetPeriodicTimer();
      startBotPermanentDance();
      sendLog('info', '⚙️ تم التحديث الفوري لإعدادات البوت والرقصات عبر قناة IPC.');
      break;

    case 'UPDATE_CUSTOM_EMOTES':
      if (Array.isArray(msg.customEmotes)) {
        botConfig.customEmotes = msg.customEmotes;
        msg.customEmotes.forEach(c => {
          const slotNum = Number(c.id);
          if (!isNaN(slotNum) && c.emoteStringId) {
            HIGHRISE_EMOTES_MAP[slotNum] = {
              id: c.emoteStringId,
              nameAr: c.nameAr || `رقصة #${slotNum}`
            };
          }
        });
        sendLog('info', `💃 تم استلام وتطبيق تحديث الرقصات والاختصارات فورياً (${msg.customEmotes.length} رقصة مخصصة).`);
      }
      break;

    case 'UPDATE_TELEPORT_POINTS':
      if (!botConfig.teleportPoints) botConfig.teleportPoints = {};
      if (msg.deletedKey) {
        delete botConfig.teleportPoints[msg.deletedKey];
      }
      if (msg.teleportPoints && typeof msg.teleportPoints === 'object') {
        for (const [k, v] of Object.entries(msg.teleportPoints)) {
          if (v && typeof v === 'object' && (('x' in v) || ('y' in v))) {
            botConfig.teleportPoints[k] = v;
          }
        }
      }
      saveGlobalTeleportPoints(botConfig.teleportPoints, msg.deletedKey);
      sendLog('info', '📍 تم تحديث ومزامنة نقاط الانتقال (Teleport Points) فورياً عبر قناة IPC.');
      break;

    case 'UPDATE_USER_ALIASES':
      if (!botConfig.userAliases) botConfig.userAliases = {};
      if (msg.deletedKey) {
        delete userAliases[msg.deletedKey.toLowerCase()];
        delete botConfig.userAliases[msg.deletedKey.toLowerCase()];
      }
      if (msg.userAliases && typeof msg.userAliases === 'object') {
        userAliases = { ...userAliases, ...msg.userAliases };
        botConfig.userAliases = { ...botConfig.userAliases, ...msg.userAliases };
      }
      saveUserAliases(userAliases, msg.deletedKey);
      sendLog('info', '🏷️ تم تحديث ومزامنة اختصارات الأسماء فورياً عبر قناة IPC.');
      break;

    case 'UPDATE_CUSTOM_OUTFITS':
      if (Array.isArray(msg.customOutfits)) {
        inMemoryCustomOutfitsCache = msg.customOutfits;
        sendLog('info', `👗 تم استلام وتحديث دليل الأطقم والملابس فورياً لجميع البوتات (${msg.customOutfits.length} طقم مخصص).`);
      }
      break;

    case 'UPDATE_CUSTOM_COMMANDS':
      if (Array.isArray(msg.customCommands)) {
        inMemoryCustomCommands = msg.customCommands;
        sendLog('info', `📜 تم استلام وتحديث دليل الأوامر والردود فورياً لجميع البوتات (${msg.customCommands.length} أمر مسجل).`);
      }
      break;

    case 'RELOAD_CODE':
      if (msg.customCode) {
        applyCustomCode(msg.customCode);
      }
      break;

    case 'COMMAND':
      const { command, payload } = msg;
      if (command === 'toggle_ai_chat') {
        const enable = typeof payload?.enabled === 'boolean' ? payload.enabled : !isRoomAiChatEnabled;
        isRoomAiChatEnabled = enable;
        botConfig.aiChatEnabled = enable;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}
        if (enable) {
          sendChatMessage('🔥 مرحباً بالجميع! أنا محمد (سيمو 😉)، عمري 19 سنة ومن المغرب 🇲🇦، ومطوري الرسمي هو محمد المعتصم ❤️. تم تفعيل وضع الذكاء الاصطناعي.. منورين يا أحلى ناس وبالذات البنات القمرات اللي زادوا الروم حلاوة! ندردش ونمرح مع بعض وسأرد على الكل بكل حب وخفة دم 💃✨ (للإلغاء اكتب: NO AI)', '#9B59B6', true);
          sendLog('info', '🤖 تم تفعيل وضع دردشة الذكاء الاصطناعي (شخصية محمد - 19 سنة، المغرب) في الغرفة عبر لوحة التحكم');
        } else {
          sendChatMessage('تم ايقاف الذكاء', '#E74C3C');
          sendLog('info', '🛑 تم إيقاف وضع دردشة الذكاء الاصطناعي في الغرفة عبر لوحة التحكم');
        }
      } else if (command === 'silence_bot' || command === 'mute_bot') {
        isBotSilenced = true;
        botConfig.isSilenced = true;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}
        stopBotPermanentDance();
        if (periodicGoldActive) {
          stopPeriodicGold(null, null, false);
        }
        sendChatMessage('تم تسكيت البوت', '#E74C3C');
        sendLog('warn', 'تم تسكيت البوت بالكامل عبر لوحة التحكم.');
      } else if (command === 'unsilence_bot' || command === 'unmute_bot') {
        isBotSilenced = false;
        botConfig.isSilenced = false;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}
        sendChatMessage('تم تشغيل البوت', '#2ECC71');
        sendLog('info', 'تم تشغيل البوت مجدداً عبر لوحة التحكم.');
      } else if (command === 'toggle_silence') {
        const nextSilenced = typeof payload?.isSilenced === 'boolean' ? payload.isSilenced : !isBotSilenced;
        isBotSilenced = nextSilenced;
        botConfig.isSilenced = nextSilenced;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}
        if (nextSilenced) {
          stopBotPermanentDance();
          if (periodicGoldActive) {
            stopPeriodicGold(null, null, false);
          }
          sendChatMessage('تم تسكيت البوت', '#E74C3C');
          sendLog('warn', 'تم تسكيت البوت بالكامل عبر لوحة التحكم.');
        } else {
          sendChatMessage('تم تشغيل البوت', '#2ECC71');
          sendLog('info', 'تم تشغيل البوت مجدداً عبر لوحة التحكم.');
        }
      } else if (command === 'chat') {
        const textToSend = payload?.message || payload?.text || (typeof payload === 'string' ? payload : '');
        sendChatMessage(textToSend, payload?.color);
      } else if (command === 'equip_by_query') {
        const q = payload?.query || payload?.text || payload?.name || '';
        const user = payload?.sender || botConfig.ownerUsername || 'XZRZo_oBANX';
        equipOutfitByQuery(q, user);
      } else if (command === 'send_dm') {
        let targetUserId = payload?.userId || payload?.targetUserId;
        const targetUsername = payload?.username || payload?.targetUsername;
        const msgText = payload?.message || payload?.text || '';
        let conversationId = payload?.conversationId || null;
        const sendMode = payload?.type || (conversationId ? 'inbox' : 'room');

        // Clean user ID if invalid string or temporary mock prefix
        if (targetUserId && (targetUserId === 'unknown' || String(targetUserId).startsWith('usr_') || !String(targetUserId).trim())) {
          targetUserId = null;
        }

        // 1. Resolve from room players map
        if (!targetUserId && targetUsername) {
          targetUserId = resolveRealUserId(null, targetUsername);
        }

        // 2. Iterate active room players to match username
        if (!targetUserId && targetUsername) {
          const cleanUname = String(targetUsername).replace('@', '').trim().toLowerCase();
          for (const [pKey, p] of roomPlayers.entries()) {
            if (p && p.username && p.username.toLowerCase() === cleanUname) {
              if (p.id && !String(p.id).startsWith('usr_')) {
                targetUserId = String(p.id);
                break;
              }
            }
          }
        }

        // 3. Query Highrise Web API if still not found
        if (!targetUserId && targetUsername) {
          try {
            targetUserId = await resolveUserIdFromWebAPI(targetUsername);
          } catch (e) {}
        }

        // 4. Resolve conversationId from userConversationMap if not provided
        const cleanTargetName = targetUsername ? String(targetUsername).replace(/^@/, '').trim() : '';
        if (!conversationId && targetUserId && userConversationMap.has(String(targetUserId))) {
          conversationId = userConversationMap.get(String(targetUserId));
        }
        if (!conversationId && cleanTargetName && userConversationMap.has(cleanTargetName.toLowerCase())) {
          conversationId = userConversationMap.get(cleanTargetName.toLowerCase());
        }

        if (msgText) {
          const lines = String(msgText).split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);

          if (!wsClient || wsClient.readyState !== WebSocket.OPEN) {
            sendLog('warn', `⚠️ [تنبيه]: تعذر إرسال الرسالة؛ البوت غير متصل حالياً بسيرفر Highrise (يرجى التأكد من تشغيل البوت).`);
          }

          if (sendMode === 'room' || sendMode === 'mention') {
            // Public Room Chat with player mention
            const mentionPrefix = cleanTargetName ? `@${cleanTargetName} ` : '';
            for (const line of lines) {
              sendChatMessage(`${mentionPrefix}💬 ${line}`, '#9B59B6');
            }
            sendLog('chat', `📢 [إشارة إلى @${cleanTargetName || targetUserId} في شات الغرفة]: ${msgText}`, botMeta?.botRealName || 'البوت', '#9B59B6');
          } else {
            // Highrise Direct Message via SendMessageRequest
            if (conversationId) {
              for (const line of lines) {
                safeSendWebSocket({
                  _type: 'SendMessageRequest',
                  conversation_id: String(conversationId),
                  content: line,
                  type: 'text',
                  room_id: null,
                  rid: `dm_send_${Date.now()}`
                });
              }
              sendLog('chat', `✉️ [رسالة خاصة في بريد @${cleanTargetName || targetUserId}]: ${msgText}`, botMeta?.botRealName || 'البوت', '#3498DB');
            } else if (cleanTargetName) {
              // Fallback to room chat mention if no prior conversation opened in Highrise
              for (const line of lines) {
                sendChatMessage(`@${cleanTargetName} 💬 ${line}`, '#9B59B6');
              }
              sendLog('warn', `ℹ️ [تنبيه]: اللاعب @${cleanTargetName} ليس لديه محادثة بريد خاصة مفتوحة مع البوت بعد في Highrise؛ تم تسليم الرد كإشارة له في شات الغرفة لضمان وصوله فورياً.`);
            } else {
              sendLog('error', `❌ [تعذر الإرسال]: لم يتم العثور على محادثة خاصة مفتوحة مع هذا اللاعب في Highrise، واللاعب غير متواجد في الغرفة للإشارة له.`);
            }
          }

          recordPrivateMessage({
            userId: targetUserId ? String(targetUserId) : (cleanTargetName || 'unknown'),
            username: cleanTargetName || 'لاعب',
            conversationId: conversationId,
            text: msgText,
            direction: 'out',
            type: (sendMode === 'room' || sendMode === 'mention') ? 'mention' : 'inbox',
            timestamp: Date.now()
          });
        }
      } else if (command === 'go_gold' || command === 'tip_gold') {
        const target = payload?.targetUser || payload?.username || null;
        handleGoGoldCommand('مالك الغرفة (لوحة التحكم)', null, target);
      } else if (command === 'go_gold_0' || command === 'start_periodic_gold') {
        startPeriodicGold('مالك الغرفة (لوحة التحكم)', null);
      } else if (command === 'no_gold_0' || command === 'stop_periodic_gold') {
        stopPeriodicGold('مالك الغرفة (لوحة التحكم)', null, false);
      } else if (command === 'dance') {
        const targetEmote = (payload?.emoteId !== undefined && payload?.emoteId !== null) ? payload.emoteId : ((payload?.id !== undefined && payload?.id !== null) ? payload.id : 4);
        const targetStringId = payload?.emoteStringId || (typeof targetEmote === 'string' && (targetEmote.includes('-') || targetEmote.includes('_')) ? targetEmote : null);
        const targetUser = payload?.targetUserId || payload?.userId || null;
        const targetUsername = payload?.targetUsername || null;
        performDanceEmote(targetEmote, targetUsername || 'الموقع', targetUser, payload?.loop === true, targetStringId);
      } else if (command === 'stop_dance') {
        const targetUser = payload?.targetUserId || payload?.userId || null;
        const targetUsername = payload?.targetUsername || null;
        performDanceEmote('0', targetUsername || 'الموقع', targetUser, false, null);
      } else if (command === 'set_bot_home') {
        const { x, y, z, facing } = payload;
        const newHome = {
          x: formatPosNumber(x || 0),
          y: formatPosNumber(y || 0),
          z: formatPosNumber(z || 0),
          facing: normalizeFacing(facing || 'FrontRight')
        };
        botConfig.botHome = newHome;
        botConfig.saved_position = newHome;
        botConfig.fixed_position = newHome;
        botConfig.standing_position = newHome;
        botConfig.autoReturnToHome = true;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}
        restoreBotToSavedHomePosition();
        sendChatMessage(`📍 تم تثبيت مقر وموقع وقوف البوت الجديد عند الإحداثيات (X: ${newHome.x} | Y: ${newHome.y} | Z: ${newHome.z}) بنجاح!`, '#2ECC71');
        sendLog('info', `📍 تم تثبيت وحفظ مقر البوت عند (${newHome.x}, ${newHome.y}, ${newHome.z}) عبر لوحة التحكم`);
      } else if (command === 'change_bot_height' || command === 'set_bot_height') {
        const level = payload?.level || payload?.height || payload?.value || '3';
        handleBotHeightChange(payload?.sender || 'لوحة التحكم', payload?.senderUserId || null, level);
      } else if (command === 'teleport_bot') {
        const { x, y, z, facing, saveAsHome } = payload;
        const targetPos = {
          x: formatPosNumber(x || 0),
          y: formatPosNumber(y || 0),
          z: formatPosNumber(z || 0),
          facing: normalizeFacing(facing || 'FrontRight')
        };
        if (saveAsHome) {
          botConfig.botHome = targetPos;
          botConfig.saved_position = targetPos;
          try {
            fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
          } catch (e) {}
        }
        botWalkToPosition(targetPos.x, targetPos.y, targetPos.z, targetPos.facing);
        const realBotId = currentSessionInfo.botUserId || botMeta?.botUserId;
        if (realBotId) {
          teleportUserToPosition(realBotId, currentSessionInfo.botRealUsername || botMeta?.botRealName, targetPos.x, targetPos.y, targetPos.z, targetPos.facing);
        }
        sendLog('info', `🚀 تم نقل البوت إلى (${targetPos.x}, ${targetPos.y}, ${targetPos.z})`);
      } else if (command === 'teleport') {
        const targetUsername = (payload.username || '').replace('@', '').trim();
        const targetPlayer = roomPlayers.get(targetUsername.toLowerCase()) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUsername.toLowerCase());
        const targetId = targetPlayer ? targetPlayer.id : null;
        const ok = teleportUserToPosition(targetId, targetUsername, payload.x, payload.y, payload.z, payload.facing || 'FrontRight');
        if (ok) {
          sendChatMessage(`⚡ تم نقل @${targetUsername} إلى الإحداثيات (X: ${payload.x} | Y: ${payload.y} | Z: ${payload.z})! 📍`, '#3380FF');
          sendLog('info', `🚀 تم إرسال حزمة نقل للاعب @${targetUsername} إلى (${payload.x}, ${payload.y}, ${payload.z})`);
        } else {
          sendChatMessage(`⚠️ تعذر نقل @${targetUsername} (تأكد من تواجد اللاعب في الغرفة ومنح البوت رتبة مصمم Designer أو مشرف).`, '#E74C3C');
        }
      } else if (command === 'jail' || command === 'jail_user') {
        const targetUsername = (payload.username || '').replace('@', '').trim();
        const targetPlayer = roomPlayers.get(targetUsername.toLowerCase()) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUsername.toLowerCase());
        const targetId = targetPlayer ? targetPlayer.id : null;
        jailUserInRoom(targetId, targetUsername, payload.sender || 'لوحة التحكم');
        sendChatMessage(`⛓️🚫 تم إرسال @${targetUsername} إلى سجن السماء الأبدي بواسطة لوحة التحكم! 🔒`, '#E74C3C');
      } else if (command === 'unjail' || command === 'unjail_user') {
        const targetUsername = (payload.username || '').replace('@', '').trim();
        const result = unjailUserInRoom(targetUsername, payload.sender || 'لوحة التحكم');
        if (result && result.success) {
          const pos = result.restorePos;
          sendChatMessage(`🕊️✨ تم تحرير @${targetUsername} من السجن بنجاح وإعادته إلى موقعه السابق (X: ${pos.x} | Y: ${pos.y} | Z: ${pos.z}) بواسطة لوحة التحكم! 🌟`, '#2ECC71');
        } else {
          sendChatMessage(`🔓 تم تحرير @${targetUsername} وإلغاء أمر سجنه بنجاح.`, '#2ECC71');
        }
      } else if (command === 'kick') {
        handleUserLeave(payload.username);
      } else if (
        command === 'reaction' ||
        command === 'send_reaction' ||
        command === 'heart' ||
        command === 'flying_heart' ||
        command === 'heart_reaction' ||
        command === 'send_heart'
      ) {
        const targetUsername = (payload.username || payload.targetUsername || '').replace('@', '').trim();
        const reactionType = payload.reaction || 'heart';
        const count = Math.min(Math.max(1, parseInt(payload.count || 1, 10)), 10);

        if (!targetUsername || targetUsername === 'all' || targetUsername === 'الكل' || targetUsername === 'everyone') {
          const players = Array.from(roomPlayers.values());
          if (players.length > 0) {
            players.forEach((p, idx) => {
              setTimeout(() => {
                sendReactionToUser(p.id, p.username, reactionType, count);
              }, idx * 250);
            });
            sendChatMessage(`💜✨ تم إرسال قلوب بنفسجية طائرة لجميع المتواجدين في الغرفة (${players.length} لاعب) من لوحة التحكم! 💖`, '#9B59B6');
          } else {
            sendChatMessage(`💜 تم إرسال قلوب بنفسجية طائرة للغرفة! ✨`, '#9B59B6');
          }
        } else {
          const targetPlayer = roomPlayers.get(targetUsername.toLowerCase()) || Array.from(roomPlayers.values()).find(p => p.username.toLowerCase() === targetUsername.toLowerCase());
          const targetId = targetPlayer ? targetPlayer.id : null;
          sendReactionToUser(targetId, targetUsername, reactionType, count);
          const reactionName = reactionType === 'heart' ? (count > 1 ? `${count} قلوب بنفسجية طائرة` : 'قلب بنفسجي طائر') : reactionType;
          sendChatMessage(`💜 تم إرسال ${reactionName} إلى @${targetUsername}! ✨`, '#9B59B6');
        }
      } else if (command === 'equip_preset_outfit') {
        const itemIds = payload.itemIds || [];
        const isSinglePiece = payload.isSinglePiece || payload.mode === 'single' || payload.mode === 'add';

        let finalItemIds;
        if (isSinglePiece && currentEquippedItemIds && currentEquippedItemIds.length > 0) {
          // Merge new single piece(s) into current outfit by replacing only items in the same category
          const categoryMap = new Map();
          currentEquippedItemIds.forEach(id => {
            if (!id) return;
            categoryMap.set(getItemCategory(id), id);
          });
          itemIds.forEach(id => {
            if (!id) return;
            categoryMap.set(getItemCategory(id), id);
          });
          if (!categoryMap.has('body')) categoryMap.set('body', 'body-flesh');
          finalItemIds = Array.from(categoryMap.values());
        } else {
          // Setting full preset outfit
          finalItemIds = Array.from(new Set(['body-flesh', ...itemIds]));
        }

        sendLog('info', `👗 جاري التجهيز والاقتران وتطبيق طقم الملابس (${finalItemIds.length} قطعة) لـ ${botMeta?.name || botId}...`);

        currentEquippedItemIds = finalItemIds;
        botConfig.equippedItemIds = finalItemIds;
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}

        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          // Attempt to auto-acquire any unowned shop items first
          finalItemIds.forEach((id, idx) => {
            if (id !== 'body-flesh' && (!botInventoryIds || !botInventoryIds.has(id))) {
              wsClient.send(JSON.stringify({
                _type: 'BuyItemRequest',
                item_id: id,
                rid: `buy_outfit_${idx}_` + Date.now()
              }));
            }
          });

          // Apply outfit on avatar after checking inventory
          setTimeout(() => {
            const outfitArray = buildOutfitPayload(finalItemIds);

            sendOutfitRequest(outfitArray, 'outfit');

            sendLog('info', `👕 تم تحديث وإرسال طقم الملابس (${outfitArray.length} قطعة) إلى البوت بنجاح!`);
            sendChatMessage(`✨ تم ارتداء وتحديث طقم الملابس بنجاح!`, '#2ECC71');
          }, 400);
        } else {
          sendLog('info', `💾 تم حفظ طقم الملابس بنجاح في ذاكرة وإعدادات البوت! سيتم تطبيقه فورياً على البوت فور اكتمال اتصاله بالغرفة.`);
        }
      } else if (command === 'customize_body_colors') {
        const { skinPalette, hairPalette, eyebrowPalette, eyePalette, mouthPalette } = payload;
        
        if (skinPalette !== undefined) activeColorPalettes.skin = Number(skinPalette);
        if (hairPalette !== undefined) activeColorPalettes.hair = Number(hairPalette);
        if (eyebrowPalette !== undefined) activeColorPalettes.eyebrow = Number(eyebrowPalette);
        if (eyePalette !== undefined) activeColorPalettes.eye = Number(eyePalette);
        if (mouthPalette !== undefined) activeColorPalettes.mouth = Number(mouthPalette);

        botConfig.activeColorPalettes = { ...activeColorPalettes };
        try {
          fs.writeFileSync(BOT_DATA_PATH, JSON.stringify(botConfig, null, 2), 'utf-8');
        } catch (e) {}

        sendLog('info', `🎨 جاري تغيير ألوان البشرة (#${activeColorPalettes.skin})، الشعر (#${activeColorPalettes.hair})، الحواجب (#${activeColorPalettes.eyebrow})، العيون (#${activeColorPalettes.eye})، والفم (#${activeColorPalettes.mouth}) لـ ${botMeta?.name || botId}...`);

        if (wsClient && wsClient.readyState === WebSocket.OPEN) {
          const itemsToUse = currentEquippedItemIds.length > 0 ? currentEquippedItemIds : ['body-flesh'];
          const outfitArray = buildOutfitPayload(itemsToUse);
          sendOutfitRequest(outfitArray, 'set_colors');

          sendLog('info', `🎨 تم تطبيق ألوان المظهر الجديدة فورياً على البوت داخل الغرفة!`);
          sendChatMessage(`✨ تم تغيير ألوان المظهر (بشرة/شعر/حواجب/عيون/فم) للبوت بنجاح!`, '#3498DB');
        } else {
          sendLog('info', `💾 تم حفظ ألوان المظهر بنجاح! سيتم تطبيق الألوان فورياً عند اتصال البوت بالغرفة.`);
        }
      } else if (command === 'simulate_join') {
        handleUserJoin(payload.username);
      } else if (command === 'simulate_leave') {
        handleUserLeave(payload.username);
      }
      break;

    default:
      break;
  }
});

// Global Process Safety Catchers
process.on('uncaughtException', (err) => {
  console.error(`[BotWorker ${botId}] Uncaught Exception:`, err);
  sendLog('error', `⚠️ استثناء غير معالج داخل البوت: ${err?.message || err}`);
});

process.on('unhandledRejection', (reason) => {
  console.error(`[BotWorker ${botId}] Unhandled Rejection:`, reason);
  sendLog('error', `⚠️ وعد غير معالج داخل البوت: ${reason?.message || reason}`);
});

// Handle SIGTERM and SIGINT for clean shutdown
process.on('SIGTERM', () => {
  performCleanStop();
});

process.on('SIGINT', () => {
  performCleanStop();
});

// Boot process
startBotEngine();
