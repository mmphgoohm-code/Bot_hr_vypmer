import { EmoteInfo } from '../types';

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

export const VERIFIED_HIGHRISE_DANCES: VerifiedEmoteConstant[] = [
  { id: 1, stringId: 'idle_layingdown2', name: 'Laying Down', nameAr: 'استلقاء واسترخاء 🛌', category: 'pose', url: 'https://high.rs/item?id=idle_layingdown2&type=emote' },
  { id: 2, stringId: 'dance-smoothwalk', name: 'Smooth Walk', nameAr: 'مشية القمر السلسة 🌙', category: 'dance', url: 'https://high.rs/item?id=dance-smoothwalk&type=emote' },
  { id: 3, stringId: 'dance-tiktok8', name: 'TikTok Dance 8', nameAr: 'رقصة الحماس تيك توك 8 🔥', category: 'dance', url: 'https://high.rs/item?id=dance-tiktok8&type=emote' },
  { id: 4, stringId: 'dance-orangejustice', name: 'Orange Justice', nameAr: 'رقصة أورانج جاستس 🍊', category: 'dance', url: 'https://high.rs/item?id=dance-orangejustice&type=emote' },
  { id: 5, stringId: 'emote-flexing', name: 'Flexing', nameAr: 'استعراض القوة والعضلات 💪', category: 'pose', url: 'https://high.rs/item?id=emote-flexing&type=emote' },
  { id: 6, stringId: 'emote-collab-tea-left', name: 'Collab Tea', nameAr: 'رقصة جلسة (شاي ثنائية) ☕', category: 'pose', triggerWord: 'جلسة', url: 'https://high.rs/item?id=emote-collab-tea-left&type=emote' },
  { id: 7, stringId: 'idle-floorsleeping', name: 'Floor Sleeping', nameAr: 'نوم على الأرض 💤', category: 'pose', url: 'https://high.rs/item?id=idle-floorsleeping&type=emote' },
  { id: 8, stringId: 'idle-toilet', name: 'Toilet Idle', nameAr: 'وضعية الحمام 🚽', category: 'action', url: 'https://high.rs/item?id=idle-toilet&type=emote' },
  { id: 9, stringId: 'sit-open', name: 'Sit Open', nameAr: 'رقصة ريست (جلسة مفتوحة) 🧘', category: 'pose', triggerWord: 'ريست', url: 'https://high.rs/item?id=sit-open&type=emote' },
  { id: 10, stringId: 'idle-loop-sad', name: 'Sad Cry Loop', nameAr: 'بكاء وحزن مستمر 😢', category: 'expression', url: 'https://high.rs/item?id=idle-loop-sad&type=emote' },
  { id: 11, stringId: 'dance-touch', name: 'Touch Dance', nameAr: 'رقصة اللمسة 💫', category: 'dance', url: 'https://high.rs/item?id=dance-touch&type=emote' },
  { id: 12, stringId: 'idle-loop-happy', name: 'Happy Loop', nameAr: 'فرح وسعادة مستمرة 😊', category: 'expression', url: 'https://high.rs/item?id=idle-loop-happy&type=emote' },
  { id: 13, stringId: 'dance-tiktok11', name: 'TikTok Dance 11', nameAr: 'رقصة تيك توك 11 🎵', category: 'dance', url: 'https://high.rs/item?id=dance-tiktok11&type=emote' },
  { id: 14, stringId: 'idle-uwu', name: 'UwU Cute', nameAr: 'كيوت لطيف uwu 🥺', category: 'expression', url: 'https://high.rs/item?id=idle-uwu&type=emote' },
  { id: 15, stringId: 'emote-teleporting', name: 'Teleporting', nameAr: 'انطلاق وطاقة التليبروت ⚡', category: 'action', url: 'https://high.rs/item?id=emote-teleporting&type=emote' },
  { id: 16, stringId: 'emote-ascension', name: 'Ascension', nameAr: 'صعود وسحر الطيران 🔮', category: 'action', url: 'https://high.rs/item?id=emote-ascension&type=emote' },
  { id: 17, stringId: 'idle-loop-annoyed', name: 'Annoyed Loop', nameAr: 'انزعاج وتذمر 😒', category: 'expression', url: 'https://high.rs/item?id=idle-loop-annoyed&type=emote' },
  { id: 18, stringId: 'dance-tiktok9', name: 'TikTok Dance 9', nameAr: 'رقصة تيك توك 9 🎶', category: 'dance', url: 'https://high.rs/item?id=dance-tiktok9&type=emote' },
  { id: 19, stringId: 'dance-duckwalk', name: 'Duck Walk', nameAr: 'رقصة البطة الشهيرة 🦆', category: 'dance', url: 'https://high.rs/item?id=dance-duckwalk&type=emote' },
  { id: 20, stringId: 'dance-pinguin', name: 'Penguin Dance', nameAr: 'رقصة البطريق 🐧', category: 'dance', url: 'https://high.rs/item?id=dance-pinguin&type=emote' },
  { id: 21, stringId: 'emote-model', name: 'Model Pose', nameAr: 'استعراض عارضي الأزياء 📸', category: 'pose', url: 'https://high.rs/item?id=emote-model&type=emote' },
  { id: 22, stringId: 'dance-employee', name: 'Employee Dance', nameAr: 'رقصة الموظف الكادح 💼', category: 'dance', url: 'https://high.rs/item?id=dance-employee&type=emote' },
  { id: 23, stringId: 'idle_singing', name: 'Singing Mic', nameAr: 'غناء المايك 🎤', category: 'action', url: 'https://high.rs/item?id=idle_singing&type=emote' },
  { id: 24, stringId: 'emote-ascension-alt2', name: 'Ascension Alt 2', nameAr: 'صعود سحري متقدم 2 ✨', category: 'action', url: 'https://high.rs/item?id=emote-ascension-alt2&type=emote' },
  { id: 27, stringId: 'emote-threadexchange-star', name: 'Star Dance', nameAr: 'رقصة نجم ⭐', category: 'action', triggerWord: 'نجم', url: 'https://high.rs/item?id=emote-threadexchange-star&type=emote' },
  { id: 30, stringId: 'emote-adoringfans', name: 'Adoring Fans', nameAr: 'تحية المعجبين 🌟', category: 'action', url: 'https://high.rs/item?id=emote-adoringfans&type=emote' },
  { id: 33, stringId: 'emote-ascension-alt1', name: 'Ascension Alt 1', nameAr: 'صعود سحري متقدم 1 🪄', category: 'action', url: 'https://high.rs/item?id=emote-ascension-alt1&type=emote' },
  { id: 34, stringId: 'dance-fruity', name: 'Fruity Dance', nameAr: 'رقصة مرحة منعشة 🍇', category: 'dance', url: 'https://high.rs/item?id=dance-fruity&type=emote' },
  { id: 40, stringId: 'idle-hero', name: 'Hero Stance', nameAr: 'وقفة البطل الخارق 🦸', category: 'pose', url: 'https://high.rs/item?id=idle-hero&type=emote' },
  { id: 41, stringId: 'emote-slap', name: 'Slap', nameAr: 'صفعة وكف مرح 🖐️', category: 'action', isTargeted: true, url: 'https://high.rs/item?id=emote-slap&type=emote' },
  { id: 43, stringId: 'emote-gravity', name: 'Zero Gravity', nameAr: 'انعدام الجاذبية والطفو 🌌', category: 'action', url: 'https://high.rs/item?id=emote-gravity&type=emote' },
  { id: 44, stringId: 'dance-metal', name: 'Metal Rock', nameAr: 'رقصة الروك والميتال 🎸', category: 'dance', url: 'https://high.rs/item?id=dance-metal&type=emote' },
  { id: 45, stringId: 'idle-howl', name: 'Wolf Howl', nameAr: 'عواء الذئب 🐺', category: 'action', url: 'https://high.rs/item?id=idle-howl&type=emote' },
  { id: 46, stringId: 'emote-snake', name: 'Snake Move', nameAr: 'حركة الثعبان 🐍', category: 'action', url: 'https://high.rs/item?id=emote-snake&type=emote' },
  { id: 55, stringId: 'emoji-punch', name: 'Punch Hit', nameAr: 'لكمة وضربة قوية 🥊', category: 'action', url: 'https://high.rs/item?id=emoji-punch&type=emote' },
  { id: 58, stringId: 'emote-gangnam', name: 'Gangnam Style', nameAr: 'رقصة غانغام ستايل 🕺', category: 'dance', url: 'https://high.rs/item?id=emote-gangnam&type=emote' },
  { id: 59, stringId: 'emoji-halo', name: 'Angel Halo', nameAr: 'هالة الملاك الطاهر 😇', category: 'expression', url: 'https://high.rs/item?id=emoji-halo&type=emote' },
  { id: 61, stringId: 'idle-posh', name: 'Posh Posture', nameAr: 'وقفة راقية فخمة 🎩', category: 'pose', url: 'https://high.rs/item?id=idle-posh&type=emote' },
  { id: 63, stringId: 'emote-stargazer', name: 'Stargazer', nameAr: 'تأمل النجوم والفضاء 🔭', category: 'action', url: 'https://high.rs/item?id=emote-stargazer&type=emote' },
  { id: 68, stringId: 'emote-gordonshuffle', name: 'Gordon Shuffle', nameAr: 'شافل غوردون ⚡', category: 'dance', url: 'https://high.rs/item?id=emote-gordonshuffle&type=emote' },
  { id: 78, stringId: 'idle-floorsleeping2', name: 'Floor Sleeping 2', nameAr: 'رقصة ريلاكس (نوم واسترخاء) 😴', category: 'pose', triggerWord: 'ريلاكس', url: 'https://high.rs/item?id=idle-floorsleeping2&type=emote' },
  { id: 90, stringId: 'idle-lookup', name: 'Look Up', nameAr: 'نظر للأعلى وتأمل ☁️', category: 'expression', url: 'https://high.rs/item?id=idle-lookup&type=emote' },
  { id: 91, stringId: 'dance-shuffle', name: 'Shuffle Dance', nameAr: 'رقصة الشافل الاحترافية 👣', category: 'dance', url: 'https://high.rs/item?id=dance-shuffle&type=emote' },
  { id: 92, stringId: 'emote-float', name: 'Float Air', nameAr: 'طفو في الهواء 🪂', category: 'action', url: 'https://high.rs/item?id=emote-float&type=emote' },
  { id: 93, stringId: 'emote-cute', name: 'Cute Charm', nameAr: 'حركة كيوت ناعمة 💖', category: 'expression', url: 'https://high.rs/item?id=emote-cute&type=emote' },
  { id: 96, stringId: 'emote-pose10', name: 'Pose 10', nameAr: 'وضعية عصرية 10 🕶️', category: 'pose', url: 'https://high.rs/item?id=emote-pose10&type=emote' },
  { id: 97, stringId: 'emote-frustrated', name: 'Frustrated', nameAr: 'إحباط وتوتر شديد 😤', category: 'expression', url: 'https://high.rs/item?id=emote-frustrated&type=emote' },
  { id: 98, stringId: 'emote-bunnyhop', name: 'Bunny Hop', nameAr: 'رقصة ارنب 🐰', category: 'dance', triggerWord: 'ارنب', url: 'https://high.rs/item?id=emote-bunnyhop&type=emote' },
  { id: 99, stringId: 'emote-greedy', name: 'Greedy Gold', nameAr: 'رقصة الطمع والذهب 💰', category: 'action', url: 'https://high.rs/item?id=emote-greedy&type=emote' },
  { id: 100, stringId: 'emote-solo-tea-left', name: 'Solo Tea Left', nameAr: 'جلسة شاي فردية يسار 🍵', category: 'pose', url: 'https://high.rs/item?id=emote-solo-tea-left&type=emote' },
  { id: 101, stringId: 'emote-solo-tea-right', name: 'Solo Tea Right', nameAr: 'جلسة شاي فردية يمين 🫖', category: 'pose', url: 'https://high.rs/item?id=emote-solo-tea-right&type=emote' },
  { id: 103, stringId: 'emote-wink-star', name: 'Wink Star', nameAr: 'غمزة النجوم اللامعة ✨', category: 'expression', url: 'https://high.rs/item?id=emote-wink-star&type=emote' },
  { id: 104, stringId: 'dance-russian', name: 'Russian Dance', nameAr: 'رقصة روسية شعبية 🇷🇺', category: 'dance', url: 'https://high.rs/item?id=dance-russian&type=emote' },
  { id: 105, stringId: 'emote-snowball', name: 'Snowball Fight', nameAr: 'رمي كرة ثلجية ☃️', category: 'action', url: 'https://high.rs/item?id=emote-snowball&type=emote' },
  { id: 106, stringId: 'emote-spiderman', name: 'Spiderman Move', nameAr: 'رقصة عنكبوت (سبايدرمان) 🕷️', category: 'action', triggerWord: 'عنكبوت', url: 'https://high.rs/item?id=emote-spiderman&type=emote' },
  { id: 107, stringId: 'emote-sheephop', name: 'Sheep Hop', nameAr: 'قفزة الخروف اللطيفة 🐑', category: 'dance', url: 'https://high.rs/item?id=emote-sheephop&type=emote' },
  { id: 108, stringId: 'emoji-gagging', name: 'Gagging', nameAr: 'حركة الغثيان 🤢', category: 'expression', url: 'https://high.rs/item?id=emoji-gagging&type=emote' },
  { id: 109, stringId: 'emote-hot', name: 'Hot Sweat', nameAr: 'حر شديد وتعرق 🥵', category: 'expression', url: 'https://high.rs/item?id=emote-hot&type=emote' },
  { id: 111, stringId: 'emote-confused', name: 'Confused', nameAr: 'حيرة وعدم فهم ❓', category: 'expression', url: 'https://high.rs/item?id=emote-confused&type=emote' },
  { id: 112, stringId: 'emoji-naughty', name: 'Naughty Devil', nameAr: 'حركة المشاكسة والخبث 😈', category: 'expression', url: 'https://high.rs/item?id=emoji-naughty&type=emote' },
  { id: 113, stringId: 'emote-shrink', name: 'Shrink', nameAr: 'انكماش وصغر الحجم 🔬', category: 'action', url: 'https://high.rs/item?id=emote-shrink&type=emote' },
  { id: 114, stringId: 'idle-enthusiastic', name: 'Enthusiastic', nameAr: 'حماس وتشجيع كبير 🎉', category: 'expression', url: 'https://high.rs/item?id=idle-enthusiastic&type=emote' },
  { id: 115, stringId: 'emote-modelwalk', name: 'Model Walk', nameAr: 'رقصة موديل 👠', category: 'dance', triggerWord: 'موديل', url: 'https://high.rs/item?id=emote-modelwalk&type=emote' },
  { id: 116, stringId: 'emote-scuba-dance', name: 'Scuba Dance', nameAr: 'رقصة سكوبا 🤿', category: 'dance', triggerWord: 'سكوبا', url: 'https://high.rs/item?id=emote-scuba-dance&type=emote' },
  { id: 117, stringId: 'emote-hairsweep', name: 'Hair Sweep', nameAr: 'تصفيف ومسح الشعر 💇', category: 'pose', url: 'https://high.rs/item?id=emote-hairsweep&type=emote' },
  { id: 118, stringId: 'dance-true-heart', name: 'True Heart', nameAr: 'رقصة القلب الصادق ❤️', category: 'dance', url: 'https://high.rs/item?id=dance-true-heart&type=emote' },
  { id: 119, stringId: 'emote-theatrical', name: 'Theatrical Dance', nameAr: 'رقصة مسرحية درامية 🎭', category: 'dance', url: 'https://high.rs/item?id=emote-theatrical&type=emote' },
  { id: 120, stringId: 'emote-punkguitar', name: 'Punk Guitar', nameAr: 'رقصة كيتار 🎸', category: 'action', triggerWord: 'كيتار', url: 'https://high.rs/item?id=emote-punkguitar&type=emote' },
  { id: 121, stringId: 'sit-idle-laidBack', name: 'Tea Session', nameAr: 'رقصة جلسة شاي ☕', category: 'pose', triggerWord: 'جلسة شاي', url: 'https://high.rs/item?id=sit-idle-laidBack&type=emote' },
  { id: 122, stringId: 'sit-idle-laidBack', name: 'Rest Laid Back', nameAr: 'رقصة rest 🛌', category: 'pose', triggerWord: 'rest', url: 'https://high.rs/item?id=sit-idle-laidBack&type=emote' },
  { id: 123, stringId: 'emote-kissing', name: 'Kissing', nameAr: 'رقصة التقبيل (بوس) 💋', category: 'action', triggerWord: 'بوس', url: 'https://high.rs/item?id=emote-kissing&type=emote' },
  { id: 124, stringId: 'emote-kicking', name: 'Kicking', nameAr: 'رقصة الركل (ركل) 🦵', category: 'action', triggerWord: 'ركل', url: 'https://high.rs/item?id=emote-kicking&type=emote' },
  { id: 125, stringId: 'emote-death', name: 'Death Fallen', nameAr: 'رقصة السقوط والموت (مركول) 😵', category: 'action', triggerWord: 'مركول', url: 'https://high.rs/item?id=emote-death&type=emote' }
];

