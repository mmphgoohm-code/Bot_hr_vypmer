import { BotConfig } from '../types';
import { DEFAULT_CUSTOM_EMOTES } from './defaultEmotes';

export const DEFAULT_BOT_CONFIG: BotConfig = {
  welcome: {
    enabled: true,
    delay: 1,
    messages: [
      '<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨'
    ],
    color: '#FFFFFF',
    targeted: {}
  },
  goodbye: {
    enabled: true,
    messages: [
      '<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username'
    ],
    color: '#E6CCFF'
  },
  periodic: {
    enabled: false,
    intervalMinutes: 4,
    messages: [
      '✨ تذكير: اكتب رقم أي رقصة (مثال: 1, 2, 3...) للرقص مع البوت!',
      '🌟 مرحباً بالجميع! اكتب !commands لمعرفة أوامر الغرفة.'
    ],
    color: '#9B59B6'
  },
  security: {
    autoKickList: [],
    vipFloorEnabled: false,
    vipBounds: { minX: 0, maxX: 10, minY: 0, maxY: 10, minZ: 0, maxZ: 10 },
    pullTargetCoord: { x: 5, y: 0, z: 5 }
  },
  roles: {
    ownerUsername: '',
    admins: [],
    vips: []
  },
  currentEmote: 0,
  isEmoteLooping: false,
  customEmotes: DEFAULT_CUSTOM_EMOTES,
  emoteLimit: {
    enabled: false,
    maxLimit: 120,
    limitMessage: '⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!'
  },
  botPermanentDance: {
    enabled: true,
    emoteStringId: 'dance-duckwalk',
    emoteNumber: 41,
    intervalSeconds: 5.5
  },
  equippedItemIds: [],
  activeColorPalettes: {
    skin: 0,
    hair: 0,
    eyebrow: 0,
    eye: 0,
    mouth: 0
  },
  botHome: { x: 10.5, y: 0.25, z: 10.5, facing: 'FrontRight' },
  saved_position: { x: 10.5, y: 0.25, z: 10.5, facing: 'FrontRight' },
  autoReturnToHome: false,
  autoDanceOnJoin: false,
  zeroGravityEnabled: false,
  aiChatEnabled: false,
  isSilenced: false,
  userAliases: {},
  multiBotCoexistence: {
    enabled: true,
    sideBySideOffset: 1.2,
    ignoreOtherBotsChat: true,
    suppressWelcomeForBots: true,
    preventBotOnBotEmotes: true,
    customBotUsernames: []
  },
  teleportPoints: {
    down: { x: 0, y: 0, z: 0 },
    up: { x: 0, y: 5, z: 0 },
    up2: { x: 0, y: 10, z: 0 },
    vip: { x: 5, y: 0, z: 5 },
    jail: { x: 0, y: 0, z: 10 }
  }
};

export function mergeWithDefaultConfig(partialConfig?: Partial<BotConfig> | null): BotConfig {
  if (!partialConfig) return JSON.parse(JSON.stringify(DEFAULT_BOT_CONFIG));
  
  return {
    ...DEFAULT_BOT_CONFIG,
    ...partialConfig,
    welcome: {
      ...DEFAULT_BOT_CONFIG.welcome,
      ...(partialConfig.welcome || {}),
      messages: Array.isArray(partialConfig.welcome?.messages) 
        ? partialConfig.welcome.messages 
        : DEFAULT_BOT_CONFIG.welcome.messages,
      targeted: partialConfig.welcome?.targeted || DEFAULT_BOT_CONFIG.welcome.targeted
    },
    goodbye: {
      ...DEFAULT_BOT_CONFIG.goodbye,
      ...(partialConfig.goodbye || {}),
      messages: Array.isArray(partialConfig.goodbye?.messages) 
        ? partialConfig.goodbye.messages 
        : DEFAULT_BOT_CONFIG.goodbye.messages
    },
    periodic: {
      ...DEFAULT_BOT_CONFIG.periodic,
      ...(partialConfig.periodic || {}),
      messages: Array.isArray(partialConfig.periodic?.messages) 
        ? partialConfig.periodic.messages 
        : DEFAULT_BOT_CONFIG.periodic.messages
    },
    security: {
      ...DEFAULT_BOT_CONFIG.security,
      ...(partialConfig.security || {}),
      vipBounds: {
        ...DEFAULT_BOT_CONFIG.security.vipBounds,
        ...(partialConfig.security?.vipBounds || {})
      },
      pullTargetCoord: {
        ...DEFAULT_BOT_CONFIG.security.pullTargetCoord,
        ...(partialConfig.security?.pullTargetCoord || {})
      }
    },
    roles: {
      ...DEFAULT_BOT_CONFIG.roles,
      ...(partialConfig.roles || {})
    },
    customEmotes: Array.isArray(partialConfig.customEmotes) && partialConfig.customEmotes.length > 0 ? partialConfig.customEmotes : DEFAULT_CUSTOM_EMOTES,
    emoteLimit: {
      ...DEFAULT_BOT_CONFIG.emoteLimit!,
      ...(partialConfig.emoteLimit || {})
    },
    botPermanentDance: {
      ...DEFAULT_BOT_CONFIG.botPermanentDance!,
      ...(partialConfig.botPermanentDance || {})
    },
    userAliases: {
      ...(partialConfig.userAliases || {})
    },
    multiBotCoexistence: {
      ...DEFAULT_BOT_CONFIG.multiBotCoexistence!,
      ...(partialConfig.multiBotCoexistence || {}),
      customBotUsernames: Array.isArray(partialConfig.multiBotCoexistence?.customBotUsernames)
        ? partialConfig.multiBotCoexistence.customBotUsernames
        : DEFAULT_BOT_CONFIG.multiBotCoexistence!.customBotUsernames
    },
    teleportPoints: {
      ...DEFAULT_BOT_CONFIG.teleportPoints,
      ...(partialConfig.teleportPoints || {})
    }
  };
}
