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
  {
    "id": 1,
    "stringId": "idle_zombie",
    "name": "zombie",
    "nameAr": "رقصة الزومبي 🧟",
    "category": "dance",
    "url": "https://high.rs/item?id=idle_zombie&type=emote"
  },
  {
    "id": 2,
    "stringId": "idle_layingdown2",
    "name": "relaxed",
    "nameAr": "استلقاء واسترخاء 🛌",
    "category": "pose",
    "url": "https://high.rs/item?id=idle_layingdown2&type=emote"
  },
  {
    "id": 3,
    "stringId": "idle_layingdown",
    "name": "attentive",
    "nameAr": "انتباه وتركيز 👀",
    "category": "pose",
    "url": "https://high.rs/item?id=idle_layingdown&type=emote"
  },
  {
    "id": 4,
    "stringId": "idle-sleep",
    "name": "sleepy",
    "nameAr": "نعاس وتثاؤب 🥱",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-sleep&type=emote"
  },
  {
    "id": 5,
    "stringId": "idle-sad",
    "name": "poutyface",
    "nameAr": "وجه عابس لطيف 🥺",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-sad&type=emote"
  },
  {
    "id": 6,
    "stringId": "idle-posh",
    "name": "posh",
    "nameAr": "وقفة راقية وأنيقة 🎩",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-posh&type=emote"
  },
  {
    "id": 7,
    "stringId": "idle-loop-tired",
    "name": "tiredloop",
    "nameAr": "تعب وإرهاق مستمر 😩",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-loop-tired&type=emote"
  },
  {
    "id": 8,
    "stringId": "idle-loop-tapdance",
    "name": "taploop",
    "nameAr": "نقر وإيقاع بالأقدام 👣",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-loop-tapdance&type=emote"
  },
  {
    "id": 9,
    "stringId": "idle-loop-sitfloor",
    "name": "sit",
    "nameAr": "جلوس على الأرض 🧘",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-loop-sitfloor&type=emote"
  },
  {
    "id": 10,
    "stringId": "idle-loop-shy",
    "name": "shyloop",
    "nameAr": "خجل واستحياء مستمر 🙈",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-loop-shy&type=emote"
  },
  {
    "id": 11,
    "stringId": "idle-loop-sad",
    "name": "bummed",
    "nameAr": "إحباط وضيق 😞",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-loop-sad&type=emote"
  },
  {
    "id": 12,
    "stringId": "idle-loop-happy",
    "name": "chillin",
    "nameAr": "سعادة وفرح عارم 🥳",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-loop-happy&type=emote"
  },
  {
    "id": 13,
    "stringId": "idle-loop-annoyed",
    "name": "annoyed",
    "nameAr": "انزعاج وتذمر 😒",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-loop-annoyed&type=emote"
  },
  {
    "id": 14,
    "stringId": "idle-loop-aerobics",
    "name": "aerobics",
    "nameAr": "تمارين الأيروبيكس 🏃",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-loop-aerobics&type=emote"
  },
  {
    "id": 15,
    "stringId": "idle-lookup",
    "name": "ponder",
    "nameAr": "تفكير وتأمل عميق 🤔",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-lookup&type=emote"
  },
  {
    "id": 16,
    "stringId": "idle-hero",
    "name": "heropose",
    "nameAr": "وقفة البطل الخارق 🦸",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-hero&type=emote"
  },
  {
    "id": 17,
    "stringId": "idle-floorsleeping2",
    "name": "relaxing",
    "nameAr": "ريلاكس واسترخاء 🛏️",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-floorsleeping2&type=emote"
  },
  {
    "id": 18,
    "stringId": "idle-floorsleeping",
    "name": "cozynap",
    "nameAr": "قيلولة مريحة 💤",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-floorsleeping&type=emote"
  },
  {
    "id": 19,
    "stringId": "idle-dance-headbobbing",
    "name": "feelthebeat",
    "nameAr": "عيش الإيقاع 🎵",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-dance-headbobbing&type=emote"
  },
  {
    "id": 20,
    "stringId": "idle-angry",
    "name": "irritated",
    "nameAr": "غضب واستفزاز 😤",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-angry&type=emote"
  },
  {
    "id": 21,
    "stringId": "emote-afk-idle",
    "name": "afk",
    "nameAr": "غير متواجد (AFK) ⏳",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-afk-idle&type=emote"
  },
  {
    "id": 22,
    "stringId": "emote-sicklycute-sing-fast",
    "name": "fastsing",
    "nameAr": "غناء سريع وحماسي 🎤",
    "category": "action",
    "url": "https://high.rs/item?id=emote-sicklycute-sing-fast&type=emote"
  },
  {
    "id": 23,
    "stringId": "emote-sicklycute-sing-slow",
    "name": "slowsing",
    "nameAr": "غناء هادئ وبطيء 🎶",
    "category": "action",
    "url": "https://high.rs/item?id=emote-sicklycute-sing-slow&type=emote"
  },
  {
    "id": 24,
    "stringId": "emote-yes",
    "name": "yesemote",
    "nameAr": "موافقة ونعم 👍",
    "category": "action",
    "url": "https://high.rs/item?id=emote-yes&type=emote"
  },
  {
    "id": 25,
    "stringId": "emote-wings",
    "name": "ibelieveicanfly",
    "nameAr": "حركة الأجنحة والتحليق 🪽",
    "category": "action",
    "url": "https://high.rs/item?id=emote-wings&type=emote"
  },
  {
    "id": 26,
    "stringId": "emote-wave",
    "name": "thewave",
    "nameAr": "موجة وتحية 👋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-wave&type=emote"
  },
  {
    "id": 27,
    "stringId": "emote-think",
    "name": "think",
    "nameAr": "حيرة وتفكير 💭",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-think&type=emote"
  },
  {
    "id": 28,
    "stringId": "emote-theatrical",
    "name": "theatrical",
    "nameAr": "عرض مسرحي درامي 🎭",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-theatrical&type=emote"
  },
  {
    "id": 29,
    "stringId": "emote-tapdance",
    "name": "tapdance",
    "nameAr": "رقصة التاب راقصة 👞",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-tapdance&type=emote"
  },
  {
    "id": 30,
    "stringId": "emote-superrun",
    "name": "superrun",
    "nameAr": "ركض خارق وسريع ⚡",
    "category": "action",
    "url": "https://high.rs/item?id=emote-superrun&type=emote"
  },
  {
    "id": 31,
    "stringId": "emote-superpunch",
    "name": "superpunch",
    "nameAr": "لكمة خارقة مدوية 💥",
    "category": "action",
    "url": "https://high.rs/item?id=emote-superpunch&type=emote"
  },
  {
    "id": 32,
    "stringId": "emote-sumo",
    "name": "sumofight",
    "nameAr": "نزال السومو 💪",
    "category": "action",
    "url": "https://high.rs/item?id=emote-sumo&type=emote"
  },
  {
    "id": 33,
    "stringId": "emote-suckthumb",
    "name": "thumbsuck",
    "nameAr": "مص الإبهام كالطفل 👶",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-suckthumb&type=emote"
  },
  {
    "id": 34,
    "stringId": "emote-splitsdrop",
    "name": "splitsdrop",
    "nameAr": "حركة الشقلبة والفتح 🤸",
    "category": "action",
    "url": "https://high.rs/item?id=emote-splitsdrop&type=emote"
  },
  {
    "id": 35,
    "stringId": "emote-snowball",
    "name": "snowballfight",
    "nameAr": "معركة كرات الثلج ☃️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-snowball&type=emote"
  },
  {
    "id": 36,
    "stringId": "emote-snowangel",
    "name": "snowangel",
    "nameAr": "ملاك الثلج ❄️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-snowangel&type=emote"
  },
  {
    "id": 37,
    "stringId": "emote-secrethandshake",
    "name": "handshake",
    "nameAr": "مصافحة سرية 🤝",
    "category": "action",
    "url": "https://high.rs/item?id=emote-secrethandshake&type=emote"
  },
  {
    "id": 38,
    "stringId": "emote-sad",
    "name": "sad",
    "nameAr": "حزن وبكاء 😢",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-sad&type=emote"
  },
  {
    "id": 39,
    "stringId": "emote-ropepull",
    "name": "pull",
    "nameAr": "سحب وشد بالحبل 🪢",
    "category": "action",
    "url": "https://high.rs/item?id=emote-ropepull&type=emote"
  },
  {
    "id": 40,
    "stringId": "emote-roll",
    "name": "roll",
    "nameAr": "دحرجة على الأرض 🌀",
    "category": "action",
    "url": "https://high.rs/item?id=emote-roll&type=emote"
  },
  {
    "id": 41,
    "stringId": "emote-rofl",
    "name": "rofl",
    "nameAr": "ضحك هستيري متدحرج 🤣",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-rofl&type=emote"
  },
  {
    "id": 42,
    "stringId": "emote-robot",
    "name": "robot",
    "nameAr": "رقصة الرجل الآلي 🤖",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-robot&type=emote"
  },
  {
    "id": 43,
    "stringId": "emote-rainbow",
    "name": "rainbow",
    "nameAr": "قوس قزح البهيج 🌈",
    "category": "action",
    "url": "https://high.rs/item?id=emote-rainbow&type=emote"
  },
  {
    "id": 44,
    "stringId": "emote-proposing",
    "name": "proposing",
    "nameAr": "طلب الزواج والركوع 💍",
    "category": "action",
    "url": "https://high.rs/item?id=emote-proposing&type=emote"
  },
  {
    "id": 45,
    "stringId": "emote-peekaboo",
    "name": "peekaboo",
    "nameAr": "بيغابو الغميضة 🙈",
    "category": "action",
    "url": "https://high.rs/item?id=emote-peekaboo&type=emote"
  },
  {
    "id": 46,
    "stringId": "emote-peace",
    "name": "peace",
    "nameAr": "علامة السلام ✌️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-peace&type=emote"
  },
  {
    "id": 47,
    "stringId": "emote-panic",
    "name": "panic",
    "nameAr": "هلع وذعر شديد 😱",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-panic&type=emote"
  },
  {
    "id": 48,
    "stringId": "emote-no",
    "name": "no",
    "nameAr": "رفض ولا قاطعة ❌",
    "category": "action",
    "url": "https://high.rs/item?id=emote-no&type=emote"
  },
  {
    "id": 49,
    "stringId": "emote-ninjarun",
    "name": "ninjarun",
    "nameAr": "ركضة النينجا السريعة 🥷",
    "category": "action",
    "url": "https://high.rs/item?id=emote-ninjarun&type=emote"
  },
  {
    "id": 50,
    "stringId": "emote-nightfever",
    "name": "nightfever",
    "nameAr": "حمى الديسكو الليلية 🕺",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-nightfever&type=emote"
  },
  {
    "id": 51,
    "stringId": "emote-monster_fail",
    "name": "monsterfail",
    "nameAr": "فشل الوحش الساخر 👾",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-monster_fail&type=emote"
  },
  {
    "id": 52,
    "stringId": "emote-model",
    "name": "model",
    "nameAr": "استعراض الموديل والأزياء 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-model&type=emote"
  },
  {
    "id": 53,
    "stringId": "emote-modelwalk",
    "name": "model strut",
    "nameAr": "مشية الموديل الواثقة 👠",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-modelwalk&type=emote"
  },
  {
    "id": 54,
    "stringId": "emote-levelup",
    "name": "levelup",
    "nameAr": "ارتقاء مستوى جديد ⬆️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-levelup&type=emote"
  },
  {
    "id": 55,
    "stringId": "emote-laughing2",
    "name": "amused",
    "nameAr": "ابتسامة مرح وسخرية 😏",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-laughing2&type=emote"
  },
  {
    "id": 56,
    "stringId": "emote-laughing",
    "name": "laugh",
    "nameAr": "ضحك من القلب 😄",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-laughing&type=emote"
  },
  {
    "id": 57,
    "stringId": "emote-kiss",
    "name": "kiss",
    "nameAr": "قبلة ومحبة 💋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-kiss&type=emote"
  },
  {
    "id": 58,
    "stringId": "emote-kicking",
    "name": "superkick",
    "nameAr": "ركلة خارقة قوية 🥋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-kicking&type=emote"
  },
  {
    "id": 59,
    "stringId": "emote-jumpb",
    "name": "jump",
    "nameAr": "قفزة عالية بحماس 🦘",
    "category": "action",
    "url": "https://high.rs/item?id=emote-jumpb&type=emote"
  },
  {
    "id": 60,
    "stringId": "emote-judochop",
    "name": "judochop",
    "nameAr": "ضربة جودو قاضية 🤼",
    "category": "action",
    "url": "https://high.rs/item?id=emote-judochop&type=emote"
  },
  {
    "id": 61,
    "stringId": "emote-jetpack",
    "name": "jetpack",
    "nameAr": "حقيبة نفاثة خيالية 🚀",
    "category": "action",
    "url": "https://high.rs/item?id=emote-jetpack&type=emote"
  },
  {
    "id": 62,
    "stringId": "emote-hugyourself",
    "name": "hugyourself",
    "nameAr": "عناق النفس بحب 🤗",
    "category": "action",
    "url": "https://high.rs/item?id=emote-hugyourself&type=emote"
  },
  {
    "id": 63,
    "stringId": "emote-hot",
    "name": "sweating",
    "nameAr": "شعور بالحر والتعرق 🥵",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-hot&type=emote"
  },
  {
    "id": 64,
    "stringId": "emote-hello",
    "name": "hello",
    "nameAr": "ترحيب وسلام 👋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-hello&type=emote"
  },
  {
    "id": 65,
    "stringId": "emote-harlemshake",
    "name": "harlemshake",
    "nameAr": "رقصة هارلم شيك الجنونية 🌪️",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-harlemshake&type=emote"
  },
  {
    "id": 66,
    "stringId": "emote-happy",
    "name": "happy",
    "nameAr": "سعادة وفرح عارم 🥳",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-happy&type=emote"
  },
  {
    "id": 67,
    "stringId": "emote-handstand",
    "name": "handstand",
    "nameAr": "وقوف على اليدين 🤸‍♂️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-handstand&type=emote"
  },
  {
    "id": 68,
    "stringId": "emote-greedy",
    "name": "greedyemote",
    "nameAr": "طمع وعد النقود 💰",
    "category": "action",
    "url": "https://high.rs/item?id=emote-greedy&type=emote"
  },
  {
    "id": 69,
    "stringId": "emote-gordonshuffle",
    "name": "moonwalk",
    "nameAr": "شافل غوردون السريع ⚡",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-gordonshuffle&type=emote"
  },
  {
    "id": 70,
    "stringId": "emote-ghost-idle",
    "name": "ghostfloat",
    "nameAr": "طيران الشبح الشفاف 👻",
    "category": "action",
    "url": "https://high.rs/item?id=emote-ghost-idle&type=emote"
  },
  {
    "id": 71,
    "stringId": "emote-gangnam",
    "name": "gangnamstyle",
    "nameAr": "رقصة غانغام ستايل 🕺",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-gangnam&type=emote"
  },
  {
    "id": 72,
    "stringId": "emote-fainting",
    "name": "faint",
    "nameAr": "إغماء وسقوط 😵",
    "category": "action",
    "url": "https://high.rs/item?id=emote-fainting&type=emote"
  },
  {
    "id": 73,
    "stringId": "emote-fail2",
    "name": "clumsy",
    "nameAr": "تعثر وحركة خرقاء 🤪",
    "category": "action",
    "url": "https://high.rs/item?id=emote-fail2&type=emote"
  },
  {
    "id": 74,
    "stringId": "emote-fail1",
    "name": "fall",
    "nameAr": "سقوط مفاجئ 💥",
    "category": "action",
    "url": "https://high.rs/item?id=emote-fail1&type=emote"
  },
  {
    "id": 75,
    "stringId": "emote-exasperatedb",
    "name": "facepalm",
    "nameAr": "ضرب الجبهة باليد 🤦",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-exasperatedb&type=emote"
  },
  {
    "id": 76,
    "stringId": "emote-exasperated",
    "name": "exasperated",
    "nameAr": "استياء وضجر 😣",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-exasperated&type=emote"
  },
  {
    "id": 77,
    "stringId": "emote-elbowbump",
    "name": "elbowbump",
    "nameAr": "تحية الكوع الودية 🤜",
    "category": "action",
    "url": "https://high.rs/item?id=emote-elbowbump&type=emote"
  },
  {
    "id": 78,
    "stringId": "emote-disco",
    "name": "disco",
    "nameAr": "رقصة الديسكو الكلاسيكية 🪩",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-disco&type=emote"
  },
  {
    "id": 79,
    "stringId": "emote-disappear",
    "name": "blastoff",
    "nameAr": "انطلاق الصاروخ للفضاء 🚀",
    "category": "action",
    "url": "https://high.rs/item?id=emote-disappear&type=emote"
  },
  {
    "id": 80,
    "stringId": "emote-deathdrop",
    "name": "faintdrop",
    "nameAr": "سقوط مغشياً عليه 💫",
    "category": "action",
    "url": "https://high.rs/item?id=emote-deathdrop&type=emote"
  },
  {
    "id": 81,
    "stringId": "emote-death2",
    "name": "collapse",
    "nameAr": "انهيار تام للأرض 🛌",
    "category": "action",
    "url": "https://high.rs/item?id=emote-death2&type=emote"
  },
  {
    "id": 82,
    "stringId": "emote-death",
    "name": "revival",
    "nameAr": "إنعاش واستعادة الحياة 💖",
    "category": "action",
    "url": "https://high.rs/item?id=emote-death&type=emote"
  },
  {
    "id": 83,
    "stringId": "emote-dab",
    "name": "dab",
    "nameAr": "حركة الداب الشهيرة 🕺",
    "category": "action",
    "url": "https://high.rs/item?id=emote-dab&type=emote"
  },
  {
    "id": 84,
    "stringId": "emote-curtsy",
    "name": "curtsy",
    "nameAr": "انحناءة ملكية لطيفة 👗",
    "category": "action",
    "url": "https://high.rs/item?id=emote-curtsy&type=emote"
  },
  {
    "id": 85,
    "stringId": "emote-confused",
    "name": "confusion",
    "nameAr": "حيرة واستغراب ❓",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-confused&type=emote"
  },
  {
    "id": 86,
    "stringId": "emote-cold",
    "name": "cold",
    "nameAr": "برد شديد وارتجاف 🥶",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-cold&type=emote"
  },
  {
    "id": 87,
    "stringId": "emote-charging",
    "name": "charging",
    "nameAr": "شحن طاقة واستعداد 🔋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-charging&type=emote"
  },
  {
    "id": 88,
    "stringId": "emote-bunnyhop",
    "name": "bunnyhop",
    "nameAr": "قفزة الأرنب المرحة 🐰",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-bunnyhop&type=emote"
  },
  {
    "id": 89,
    "stringId": "emote-bow",
    "name": "bow",
    "nameAr": "انحناءة احترام وتقدير 🙇",
    "category": "action",
    "url": "https://high.rs/item?id=emote-bow&type=emote"
  },
  {
    "id": 90,
    "stringId": "emote-boo",
    "name": "boo",
    "nameAr": "إخافة وبووو 👻",
    "category": "action",
    "url": "https://high.rs/item?id=emote-boo&type=emote"
  },
  {
    "id": 91,
    "stringId": "emote-baseball",
    "name": "homerun",
    "nameAr": "ضربة هوم ران بيسبول ⚾",
    "category": "action",
    "url": "https://high.rs/item?id=emote-baseball&type=emote"
  },
  {
    "id": 92,
    "stringId": "emote-apart",
    "name": "fallingapart",
    "nameAr": "تفكك وانكسار 🧩",
    "category": "action",
    "url": "https://high.rs/item?id=emote-apart&type=emote"
  },
  {
    "id": 93,
    "stringId": "emoji-thumbsup",
    "name": "thumbsup",
    "nameAr": "إبهام لأعلى وإعجاب 👍",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-thumbsup&type=emote"
  },
  {
    "id": 94,
    "stringId": "emoji-there",
    "name": "point",
    "nameAr": "إشارة وتوجيه بالأصبع ☝️",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-there&type=emote"
  },
  {
    "id": 95,
    "stringId": "emoji-sneeze",
    "name": "sneeze",
    "nameAr": "عطسة قوية 🤧",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-sneeze&type=emote"
  },
  {
    "id": 96,
    "stringId": "emoji-smirking",
    "name": "smirk",
    "nameAr": "ابتسامة ماكرة 😏",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-smirking&type=emote"
  },
  {
    "id": 97,
    "stringId": "emoji-sick",
    "name": "sick",
    "nameAr": "مرض وتعب 🤒",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-sick&type=emote"
  },
  {
    "id": 98,
    "stringId": "emoji-scared",
    "name": "gasp",
    "nameAr": "شهقة مفاجأة وذهول 😮",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-scared&type=emote"
  },
  {
    "id": 99,
    "stringId": "emoji-punch",
    "name": "punch",
    "nameAr": "لكمة مباشرة 🥊",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-punch&type=emote"
  },
  {
    "id": 100,
    "stringId": "emoji-pray",
    "name": "pray",
    "nameAr": "دعاء ورجاء 🙏",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-pray&type=emote"
  },
  {
    "id": 101,
    "stringId": "emoji-poop",
    "name": "stinky",
    "nameAr": "رائحة كريهة واشمئزاز 🦨",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-poop&type=emote"
  },
  {
    "id": 102,
    "stringId": "emoji-naughty",
    "name": "naughty",
    "nameAr": "مشاكسة شيطانية 😈",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-naughty&type=emote"
  },
  {
    "id": 103,
    "stringId": "emoji-mind-blown",
    "name": "mindblown",
    "nameAr": "انفجار العقل من الدهشة 🤯",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-mind-blown&type=emote"
  },
  {
    "id": 104,
    "stringId": "emoji-lying",
    "name": "lying",
    "nameAr": "استلقاء واسترخاء 🛌",
    "category": "pose",
    "url": "https://high.rs/item?id=emoji-lying&type=emote"
  },
  {
    "id": 105,
    "stringId": "emoji-halo",
    "name": "levitate",
    "nameAr": "طفو سحري في الهواء 🔮",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-halo&type=emote"
  },
  {
    "id": 106,
    "stringId": "emoji-hadoken",
    "name": "fireballlunge",
    "nameAr": "إطلاق كرة نارية حارقة 🔥",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-hadoken&type=emote"
  },
  {
    "id": 107,
    "stringId": "emoji-give-up",
    "name": "giveup",
    "nameAr": "استسلام ورفع اليدين 🏳️",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-give-up&type=emote"
  },
  {
    "id": 108,
    "stringId": "emoji-gagging",
    "name": "tummyache",
    "nameAr": "ألم في البطن ومغص 🤢",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-gagging&type=emote"
  },
  {
    "id": 109,
    "stringId": "emoji-dizzy",
    "name": "stunned",
    "nameAr": "صدمة وذهول تام 😳",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-dizzy&type=emote"
  },
  {
    "id": 110,
    "stringId": "emoji-crying",
    "name": "sob",
    "nameAr": "نحيب وبكاء مرير 😭",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-crying&type=emote"
  },
  {
    "id": 111,
    "stringId": "emoji-clapping",
    "name": "clap",
    "nameAr": "تصفيق وتشجيع 👏",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-clapping&type=emote"
  },
  {
    "id": 112,
    "stringId": "emoji-celebrate",
    "name": "raisetheroof",
    "nameAr": "ارفع السقف بالاحتفال 🙌",
    "category": "action",
    "url": "https://high.rs/item?id=emoji-celebrate&type=emote"
  },
  {
    "id": 113,
    "stringId": "emoji-arrogance",
    "name": "arrogance",
    "nameAr": "كبرياء وتكبر 🧐",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-arrogance&type=emote"
  },
  {
    "id": 114,
    "stringId": "emoji-angry",
    "name": "angry",
    "nameAr": "غضب شديد واحمرار 😡",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-angry&type=emote"
  },
  {
    "id": 115,
    "stringId": "dance-voguehands",
    "name": "voguehands",
    "nameAr": "حركات فوغ لليدين 🪞",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-voguehands&type=emote"
  },
  {
    "id": 116,
    "stringId": "dance-tiktok8",
    "name": "savagedance",
    "nameAr": "رقصة سافاج تيك توك 🔥",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-tiktok8&type=emote"
  },
  {
    "id": 117,
    "stringId": "dance-tiktok2",
    "name": "dontstartnow",
    "nameAr": "رقصة سافاج تيك توك 🔥",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-tiktok2&type=emote"
  },
  {
    "id": 118,
    "stringId": "dance-smoothwalk",
    "name": "smoothwalk",
    "nameAr": "مشية القمر السلسة 🌙",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-smoothwalk&type=emote"
  },
  {
    "id": 119,
    "stringId": "dance-singleladies",
    "name": "ringonit",
    "nameAr": "رقصة الخاتم سينجل ليديز 💍",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-singleladies&type=emote"
  },
  {
    "id": 120,
    "stringId": "dance-shoppingcart",
    "name": "letsgoshopping",
    "nameAr": "عربة التسوق شوبينغ 🛒",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-shoppingcart&type=emote"
  },
  {
    "id": 121,
    "stringId": "dance-russian",
    "name": "russian",
    "nameAr": "رقصة روسية شعبية 🇷🇺",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-russian&type=emote"
  },
  {
    "id": 122,
    "stringId": "dance-pennywise",
    "name": "pennywise",
    "nameAr": "رقصة بيني وايز المرعبة 🎈",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-pennywise&type=emote"
  },
  {
    "id": 123,
    "stringId": "dance-orangejustice",
    "name": "orangejuicedance",
    "nameAr": "رقصة أورانج جاستس 🍊",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-orangejustice&type=emote"
  },
  {
    "id": 124,
    "stringId": "dance-metal",
    "name": "rockout",
    "nameAr": "روك آوت وحماس الروك 🎸",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-metal&type=emote"
  },
  {
    "id": 125,
    "stringId": "dance-macarena",
    "name": "macarena",
    "nameAr": "رقصة ماكارينا الشهيرة 💃",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-macarena&type=emote"
  },
  {
    "id": 126,
    "stringId": "dance-handsup",
    "name": "handsintheair",
    "nameAr": "ارفع يديك في الهواء 🙌",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-handsup&type=emote"
  },
  {
    "id": 127,
    "stringId": "dance-duckwalk",
    "name": "duckwalk",
    "nameAr": "مشية البطة المضحكة 🦆",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-duckwalk&type=emote"
  },
  {
    "id": 128,
    "stringId": "dance-blackpink",
    "name": "kpopdance",
    "nameAr": "رقصة الكيبوب (Blackpink) ✨",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-blackpink&type=emote"
  },
  {
    "id": 129,
    "stringId": "dance-aerobics",
    "name": "pushups",
    "nameAr": "تمارين الأيروبيكس 🏃",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-aerobics&type=emote"
  },
  {
    "id": 130,
    "stringId": "emote-hyped",
    "name": "hyped",
    "nameAr": "رقصة الحماس الشديد 🔥",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-hyped&type=emote"
  },
  {
    "id": 131,
    "stringId": "dance-jinglebell",
    "name": "jinglebell",
    "nameAr": "رقصة جينغل بيل المبهجة 🔔",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-jinglebell&type=emote"
  },
  {
    "id": 132,
    "stringId": "idle-nervous",
    "name": "nervous",
    "nameAr": "توتر وقلق 😬",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-nervous&type=emote"
  },
  {
    "id": 133,
    "stringId": "idle-toilet",
    "name": "toilet",
    "nameAr": "حركة الذهاب للحمام 🚽",
    "category": "action",
    "url": "https://high.rs/item?id=idle-toilet&type=emote"
  },
  {
    "id": 134,
    "stringId": "emote-attention",
    "name": "attention",
    "nameAr": "وقفة الانتباه العسكري 🫡",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-attention&type=emote"
  },
  {
    "id": 135,
    "stringId": "emote-astronaut",
    "name": "astronaut",
    "nameAr": "حركة رائد الفضاء 🧑‍🚀",
    "category": "action",
    "url": "https://high.rs/item?id=emote-astronaut&type=emote"
  },
  {
    "id": 136,
    "stringId": "dance-zombie",
    "name": "dancezombie",
    "nameAr": "رقصة الزومبي 🧟",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-zombie&type=emote"
  },
  {
    "id": 137,
    "stringId": "emoji-ghost",
    "name": "ghost",
    "nameAr": "رقصة الشبح الخفيف 👻",
    "category": "dance",
    "url": "https://high.rs/item?id=emoji-ghost&type=emote"
  },
  {
    "id": 138,
    "stringId": "emote-hearteyes",
    "name": "hearteyes",
    "nameAr": "عيون القلوب والعشق 😍",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-hearteyes&type=emote"
  },
  {
    "id": 139,
    "stringId": "emote-swordfight",
    "name": "swordfight",
    "nameAr": "قتال ومبارزة بالسيوف ⚔️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-swordfight&type=emote"
  },
  {
    "id": 140,
    "stringId": "emote-timejump",
    "name": "timejump",
    "nameAr": "قفزة عبر الزمن ⏳",
    "category": "action",
    "url": "https://high.rs/item?id=emote-timejump&type=emote"
  },
  {
    "id": 141,
    "stringId": "emote-snake",
    "name": "snake",
    "nameAr": "رقصة الثعبان المرنة 🐍",
    "category": "action",
    "url": "https://high.rs/item?id=emote-snake&type=emote"
  },
  {
    "id": 142,
    "stringId": "emote-heartfingers",
    "name": "heartfingers",
    "nameAr": "أصابع القلب الكورية 🫰",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-heartfingers&type=emote"
  },
  {
    "id": 143,
    "stringId": "emote-heartshape",
    "name": "heartshape",
    "nameAr": "تشكيل قلب باليدين 🫶",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-heartshape&type=emote"
  },
  {
    "id": 144,
    "stringId": "emote-hug",
    "name": "hug",
    "nameAr": "عناق دافئ وحضن 🫂",
    "category": "action",
    "url": "https://high.rs/item?id=emote-hug&type=emote"
  },
  {
    "id": 145,
    "stringId": "emoji-eyeroll",
    "name": "eyeroll",
    "nameAr": "دحرجة العين بملل 🙄",
    "category": "expression",
    "url": "https://high.rs/item?id=emoji-eyeroll&type=emote"
  },
  {
    "id": 146,
    "stringId": "emote-embarrassed",
    "name": "embarrassed",
    "nameAr": "إحراج وخجل شديد 😳",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-embarrassed&type=emote"
  },
  {
    "id": 147,
    "stringId": "emote-float",
    "name": "float",
    "nameAr": "طفو خفيف في الفضاء ☁️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-float&type=emote"
  },
  {
    "id": 148,
    "stringId": "emote-telekinesis",
    "name": "telekinesis",
    "nameAr": "تحريك الأشياء عن بعد 🧠",
    "category": "action",
    "url": "https://high.rs/item?id=emote-telekinesis&type=emote"
  },
  {
    "id": 149,
    "stringId": "dance-sexy",
    "name": "sexydance",
    "nameAr": "رقصة استعراضية جذابة 💃",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-sexy&type=emote"
  },
  {
    "id": 150,
    "stringId": "emote-puppet",
    "name": "puppet",
    "nameAr": "حركة الدمية والعرائس 🎎",
    "category": "action",
    "url": "https://high.rs/item?id=emote-puppet&type=emote"
  },
  {
    "id": 151,
    "stringId": "idle-fighter",
    "name": "fighteridle",
    "nameAr": "وقفة المقاتل المحترف 🥋",
    "category": "pose",
    "url": "https://high.rs/item?id=idle-fighter&type=emote"
  },
  {
    "id": 152,
    "stringId": "dance-pinguin",
    "name": "penguindance",
    "nameAr": "رقصة البطريق الطريفة 🐧",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-pinguin&type=emote"
  },
  {
    "id": 153,
    "stringId": "dance-creepypuppet",
    "name": "creepypuppet",
    "nameAr": "دمية متحركة مخيفة 🤡",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-creepypuppet&type=emote"
  },
  {
    "id": 154,
    "stringId": "emote-sleigh",
    "name": "sleigh",
    "nameAr": "ركوب الزلاجة الثلجية 🛷",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-sleigh&type=emote"
  },
  {
    "id": 155,
    "stringId": "emote-maniac",
    "name": "maniac",
    "nameAr": "ضحك وجنون هستيري 🤪",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-maniac&type=emote"
  },
  {
    "id": 156,
    "stringId": "emote-energyball",
    "name": "energyball",
    "nameAr": "رمي كرة طاقة خارقة 🔮",
    "category": "action",
    "url": "https://high.rs/item?id=emote-energyball&type=emote"
  },
  {
    "id": 157,
    "stringId": "idle_singing",
    "name": "singing",
    "nameAr": "غناء بالمايك 🎤",
    "category": "action",
    "url": "https://high.rs/item?id=idle_singing&type=emote"
  },
  {
    "id": 158,
    "stringId": "emote-frog",
    "name": "frog",
    "nameAr": "حركة الضفدع اللطيفة 🐸",
    "category": "action",
    "url": "https://high.rs/item?id=emote-frog&type=emote"
  },
  {
    "id": 159,
    "stringId": "emote-cute",
    "name": "cute",
    "nameAr": "حركة كيوت ساحرة 💖",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-cute&type=emote"
  },
  {
    "id": 160,
    "stringId": "dance-tiktok9",
    "name": "tiktokdance9",
    "nameAr": "رقصة تيك توك 9 🎶",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-tiktok9&type=emote"
  },
  {
    "id": 161,
    "stringId": "dance-weird",
    "name": "weirddance",
    "nameAr": "رقصة غريبة وطريفة 🕺",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-weird&type=emote"
  },
  {
    "id": 162,
    "stringId": "dance-tiktok10",
    "name": "tiktokdance10",
    "nameAr": "رقصة تيك توك 10 🎵",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-tiktok10&type=emote"
  },
  {
    "id": 163,
    "stringId": "emote-pose7",
    "name": "pose7",
    "nameAr": "وضعية تصوير عصرية 7 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose7&type=emote"
  },
  {
    "id": 164,
    "stringId": "emote-pose8",
    "name": "pose8",
    "nameAr": "وضعية تصوير موديل 8 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose8&type=emote"
  },
  {
    "id": 165,
    "stringId": "idle-dance-casual",
    "name": "casualdance",
    "nameAr": "رقصة كاجوال مريحة 🕺",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-dance-casual&type=emote"
  },
  {
    "id": 166,
    "stringId": "emote-pose1",
    "name": "pose1",
    "nameAr": "وضعية تصوير عصرية 1 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose1&type=emote"
  },
  {
    "id": 167,
    "stringId": "emote-pose3",
    "name": "pose3",
    "nameAr": "وضعية تصوير عصرية 3 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose3&type=emote"
  },
  {
    "id": 168,
    "stringId": "emote-pose5",
    "name": "pose5",
    "nameAr": "وضعية تصوير عصرية 5 📸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose5&type=emote"
  },
  {
    "id": 169,
    "stringId": "emote-cutey",
    "name": "cutey",
    "nameAr": "حركة كيوتي دلوعة 🥰",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-cutey&type=emote"
  },
  {
    "id": 170,
    "stringId": "emote-punkguitar",
    "name": "punkguitar",
    "nameAr": "عزف غيتار البانك 🎸",
    "category": "action",
    "url": "https://high.rs/item?id=emote-punkguitar&type=emote"
  },
  {
    "id": 171,
    "stringId": "emote-zombierun",
    "name": "zombierun",
    "nameAr": "ركضة الزومبي المرعبة 🧟",
    "category": "action",
    "url": "https://high.rs/item?id=emote-zombierun&type=emote"
  },
  {
    "id": 172,
    "stringId": "emote-fashionista",
    "name": "fashionista",
    "nameAr": "أناقة الفاشونيستا 👒",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-fashionista&type=emote"
  },
  {
    "id": 173,
    "stringId": "emote-gravity",
    "name": "gravity",
    "nameAr": "انعدام الجاذبية الكونية 🌌",
    "category": "action",
    "url": "https://high.rs/item?id=emote-gravity&type=emote"
  },
  {
    "id": 174,
    "stringId": "dance-icecream",
    "name": "icecreamdance",
    "nameAr": "رقصة الآيس كريم اللذيذة 🍦",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-icecream&type=emote"
  },
  {
    "id": 175,
    "stringId": "dance-wrong",
    "name": "wrongdance",
    "nameAr": "الرقصة الخاطئة المضحكة 🙃",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-wrong&type=emote"
  },
  {
    "id": 176,
    "stringId": "idle-uwu",
    "name": "uwu",
    "nameAr": "حركة أوو لطيفة UwU 🥺",
    "category": "expression",
    "url": "https://high.rs/item?id=idle-uwu&type=emote"
  },
  {
    "id": 177,
    "stringId": "idle-dance-tiktok4",
    "name": "tiktokdance4",
    "nameAr": "رقصة تيك توك 4 🎶",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-dance-tiktok4&type=emote"
  },
  {
    "id": 178,
    "stringId": "emote-shy2",
    "name": "advancedshy",
    "nameAr": "خجل متقدم ونعومة 🌸",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-shy2&type=emote"
  },
  {
    "id": 179,
    "stringId": "dance-anime",
    "name": "anime_dance",
    "nameAr": "رقصة الأنمي اليابانية 🎌",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-anime&type=emote"
  },
  {
    "id": 180,
    "stringId": "dance-kawai",
    "name": "kawaii",
    "nameAr": "رقصة كاواي اليابانية 🎀",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-kawai&type=emote"
  },
  {
    "id": 181,
    "stringId": "idle-wild",
    "name": "scritchy",
    "nameAr": "حك الرأس والحيرة 🐈",
    "category": "action",
    "url": "https://high.rs/item?id=idle-wild&type=emote"
  },
  {
    "id": 182,
    "stringId": "emote-iceskating",
    "name": "iceskating",
    "nameAr": "تزلج على الجليد ⛸️",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-iceskating&type=emote"
  },
  {
    "id": 183,
    "stringId": "emote-pose6",
    "name": "surprisebig",
    "nameAr": "وقفة غاية في الأناقة 💎",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose6&type=emote"
  },
  {
    "id": 184,
    "stringId": "emote-celebrationstep",
    "name": "celebrationstep",
    "nameAr": "خطوات احتفالية مبهجة 🎉",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-celebrationstep&type=emote"
  },
  {
    "id": 185,
    "stringId": "emote-creepycute",
    "name": "creepycute",
    "nameAr": "كيوت مرعب وظريف 🖤",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-creepycute&type=emote"
  },
  {
    "id": 186,
    "stringId": "emote-frustrated",
    "name": "frustrated",
    "nameAr": "إحباط وتوتر عصبي 😣",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-frustrated&type=emote"
  },
  {
    "id": 187,
    "stringId": "emote-pose10",
    "name": "pose10",
    "nameAr": "وضعية تصوير عصرية 10 🕶️",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose10&type=emote"
  },
  {
    "id": 188,
    "stringId": "sit-relaxed",
    "name": "sitrelaxed",
    "nameAr": "جلوس مسترخي ومريح 🧘",
    "category": "pose",
    "url": "https://high.rs/item?id=sit-relaxed&type=emote"
  },
  {
    "id": 189,
    "stringId": "sit-open",
    "name": "laidback",
    "nameAr": "جلوس مسترخي ومريح 🧘",
    "category": "pose",
    "url": "https://high.rs/item?id=sit-open&type=emote"
  },
  {
    "id": 190,
    "stringId": "emote-stargaze",
    "name": "stargaze",
    "nameAr": "تأمل النجوم والفضاء 🔭",
    "category": "action",
    "url": "https://high.rs/item?id=emote-stargaze&type=emote"
  },
  {
    "id": 191,
    "stringId": "emote-slap",
    "name": "slap",
    "nameAr": "صفعة خفيفة مرحة 🖐️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-slap&type=emote"
  },
  {
    "id": 192,
    "stringId": "emote-boxer",
    "name": "boxer",
    "nameAr": "ملاكمة وتسديد لكمات 🥊",
    "category": "action",
    "url": "https://high.rs/item?id=emote-boxer&type=emote"
  },
  {
    "id": 193,
    "stringId": "emote-headblowup",
    "name": "headblowup",
    "nameAr": "انفجار الرأس من التفكير 💥",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-headblowup&type=emote"
  },
  {
    "id": 194,
    "stringId": "idle-dance-tiktok7",
    "name": "tiktok7",
    "nameAr": "رقصة تيك توك 7 🕺",
    "category": "dance",
    "url": "https://high.rs/item?id=idle-dance-tiktok7&type=emote"
  },
  {
    "id": 195,
    "stringId": "emote-shrink",
    "name": "shrink",
    "nameAr": "انكماش وصغر الحجم 🔬",
    "category": "action",
    "url": "https://high.rs/item?id=emote-shrink&type=emote"
  },
  {
    "id": 196,
    "stringId": "emote-pose9",
    "name": "ditzypose",
    "nameAr": "وضعية تصوير عفوية 💁",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose9&type=emote"
  },
  {
    "id": 197,
    "stringId": "emote-teleporting",
    "name": "teleporting",
    "nameAr": "طاقة الانتقال اللحظي ⚡",
    "category": "action",
    "url": "https://high.rs/item?id=emote-teleporting&type=emote"
  },
  {
    "id": 198,
    "stringId": "dance-touch",
    "name": "touch",
    "nameAr": "رقصة اللمسة والتناغم 💫",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-touch&type=emote"
  },
  {
    "id": 199,
    "stringId": "idle-guitar",
    "name": "airguitar",
    "nameAr": "عزف غيتار هوائي 🎸",
    "category": "action",
    "url": "https://high.rs/item?id=idle-guitar&type=emote"
  },
  {
    "id": 200,
    "stringId": "emote-gift",
    "name": "thisisforyou",
    "nameAr": "هذه الهدية لك 🎁",
    "category": "action",
    "url": "https://high.rs/item?id=emote-gift&type=emote"
  },
  {
    "id": 201,
    "stringId": "dance-employee",
    "name": "pushit",
    "nameAr": "رقصة بوش إت الحماسية 💥",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-employee&type=emote"
  },
  {
    "id": 202,
    "stringId": "emote-kissing",
    "name": "sweetsmooch",
    "nameAr": "قبلة حلوة ناعمة 💋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-kissing&type=emote"
  },
  {
    "id": 203,
    "stringId": "dance-tiktok11",
    "name": "tiktok11",
    "nameAr": "رقصة دونت ستارت ناو 🎶",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-tiktok11&type=emote"
  },
  {
    "id": 204,
    "stringId": "emote-cutesalute",
    "name": "cutesalute",
    "nameAr": "تحية عسكرية لطيفة 🫡",
    "category": "action",
    "url": "https://high.rs/item?id=emote-cutesalute&type=emote"
  },
  {
    "id": 205,
    "stringId": "emote-salute",
    "name": "salut",
    "nameAr": "تحية رسمية مهيبة 🎖️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-salute&type=emote"
  },
  {
    "id": 206,
    "stringId": "idle_tough",
    "name": "tough",
    "nameAr": "وقفة الشجاعة والقوة 💪",
    "category": "pose",
    "url": "https://high.rs/item?id=idle_tough&type=emote"
  },
  {
    "id": 207,
    "stringId": "emote-fail3",
    "name": "fail3",
    "nameAr": "فشل مضحك وسقوط 🤦",
    "category": "action",
    "url": "https://high.rs/item?id=emote-fail3&type=emote"
  },
  {
    "id": 208,
    "stringId": "emote-theatrical-test",
    "name": "theatricaltest",
    "nameAr": "أداء مسرحي تمثيلي 🎭",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-theatrical-test&type=emote"
  },
  {
    "id": 209,
    "stringId": "run-vertical",
    "name": "runvertical",
    "nameAr": "ركض عمودي للأعلى 🏃‍♂️",
    "category": "action",
    "url": "https://high.rs/item?id=run-vertical&type=emote"
  },
  {
    "id": 210,
    "stringId": "emote-receive-disappointed",
    "name": "disappointed",
    "nameAr": "خيبة أمل وحزن 😞",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-receive-disappointed&type=emote"
  },
  {
    "id": 211,
    "stringId": "walk-vertical",
    "name": "walkvertical",
    "nameAr": "مشية رأسية صاعدة 🧗",
    "category": "action",
    "url": "https://high.rs/item?id=walk-vertical&type=emote"
  },
  {
    "id": 212,
    "stringId": "emote-confused2",
    "name": "confused2",
    "nameAr": "حيرة مضاعفة 🤔",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-confused2&type=emote"
  },
  {
    "id": 213,
    "stringId": "mining-mine",
    "name": "mine",
    "nameAr": "تنقيب وتعدين بالفأس ⛏️",
    "category": "action",
    "url": "https://high.rs/item?id=mining-mine&type=emote"
  },
  {
    "id": 214,
    "stringId": "mining-success",
    "name": "miningsuccess",
    "nameAr": "نجاح التعدين والذهب 💎",
    "category": "action",
    "url": "https://high.rs/item?id=mining-success&type=emote"
  },
  {
    "id": 215,
    "stringId": "mining-fail",
    "name": "miningfail",
    "nameAr": "فشل التعدين وكسر الفأس 💥",
    "category": "action",
    "url": "https://high.rs/item?id=mining-fail&type=emote"
  },
  {
    "id": 216,
    "stringId": "fishing-pull",
    "name": "fishingpull",
    "nameAr": "سحب صنارة الصيد 🎣",
    "category": "action",
    "url": "https://high.rs/item?id=fishing-pull&type=emote"
  },
  {
    "id": 217,
    "stringId": "fishing-idle",
    "name": "fishing",
    "nameAr": "صيد السمك بهدوء 🐟",
    "category": "action",
    "url": "https://high.rs/item?id=fishing-idle&type=emote"
  },
  {
    "id": 218,
    "stringId": "fishing-cast",
    "name": "fishingcast",
    "nameAr": "رمي خيط الصيد 🎣",
    "category": "action",
    "url": "https://high.rs/item?id=fishing-cast&type=emote"
  },
  {
    "id": 219,
    "stringId": "fishing-pull-small",
    "name": "catch",
    "nameAr": "صيد سمكة كبيرة 🐠",
    "category": "action",
    "url": "https://high.rs/item?id=fishing-pull-small&type=emote"
  },
  {
    "id": 220,
    "stringId": "dance-hipshake",
    "name": "hipshake",
    "nameAr": "هز الخصر والإيقاع 💃",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-hipshake&type=emote"
  },
  {
    "id": 221,
    "stringId": "dance-fruity",
    "name": "fruity",
    "nameAr": "رقصة فروتي المنعشة 🍇",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-fruity&type=emote"
  },
  {
    "id": 222,
    "stringId": "dance-cheerleader",
    "name": "cheer",
    "nameAr": "تشجيع المشجعين 📣",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-cheerleader&type=emote"
  },
  {
    "id": 223,
    "stringId": "dance-tiktok14",
    "name": "magnetic",
    "nameAr": "جاذبية مغناطيسية 🧲",
    "category": "action",
    "url": "https://high.rs/item?id=dance-tiktok14&type=emote"
  },
  {
    "id": 224,
    "stringId": "emote-looping",
    "name": "fairytwirl",
    "nameAr": "دوران الجنية الساحر 🧚",
    "category": "action",
    "url": "https://high.rs/item?id=emote-looping&type=emote"
  },
  {
    "id": 225,
    "stringId": "idle-floating",
    "name": "fairyfloat",
    "nameAr": "طفو الجنيات في الهواء ✨",
    "category": "action",
    "url": "https://high.rs/item?id=idle-floating&type=emote"
  },
  {
    "id": 226,
    "stringId": "dance-wild",
    "name": "karma",
    "nameAr": "رقصة الكارما الحماسية 🔥",
    "category": "dance",
    "url": "https://high.rs/item?id=dance-wild&type=emote"
  },
  {
    "id": 227,
    "stringId": "emote-howl",
    "name": "moonlithowl",
    "nameAr": "عواء تحت ضوء القمر 🌕",
    "category": "action",
    "url": "https://high.rs/item?id=emote-howl&type=emote"
  },
  {
    "id": 228,
    "stringId": "idle-howl",
    "name": "howl",
    "nameAr": "عواء الذئب 🐺",
    "category": "action",
    "url": "https://high.rs/item?id=idle-howl&type=emote"
  },
  {
    "id": 229,
    "stringId": "emote-trampoline",
    "name": "trampoline",
    "nameAr": "قفز على الترامبولين 🤸",
    "category": "action",
    "url": "https://high.rs/item?id=emote-trampoline&type=emote"
  },
  {
    "id": 230,
    "stringId": "emote-launch",
    "name": "launch",
    "nameAr": "إطلاق وانطلاق سريع 🚀",
    "category": "action",
    "url": "https://high.rs/item?id=emote-launch&type=emote"
  },
  {
    "id": 231,
    "stringId": "emote-stargazer",
    "name": "stargazing",
    "nameAr": "مراقب النجوم والأبراج 🌌",
    "category": "action",
    "url": "https://high.rs/item?id=emote-stargazer&type=emote"
  },
  {
    "id": 232,
    "stringId": "emote-holding-hot-cocoa",
    "name": "hotcocoa",
    "nameAr": "شرب كاكاو ساخن لذيذ ☕",
    "category": "action",
    "url": "https://high.rs/item?id=emote-holding-hot-cocoa&type=emote"
  },
  {
    "id": 233,
    "stringId": "emote-mittens",
    "name": "mittens",
    "nameAr": "ارتداء القفازات الدافئة 🧤",
    "category": "action",
    "url": "https://high.rs/item?id=emote-mittens&type=emote"
  },
  {
    "id": 234,
    "stringId": "emote-pose-sit",
    "name": "groundsit",
    "nameAr": "جلوس هادئ على الأرض 🧘‍♂️",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-sit&type=emote"
  },
  {
    "id": 235,
    "stringId": "emote-pose-stand1",
    "name": "coolstand",
    "nameAr": "وقفة كول واثقة 😎",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-stand1&type=emote"
  },
  {
    "id": 236,
    "stringId": "emote-pose-goth1",
    "name": "gothpose1",
    "nameAr": "وضعية غوثيك داكنة 1 🖤",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-goth1&type=emote"
  },
  {
    "id": 237,
    "stringId": "emote-pose-goth2",
    "name": "gothpose2",
    "nameAr": "وضعية غوثيك داكنة 2 🦇",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-goth2&type=emote"
  },
  {
    "id": 238,
    "stringId": "emote-pose-goth3",
    "name": "gothpose3",
    "nameAr": "وضعية غوثيك داكنة 3 🕸️",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-goth3&type=emote"
  },
  {
    "id": 239,
    "stringId": "emote-bloomify-pose1",
    "name": "bloompose1",
    "nameAr": "وضعية الزهور 1 🌸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-bloomify-pose1&type=emote"
  },
  {
    "id": 240,
    "stringId": "emote-bloomify-pose2",
    "name": "bloompose2",
    "nameAr": "وضعية الزهور 2 🌷",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-bloomify-pose2&type=emote"
  },
  {
    "id": 241,
    "stringId": "emote-bloomify-pose3",
    "name": "bloompose3",
    "nameAr": "وضعية الزهور 3 💐",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-bloomify-pose3&type=emote"
  },
  {
    "id": 242,
    "stringId": "emote-sugarbite-pose1",
    "name": "sugarpose1",
    "nameAr": "وضعية شوجر حلوة 1 🍬",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-sugarbite-pose1&type=emote"
  },
  {
    "id": 243,
    "stringId": "emote-sugarbite-pose2",
    "name": "sugarpose2",
    "nameAr": "وضعية شوجر حلوة 2 🍭",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-sugarbite-pose2&type=emote"
  },
  {
    "id": 244,
    "stringId": "emote-sugarbite-pose3",
    "name": "sugarpose3",
    "nameAr": "وضعية شوجر حلوة 3 🧁",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-sugarbite-pose3&type=emote"
  },
  {
    "id": 245,
    "stringId": "emote-punkandlaces-pose1",
    "name": "punkpose1",
    "nameAr": "وضعية روك بانك 1 🎸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-punkandlaces-pose1&type=emote"
  },
  {
    "id": 246,
    "stringId": "emote-punkandlaces-pose2",
    "name": "punkpose2",
    "nameAr": "وضعية روك بانك 2 🎸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-punkandlaces-pose2&type=emote"
  },
  {
    "id": 247,
    "stringId": "emote-punkandlaces-pose3",
    "name": "punkpose3",
    "nameAr": "وضعية روك بانك 3 ⚡",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-punkandlaces-pose3&type=emote"
  },
  {
    "id": 248,
    "stringId": "emote-offdutyangels-backoff",
    "name": "back off",
    "nameAr": "تراجع وابتعد للخلف ✋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-offdutyangels-backoff&type=emote"
  },
  {
    "id": 249,
    "stringId": "emote-offdutyangels-comehere",
    "name": "come here",
    "nameAr": "تعال إلى هنا ودعوة 👉",
    "category": "action",
    "url": "https://high.rs/item?id=emote-offdutyangels-comehere&type=emote"
  },
  {
    "id": 250,
    "stringId": "emote-kawaiipose",
    "name": "kawaiipose",
    "nameAr": "وقفة كاواي يابانية 🌸",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-kawaiipose&type=emote"
  },
  {
    "id": 251,
    "stringId": "emote-collab-celebrate-right",
    "name": "celebrateright",
    "nameAr": "احتفال ثنائي يمين 🎊",
    "category": "action",
    "url": "https://high.rs/item?id=emote-collab-celebrate-right&type=emote"
  },
  {
    "id": 252,
    "stringId": "emote-shy",
    "name": "shy",
    "nameAr": "خجل واستحياء 🙈",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-shy&type=emote"
  },
  {
    "id": 253,
    "stringId": "emote-tired",
    "name": "tired",
    "nameAr": "تعب ونعاس 🥱",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-tired&type=emote"
  },
  {
    "id": 254,
    "stringId": "emote-kissing-bound",
    "name": "smooch",
    "nameAr": "قبلة سموتش مع صوت 💋",
    "category": "action",
    "url": "https://high.rs/item?id=emote-kissing-bound&type=emote"
  },
  {
    "id": 255,
    "stringId": "emote-celebrate",
    "name": "party",
    "nameAr": "حفلة ورقص بارتي 🪅",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-celebrate&type=emote"
  },
  {
    "id": 256,
    "stringId": "emote-coolguy",
    "name": "coolguy",
    "nameAr": "شخص رائع ونظارات كول 😎",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-coolguy&type=emote"
  },
  {
    "id": 257,
    "stringId": "emote-rifle-throw",
    "name": "riflethrow",
    "nameAr": "رمي واستعراض البندقية 🎖️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-rifle-throw&type=emote"
  },
  {
    "id": 258,
    "stringId": "emote-swing-sneak-Idle",
    "name": "swingsneakidle",
    "nameAr": "تسلل حذر وهدوء 🤫",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-swing-sneak-Idle&type=emote"
  },
  {
    "id": 259,
    "stringId": "emote-swing-net-3",
    "name": "swingnet3",
    "nameAr": "تلويح الشبكة 3 🥅",
    "category": "action",
    "url": "https://high.rs/item?id=emote-swing-net-3&type=emote"
  },
  {
    "id": 260,
    "stringId": "emote-swing-celebrate",
    "name": "swingcelebrate",
    "nameAr": "احتفال تأرجح ممتع 🎈",
    "category": "action",
    "url": "https://high.rs/item?id=emote-swing-celebrate&type=emote"
  },
  {
    "id": 261,
    "stringId": "emote-swing-net-2",
    "name": "swingnet2",
    "nameAr": "تلويح الشبكة 2 🏸",
    "category": "action",
    "url": "https://high.rs/item?id=emote-swing-net-2&type=emote"
  },
  {
    "id": 262,
    "stringId": "emote-swing-net",
    "name": "swingnet",
    "nameAr": "صيد وتلويح بالشبكة 🕸️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-swing-net&type=emote"
  },
  {
    "id": 263,
    "stringId": "sit-idle-sleep",
    "name": "idlesleep",
    "nameAr": "نوم مستمر على الأرض 💤",
    "category": "pose",
    "url": "https://high.rs/item?id=sit-idle-sleep&type=emote"
  },
  {
    "id": 264,
    "stringId": "emote-yoga-treePose",
    "name": "yoga",
    "nameAr": "تمارين اليوغا والتأمل 🧘‍♀️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-yoga-treePose&type=emote"
  },
  {
    "id": 265,
    "stringId": "emote-yoga-warrior2",
    "name": "yogawarrior",
    "nameAr": "وضعية المحارب باليوغا ⚔️",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-yoga-warrior2&type=emote"
  },
  {
    "id": 266,
    "stringId": "emote-yoga-warrior3",
    "name": "yogawarrior3",
    "nameAr": "وضعية المحارب 3 باليوغا 🏹",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-yoga-warrior3&type=emote"
  },
  {
    "id": 267,
    "stringId": "emote-pose-stand2",
    "name": "stand2",
    "nameAr": "وقفة طبيعية متزنة 2 🧍",
    "category": "pose",
    "url": "https://high.rs/item?id=emote-pose-stand2&type=emote"
  },
  {
    "id": 268,
    "stringId": "emote-rainstruck-fail",
    "name": "stormmood",
    "nameAr": "مزاج العاصفة الرعدية ⛈️",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-rainstruck-fail&type=emote"
  },
  {
    "id": 269,
    "stringId": "emote-rainstruck-success",
    "name": "stormgroove",
    "nameAr": "رقصة غروف العاصفة ⚡",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-rainstruck-success&type=emote"
  },
  {
    "id": 270,
    "stringId": "emote-meditate-idle",
    "name": "zen",
    "nameAr": "تأمل زن والسكينة 🧘‍♂️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-meditate-idle&type=emote"
  },
  {
    "id": 271,
    "stringId": "emote-sixseven",
    "name": "sixseven",
    "nameAr": "رقصة سيكس سيفن الإيقاعية 💃",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-sixseven&type=emote"
  },
  {
    "id": 272,
    "stringId": "emote-scuba-dance",
    "name": "scubadance",
    "nameAr": "رقصة الغوص سكوبا 🤿",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-scuba-dance&type=emote"
  },
  {
    "id": 273,
    "stringId": "emote-wink-star",
    "name": "emote-wink-star",
    "nameAr": "غمزة نجمية متألقة ✨",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-wink-star&type=emote"
  },
  {
    "id": 274,
    "stringId": "emote-cloud-idle",
    "name": "head in clouds",
    "nameAr": "رأس في السحاب وتأمل ☁️",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-cloud-idle&type=emote"
  },
  {
    "id": 275,
    "stringId": "emote-solo-pumpkindance-left",
    "name": "pumpkindance",
    "nameAr": "رقصة قرع الهالوين 🎃",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-solo-pumpkindance-left&type=emote"
  },
  {
    "id": 276,
    "stringId": "emote-collab-pumpkindance-left",
    "name": "pumpkindancetogether",
    "nameAr": "رقصة القرع الثنائية 🎃🎃",
    "category": "dance",
    "url": "https://high.rs/item?id=emote-collab-pumpkindance-left&type=emote"
  },
  {
    "id": 277,
    "stringId": "emote-jumpscared1",
    "name": "scaredtodeath",
    "nameAr": "ميت من الرعب والخوف 😱",
    "category": "expression",
    "url": "https://high.rs/item?id=emote-jumpscared1&type=emote"
  },
  {
    "id": 278,
    "stringId": "emote-jumpscared2",
    "name": "boogotyou",
    "nameAr": "بوو مسكتك بالمفاجأة 👻",
    "category": "action",
    "url": "https://high.rs/item?id=emote-jumpscared2&type=emote"
  },
  {
    "id": 279,
    "stringId": "emote-jumpscared3",
    "name": "theexorcism",
    "nameAr": "طرد الأرواح الشريرة 🕯️",
    "category": "action",
    "url": "https://high.rs/item?id=emote-jumpscared3&type=emote"
  },
  {
    "id": 280,
    "stringId": "emote-summoning",
    "name": "summoning",
    "nameAr": "استدعاء وسحر قديم 🔮",
    "category": "action",
    "url": "https://high.rs/item?id=emote-summoning&type=emote"
  }
];

export const EMOTE_CATEGORIES = [
  { id: 'all', nameAr: 'جميع الرقصات والحركات (280 رقصة)' },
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

// All Highrise emotes can be triggered and played by bots for players in the room.
export const KNOWN_PAID_EMOTES = new Set<string>();

export function isPaidHighriseEmote(emoteStringId?: string | null): boolean {
  return false;
}
