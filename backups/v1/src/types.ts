export type BotStatus = 'running' | 'stopped' | 'error' | 'reconnecting';

export type RoleLevel = 5 | 4 | 3 | 2 | 1;

export interface WelcomeConfig {
  enabled: boolean;
  delay: number; // in seconds
  messages: string[];
  color: string; // Hex color code e.g. #FF5733
  targeted: Record<string, string>; // username -> custom welcome message
}

export interface GoodbyeConfig {
  enabled: boolean;
  messages: string[];
  color: string; // Hex color code
}

export interface PeriodicConfig {
  enabled: boolean;
  intervalMinutes: number; // minutes, default 4
  messages: string[];
  color: string; // Hex color code
}

export interface VIPBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

export interface SecurityConfig {
  autoKickList: string[];
  vipFloorEnabled: boolean;
  vipBounds: VIPBounds;
  pullTargetCoord: Coordinates;
}

export interface RolesConfig {
  spiritualOwnerUsername?: string; // المالك الروحي (Level 5)
  spiritualOwners?: string[];      // الملاك الروحيون الرسميون (Level 5)
  ownerUsername: string;           // مالك الغرفة (Level 4)
  admins: string[];                // مشرفين الغرفة (Level 3)
  vips: string[];                  // أعضاء VIP (Level 2)
}

export interface PositionCoordinates {
  x: number;
  y: number;
  z: number;
  facing?: string;
}

export interface CustomEmoteMapping {
  id: number;
  emoteStringId: string;
  url?: string;
  nameAr: string;
  nameEn?: string;
  triggerWord?: string;
  category?: 'dance' | 'pose' | 'expression' | 'action' | 'targeted';
  isTargeted?: boolean;
  createdAt?: number;
  createdBy?: string;
}

export interface EmoteLimitConfig {
  enabled: boolean;
  maxLimit: number;
  limitMessage: string;
}

export interface BotPermanentDanceConfig {
  enabled: boolean;
  emoteStringId: string;
  emoteNumber?: number;
  intervalSeconds?: number;
}

export interface DanceZone {
  id: number | string;
  x: number;
  y: number;
  z: number;
  radius?: number;
  setBy?: string;
  createdAt?: number;
}

export interface UserAlias {
  username: string;
  alias: string;
  setBy?: string;
  updatedAt?: number;
}

export interface BotConfig {
  welcome: WelcomeConfig;
  goodbye: GoodbyeConfig;
  periodic: PeriodicConfig;
  security: SecurityConfig;
  roles: RolesConfig;
  currentEmote: number;
  isEmoteLooping: boolean;
  customEmotes?: CustomEmoteMapping[];
  emoteLimit?: EmoteLimitConfig;
  botPermanentDance?: BotPermanentDanceConfig;
  equippedItemIds?: string[];
  activeColorPalettes?: {
    skin: number;
    hair: number;
    eyebrow: number;
    eye?: number;
    mouth?: number;
  };
  botHome?: PositionCoordinates;
  saved_position?: PositionCoordinates;
  autoReturnToHome?: boolean;
  autoDanceOnJoin?: boolean;
  zeroGravityEnabled?: boolean;
  aiChatEnabled?: boolean;
  isSilenced?: boolean;
  danceZones?: Record<string, DanceZone>;
  userAliases?: Record<string, UserAlias>;
  multiBotCoexistence?: MultiBotCoexistenceConfig;
  teleportPoints?: {
    down?: PositionCoordinates;
    up?: PositionCoordinates;
    up2?: PositionCoordinates;
    vip?: PositionCoordinates;
    jail?: PositionCoordinates;
    [key: string]: PositionCoordinates | undefined;
  };
}

export interface MultiBotCoexistenceConfig {
  enabled: boolean;
  sideBySideOffset: number;
  ignoreOtherBotsChat: boolean;
  suppressWelcomeForBots: boolean;
  preventBotOnBotEmotes: boolean;
  customBotUsernames?: string[];
}

export interface Bot {
  id: string;
  name: string;
  botRealName: string;
  apiToken: string;
  roomId: string;
  roomName?: string;
  inviteId: string;
  status: BotStatus;
  createdAt: number;
  isCustomCode: boolean;
  customCode: string;
  lastError?: string;
  uptime?: number;
  botUserId?: string;
  roomOwnerId?: string;
  pingMs?: number;
  commandsProcessed?: number;
}

export interface BotLog {
  id: string;
  botId: string;
  type: 'info' | 'warn' | 'error' | 'chat' | 'join' | 'leave' | 'command';
  message: string;
  timestamp: number;
  sender?: string;
  color?: string;
}

export interface RoomPlayer {
  id: string;
  username: string;
  roleLevel: RoleLevel;
  position: Coordinates;
  facing: string;
  joinedAt: number;
}

export interface BotSupervisionMetrics {
  botId: string;
  status: 'running' | 'stopped' | 'error' | 'reconnecting';
  health: 'HEALTHY' | 'HEALING' | 'DISCONNECTED';
  pingMs: number;
  uptimeSeconds: number;
  reconnectCount: number;
  commandsProcessed: number;
  lastPongTime: number;
  isOutfitModeActive: boolean;
}

export interface EmoteInfo {
  id: number;
  name: string;
  nameAr: string;
  category: 'dance' | 'pose' | 'expression' | 'action' | 'targeted';
  stringId?: string;
  isTargeted?: boolean;
}

export interface SystemBackupData {
  version: number;
  exportedAt: number;
  bots: Bot[];
  configs: Record<string, BotConfig>;
  customOutfits: any[];
}

export interface BotCommandDefinition {
  id: string;
  nameAr: string;
  category: 'social' | 'teleport' | 'moderation' | 'outfits' | 'dances' | 'info' | 'custom';
  description: string;
  triggers: string[];
  responseTemplate?: string;
  requiredRoleLevel: RoleLevel;
  enabled: boolean;
  actionType: string;
  isCustom?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface BotPrivateMessage {
  id: string;
  botId: string;
  userId: string;
  username: string;
  senderId?: string | null;
  senderUsername?: string | null;
  conversationId?: string | null;
  text: string;
  direction: 'in' | 'out'; // 'in' = from player, 'out' = from bot/dashboard to player
  type: 'inbox' | 'room' | 'mention' | 'dm' | 'whisper';
  timestamp: number;
  status?: 'sent' | 'delivered' | 'failed';
}

export interface BotConversation {
  userId: string;
  username: string;
  conversationId?: string | null;
  lastMessage: string;
  lastTimestamp: number;
  lastDirection: 'in' | 'out';
  unreadCount?: number;
  messages: BotPrivateMessage[];
  inRoom?: boolean;
}