export const EMOTE_CATEGORIES = [
  { id: 'all', nameAr: 'جميع الرقصات والحركات (شاملة)' },
  { id: 'dance', nameAr: 'رقصات واستعراضات 💃' },
  { id: 'action', nameAr: 'حركات وتصفيق 👏' },
  { id: 'pose', nameAr: 'وضعيات تصوير 📸' },
  { id: 'expression', nameAr: 'مشاعر وانفعالات 😂' },
  { id: 'targeted', nameAr: 'حركات ثنائية (عناق وقبلة) 🫂' }
] as const;

export function extractEmoteIdFromInput(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();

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

  // 3. Direct clean emote string id (e.g., "dance-kpop", "idle_layingdown2", "sit-idle-cute")
  const cleanIdMatch = str.match(/^([a-zA-Z0-9]+[_\-][a-zA-Z0-9_\-]+)$/i);
  if (cleanIdMatch) {
    return cleanIdMatch[1];
  }

  // 4. Fallback search inside text for standard Highrise prefixes or hyphenated/underscored IDs
  const insideMatch = str.match(/\b((?:dance|emote|pose|idle|sit|emoji)[_\-][a-zA-Z0-9_\-]+|[a-zA-Z0-9]+[_\-][a-zA-Z0-9_\-]+)\b/i);
  if (insideMatch) {
    return insideMatch[1];
  }

  return null;
}

