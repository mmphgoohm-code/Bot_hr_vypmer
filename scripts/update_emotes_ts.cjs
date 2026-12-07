const fs = require('fs');
const path = require('path');

const customEmotes = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'custom_emotes.json'), 'utf-8'));

// 1. Generate src/constants/defaultEmotes.ts
const defaultEmotesTs = `import { CustomEmoteMapping } from "../types.ts";

export const DEFAULT_CUSTOM_EMOTES: CustomEmoteMapping[] = ${JSON.stringify(customEmotes, null, 2)};
`;

fs.writeFileSync(path.join(process.cwd(), 'src', 'constants', 'defaultEmotes.ts'), defaultEmotesTs, 'utf-8');
console.log('✅ Generated src/constants/defaultEmotes.ts');

// 2. Generate src/constants/emotes.ts
const verifiedDances = customEmotes.map(e => ({
  id: e.id,
  stringId: e.emoteStringId,
  name: e.nameEn,
  nameAr: e.nameAr,
  category: e.category,
  triggerWord: e.triggerWord || undefined,
  url: e.url
}));

const emotesTs = `import { EmoteInfo } from '../types';

export interface VerifiedEmoteConstant {
  id: number;
  stringId: string;
  name: string;
  nameAr: string;
  category: 'dance' | 'action' | 'expression' | 'pose' | 'targeted';
  isTargeted?: boolean;
  triggerWord?: string;
  url?: string;
}

export const VERIFIED_HIGHRISE_DANCES: VerifiedEmoteConstant[] = ${JSON.stringify(verifiedDances, null, 2)};

export const EMOTE_CATEGORIES = [
  { id: 'all', nameAr: 'جميع الرقصات والحركات (285 رقصة)' },
  { id: 'dance', nameAr: 'رقصات واستعراضات 💃' },
  { id: 'action', nameAr: 'حركات وتصفيق 👏' },
  { id: 'pose', nameAr: 'وضعيات تصوير 📸' },
  { id: 'expression', nameAr: 'مشاعر وانفعالات 😂' },
  { id: 'targeted', nameAr: 'حركات ثنائية 🫂' }
] as const;

export function extractEmoteIdFromInput(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();

  // 1. Check for URL parameter ?id=... or &id=...
  const urlParamMatch = str.match(/[?&]id=([a-zA-Z0-9_\\-]+)/i);
  if (urlParamMatch) {
    return urlParamMatch[1];
  }

  // 2. Check for URL path /item/item_id
  const urlPathMatch = str.match(/\\/item\\/([a-zA-Z0-9_\\-]+)/i);
  if (urlPathMatch) {
    return urlPathMatch[1];
  }

  // 3. Direct clean emote string id (e.g., "dance-kpop", "idle_layingdown2", "sit-idle-cute")
  const cleanIdMatch = str.match(/^([a-zA-Z0-9]+[_\\-][a-zA-Z0-9_\\-]+)$/i);
  if (cleanIdMatch) {
    return cleanIdMatch[1];
  }

  // 4. Fallback search inside text for standard Highrise prefixes or hyphenated/underscored IDs
  const insideMatch = str.match(/\\b((?:dance|emote|pose|idle|sit|emoji)[_\\-][a-zA-Z0-9_\\-]+|[a-zA-Z0-9]+[_\\-][a-zA-Z0-9_\\-]+)\\b/i);
  if (insideMatch) {
    return insideMatch[1];
  }

  return null;
}

export function buildHighriseEmoteUrl(emoteStringId: string): string {
  if (!emoteStringId) return '';
  return \`https://high.rs/item?id=\${encodeURIComponent(emoteStringId)}&type=emote\`;
}

// All Highrise emotes can be triggered and played by bots for players in the room.
export const KNOWN_PAID_EMOTES = new Set<string>();

export function isPaidHighriseEmote(emoteStringId?: string | null): boolean {
  return false;
}
`;

fs.writeFileSync(path.join(process.cwd(), 'src', 'constants', 'emotes.ts'), emotesTs, 'utf-8');
console.log('✅ Generated src/constants/emotes.ts');