export function buildHighriseEmoteUrl(emoteStringId: string): string {
  if (!emoteStringId) return '';
  return `https://high.rs/item?id=${encodeURIComponent(emoteStringId)}&type=emote`;
}

// Highrise Official Free Emotes Set (Guaranteed 100% free base emotes available to all players)
export const HIGHRISE_FREE_EMOTES = new Set<string>([
  'emote-wave', 'emote-laughing', 'emote-kiss', 'emote-clap', 'emote-sad', 'emote-thumbsup',
  'emote-point2', 'emote-flex', 'emote-bow', 'emote-confused', 'emote-facepalm', 'emote-peace',
  'emote-think', 'emote-angry', 'emote-salute', 'emote-sleepy', 'emote-hot', 'emote-shy',
  'emote-tired', 'emote-yes', 'emote-no', 'emote-curtsy', 'emote-snowball', 'emote-hello',
  'emote-giggle', 'emote-hug', 'emote-teleporting', 'emote-swordfight', 'emote-energyball',
  'emote-hero', 'emote-cutey', 'emote-pose1', 'emote-pose3', 'emote-pose5', 'emote-pose7', 'emote-pose8',
  'dance-macarena', 'dance-weird', 'dance-duckwalk', 'dance-tiktok2', 'dance-tiktok8',
  'dance-shoppingcart', 'dance-russian', 'dance-floss', 'dance-samba', 'dance-kpop',
  'dance-breakdance', 'dance-praise', 'dance-salsa', 'dance-disco', 'dance-tango',
  'dance-smoothwalk', 'dance-martialarts', 'dance-zombie', 'dance-poplock', 'dance-vogueing',
  'dance-groove', 'dance-singing', 'dance-rockstar', 'dance-handsup', 'dance-slide',
  'dance-aerobics', 'dance-frog', 'dance-bunny', 'dance-bboy',
  'idle-dance-casual', 'idle-loop-sitfloor', 'idle_layingdown2', 'idle-floorsleeping',
  'emote-kissing', 'emote-kicking', 'emote-death'
]);

// All Highrise emotes (including legendary, store, grab, event, and tea emotes like emote-solo-tea-right)
// can be triggered and played by bots for players in the room. We no longer restrict or block any valid emote ID.
export const KNOWN_PAID_EMOTES = new Set<string>();

export function isPaidHighriseEmote(emoteStringId?: string | null): boolean {
  // Highrise bot API allows sending emote requests for users with all valid emote IDs
  // (including legendary, store, grab, event, and tea emotes like emote-solo-tea-right).
  // No emotes are blocked so users can freely add, assign, and dance with any Highrise emote.
  return false;
}

