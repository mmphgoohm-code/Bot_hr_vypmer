import { NEW_50_OUTFIT_PRESETS } from './newOutfits50';
import { NEW_50_OUTFIT_PRESETS_PART2 } from './newOutfits50_part2';
import { NEW_50_OUTFIT_PRESETS_PART3 } from './newOutfits50_part3';

export interface OutfitItemDef {
  id: string;
  nameAr: string;
  category: string;
  url: string;
  name?: string;
  rarity?: string;
}

export interface OutfitPreset {
  id: string;
  num?: number;
  name: string;
  nameAr?: string;
  rawName?: string;
  description: string;
  items: OutfitItemDef[];
  itemIds?: string[];
  isCustom?: boolean;
  category?: 'all' | 'men' | 'women' | 'formal' | 'casual' | 'fantasy' | 'custom' | 'summer' | 'winter' | 'sport';
  createdBy?: string;
}

export const HOTEL_MAN_OUTFIT: OutfitPreset = {
  "id": "hotel_man_set",
  "num": 1,
  "name": "رجل فندق 🏨👔",
  "rawName": "رجل فندق 🏨👔",
  "description": "طقم رجل فندق الأنيق والراقي بسترة سوداء مفتوحة، معطف النزهة، نظارات بيضاء، بنطال سليم وأحذية جلدية.",
  "category": "men",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022blackblazershirtopen",
    "bag-n_junepicnicskypassudc2023cozypicnicshirt",
    "pants-n_weddingbubblegrab2022blackcigarettepants",
    "shoes-n_westerncountrymusic2021darkleathershoes",
    "glasses-n_room12019halfrimwhite",
    "watch-n_room12019watch",
    "hair_front-n_casualteenskypass2021shortcurls",
    "hair_back-n_casualteenskypass2021shortcurls",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022blackblazershirtopen",
      "nameAr": "Evening Ceremony Blazer (قميص / جاكيت)",
      "name": "Evening Ceremony Blazer",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022blackblazershirtopen&type=clothing"
    },
    {
      "id": "bag-n_junepicnicskypassudc2023cozypicnicshirt",
      "nameAr": "Gray Picnic Plaid (حقيبة / معطف)",
      "name": "Gray Picnic Plaid",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_junepicnicskypassudc2023cozypicnicshirt&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022blackcigarettepants",
      "nameAr": "Thicc Cigarette Pants (بنطال)",
      "name": "Thicc Cigarette Pants",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022blackcigarettepants&type=clothing"
    },
    {
      "id": "shoes-n_westerncountrymusic2021darkleathershoes",
      "nameAr": "Dark Leather Shoes (أحذية)",
      "name": "Dark Leather Shoes",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_westerncountrymusic2021darkleathershoes&type=clothing"
    },
    {
      "id": "glasses-n_room12019halfrimwhite",
      "nameAr": "White Half Rim Glasses (نظارات)",
      "name": "White Half Rim Glasses",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019halfrimwhite&type=clothing"
    },
    {
      "id": "watch-n_room12019watch",
      "nameAr": "Basic Watch (ساعة / سوار)",
      "name": "Basic Watch",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_room12019watch&type=clothing"
    },
    {
      "id": "hair_front-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves (شعر أمامي)",
      "name": "Casual Messy Waves",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "hair_back-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves Back (شعر خلفي)",
      "name": "Casual Messy Waves Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const NAVY_SWIMWEAR_OUTFIT: OutfitPreset = {
  "id": "navy_swimwear_set",
  "num": 2,
  "name": "طقم بحري 🌊🖤",
  "rawName": "طقم بحري 🌊🖤",
  "description": "طقم بحري صيفي أنيق بتوب وبيكيني أسود متناسق، نظارات دائرية سوداء وصندل ناعم.",
  "category": "summer",
  "itemIds": [
    "body-flesh",
    "shirt-n_swimwear2018blackhaltertop",
    "pants-n_swimwear2018blacktiebikinibottom",
    "shoes-n_room12019sandalsblack",
    "glasses-n_room12019circleshades",
    "hair_front-n_octhrsupport2024halfgrabshort",
    "hair_back-n_octhrsupport2024halfgrabshort",
    "eye-n_octhrsupport2024almond",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose",
    "blush-n_salonshop2018blush"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_swimwear2018blackhaltertop",
      "nameAr": "Black Halter Bikini (قميص / جاكيت)",
      "name": "Black Halter Bikini",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_swimwear2018blackhaltertop&type=clothing"
    },
    {
      "id": "pants-n_swimwear2018blacktiebikinibottom",
      "nameAr": "Black Tie Bikini (بنطال)",
      "name": "Black Tie Bikini",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_swimwear2018blacktiebikinibottom&type=clothing"
    },
    {
      "id": "shoes-n_room12019sandalsblack",
      "nameAr": "Basic Black Sandals  (أحذية)",
      "name": "Basic Black Sandals ",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room12019sandalsblack&type=clothing"
    },
    {
      "id": "glasses-n_room12019circleshades",
      "nameAr": "Plain Black Circular Shades (نظارات)",
      "name": "Plain Black Circular Shades",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019circleshades&type=clothing"
    },
    {
      "id": "hair_front-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls (شعر أمامي)",
      "name": "Oopsie Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "hair_back-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls Back (شعر خلفي)",
      "name": "Oopsie Curls Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "eye-n_octhrsupport2024almond",
      "nameAr": "Bright & Busy Eyes (عيون)",
      "name": "Bright & Busy Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018blush",
      "nameAr": "Soft Blush (أحمر خدود)",
      "name": "Soft Blush",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018blush&type=clothing"
    }
  ]
};

export const BLACK_SUIT_MAN_OUTFIT: OutfitPreset = {
  "id": "black_suit_man_set",
  "num": 3,
  "name": "رجل بدلة اسود 🖤🌹",
  "rawName": "رجل بدلة اسود 🖤🌹",
  "description": "بدلة مسائية سوداء فاخرة مع حذاء جلدي كلاسيكي، وردة بيضاء باليد، وساعة أنيقة.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022blackblazershirtopen",
    "pants-n_weddingbubblegrab2022blackcigarettepants",
    "shoes-n_westerncountrymusic2021darkleathershoes",
    "handbag-n_room22019rose",
    "glasses-n_room12019halfrimblack",
    "watch-n_room12019watch",
    "hair_front-n_periodromancegrab2021romanceshorthair",
    "hair_back-n_periodromancegrab2021romanceshorthair",
    "eye-m_01bs",
    "eyebrow-n_05",
    "mouth-n_02",
    "nose-n_21"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022blackblazershirtopen",
      "nameAr": "Evening Ceremony Blazer (قميص / جاكيت)",
      "name": "Evening Ceremony Blazer",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022blackblazershirtopen&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022blackcigarettepants",
      "nameAr": "Thicc Cigarette Pants (بنطال)",
      "name": "Thicc Cigarette Pants",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022blackcigarettepants&type=clothing"
    },
    {
      "id": "shoes-n_westerncountrymusic2021darkleathershoes",
      "nameAr": "Dark Leather Shoes (أحذية)",
      "name": "Dark Leather Shoes",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_westerncountrymusic2021darkleathershoes&type=clothing"
    },
    {
      "id": "handbag-n_room22019rose",
      "nameAr": "White Rose (إكسسوار يد)",
      "name": "White Rose",
      "category": "إكسسوار يد",
      "rarity": "common",
      "url": "https://high.rs/item?id=handbag-n_room22019rose&type=clothing"
    },
    {
      "id": "glasses-n_room12019halfrimblack",
      "nameAr": "Black Half Rim Glasses (نظارات)",
      "name": "Black Half Rim Glasses",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019halfrimblack&type=clothing"
    },
    {
      "id": "watch-n_room12019watch",
      "nameAr": "Basic Watch (ساعة / سوار)",
      "name": "Basic Watch",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_room12019watch&type=clothing"
    },
    {
      "id": "hair_front-n_periodromancegrab2021romanceshorthair",
      "nameAr": "Dashing Duke Hair  (شعر أمامي)",
      "name": "Dashing Duke Hair ",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_periodromancegrab2021romanceshorthair&type=clothing"
    },
    {
      "id": "hair_back-n_periodromancegrab2021romanceshorthair",
      "nameAr": "Dashing Duke Hair Back (شعر خلفي)",
      "name": "Dashing Duke Hair Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_periodromancegrab2021romanceshorthair&type=clothing"
    },
    {
      "id": "eye-m_01bs",
      "nameAr": "m_01bs (عيون)",
      "name": "m_01bs",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_01bs&type=clothing"
    },
    {
      "id": "eyebrow-n_05",
      "nameAr": "Sleek Brows (حواجب)",
      "name": "Sleek Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_05&type=clothing"
    },
    {
      "id": "mouth-n_02",
      "nameAr": "The Gentleman (فم / شفاه)",
      "name": "The Gentleman",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_02&type=clothing"
    },
    {
      "id": "nose-n_21",
      "nameAr": "Brick Nose (أنف)",
      "name": "Brick Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_21&type=clothing"
    }
  ]
};

export const BOY_BLACK_JACKET_OUTFIT: OutfitPreset = {
  "id": "boy_black_jacket_set",
  "num": 4,
  "name": "طقم ولد جاكيت اسود 🖤🧢",
  "rawName": "طقم ولد جاكيت اسود 🖤🧢",
  "description": "طقم ستريت وير شبابي بسويتر أسود واسع، جينز أسود فضفاض، سنيكرز أبيض برباط، وحقيبة ظهر.",
  "category": "men",
  "itemIds": [
    "body-flesh",
    "shirt-novemberdailies2021blackoversizedsweater",
    "bag-n_room12019backpack",
    "pants-novemberdailies2021blackbaggyjeans",
    "shoes-n_whitelaceupdans",
    "glasses-n_room32019smallshades",
    "hair_front-n_casualteenskypass2021shortcurls",
    "hair_back-n_casualteenskypass2021shortcurls",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-novemberdailies2021blackoversizedsweater",
      "nameAr": "Plain Black Oversized Sweater (قميص / جاكيت)",
      "name": "Plain Black Oversized Sweater",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-novemberdailies2021blackoversizedsweater&type=clothing"
    },
    {
      "id": "bag-n_room12019backpack",
      "nameAr": "Basic Black Backpack (حقيبة / معطف)",
      "name": "Basic Black Backpack",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019backpack&type=clothing"
    },
    {
      "id": "pants-novemberdailies2021blackbaggyjeans",
      "nameAr": "Plain Black Baggy Jeans (بنطال)",
      "name": "Plain Black Baggy Jeans",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-novemberdailies2021blackbaggyjeans&type=clothing"
    },
    {
      "id": "shoes-n_whitelaceupdans",
      "nameAr": "White Lace Up Dans (أحذية)",
      "name": "White Lace Up Dans",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_whitelaceupdans&type=clothing"
    },
    {
      "id": "glasses-n_room32019smallshades",
      "nameAr": "Tiny Shades (نظارات)",
      "name": "Tiny Shades",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room32019smallshades&type=clothing"
    },
    {
      "id": "hair_front-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves (شعر أمامي)",
      "name": "Casual Messy Waves",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "hair_back-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves Back (شعر خلفي)",
      "name": "Casual Messy Waves Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const NEW_PINK_SKIRT_OUTFIT: OutfitPreset = {
  "id": "pink_shirt_skirt_kitty_set",
  "num": 5,
  "name": "تنورة وردية 👚🌸",
  "rawName": "تنورة وردية 👚🌸",
  "description": "إطلالة كواي وردية متكاملة بزي التنورة والقميص الوردي مع كعب وردي وأقراط القلوب.",
  "category": "women",
  "itemIds": [
    "body-flesh",
    "shirt-n_octhrsupport2024pinkshirtnskirt",
    "shoes-n_room22019heelspink",
    "bag-n_emeralddaily2020thekitty",
    "earrings-f_21",
    "hair_front-n_octhrsupport2024halfgrabshort",
    "hair_back-n_octhrsupport2024halfgrabshort",
    "eye-n_octhrsupport2024almond",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose",
    "blush-n_salonshop2018blush"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_octhrsupport2024pinkshirtnskirt",
      "nameAr": "Support Squad Uniform (بدلة كاملة)",
      "name": "Support Squad Uniform",
      "category": "بدلة كاملة",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_octhrsupport2024pinkshirtnskirt&type=clothing"
    },
    {
      "id": "shoes-n_room22019heelspink",
      "nameAr": "Basic Pink Heels (أحذية)",
      "name": "Basic Pink Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room22019heelspink&type=clothing"
    },
    {
      "id": "bag-n_emeralddaily2020thekitty",
      "nameAr": "Pet Emerald Kitty (أورا / إكسسوار)",
      "name": "Pet Emerald Kitty",
      "category": "أورا / إكسسوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_emeralddaily2020thekitty&type=clothing"
    },
    {
      "id": "earrings-f_21",
      "nameAr": "Heart Pattern (أقراط)",
      "name": "Heart Pattern",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-f_21&type=clothing"
    },
    {
      "id": "hair_front-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls (شعر أمامي)",
      "name": "Oopsie Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "hair_back-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls Back (شعر خلفي)",
      "name": "Oopsie Curls Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "eye-n_octhrsupport2024almond",
      "nameAr": "Bright & Busy Eyes (عيون)",
      "name": "Bright & Busy Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018blush",
      "nameAr": "Soft Blush (أحمر خدود)",
      "name": "Soft Blush",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018blush&type=clothing"
    }
  ]
};

export const GOTHIC_BLACK_OUTFIT: OutfitPreset = {
  "id": "champagne_royal_gown_set",
  "num": 6,
  "name": "فستان الشمبانيا الملكي للسهرة ✨🥂",
  "rawName": "فستان الشمبانيا الملكي للسهرة ✨🥂",
  "description": "فستان سهرة بلون الشمبانيا اللامع مع تاج مرصع وحقيبة لؤلؤية وكعب براق.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "dress-n_weddingbubblegrab2022champagnedressslim",
    "shoes-n_scanengerhunt2020shinyheels",
    "hat-n_scanengerhunt2020shinytiara_1",
    "bag-n_junepearldailies2020pearlcrossbag",
    "earrings-f_16",
    "necklace-n_room12019necklace",
    "hair_front-n_goldilocksgrab2021bleachedwaves",
    "hair_back-n_goldilocksgrab2021bleachedwaves",
    "eye-f_rosegoldshadoweyes",
    "eyebrow-n_salonshop2018fashionbrows",
    "mouth-f_07",
    "nose-n_salonshop2018highlighternose",
    "blush-n_salonshop2018highlight"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "dress-n_weddingbubblegrab2022champagnedressslim",
      "nameAr": "Slim Champagne Bridesmaid Gown (فستان / عباءة)",
      "name": "Slim Champagne Bridesmaid Gown",
      "category": "فستان / عباءة",
      "rarity": "common",
      "url": "https://high.rs/item?id=dress-n_weddingbubblegrab2022champagnedressslim&type=clothing"
    },
    {
      "id": "shoes-n_scanengerhunt2020shinyheels",
      "nameAr": "Shiny Heels (أحذية)",
      "name": "Shiny Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_scanengerhunt2020shinyheels&type=clothing"
    },
    {
      "id": "hat-n_scanengerhunt2020shinytiara_1",
      "nameAr": "Shiny Tiara (قبعة / تاج)",
      "name": "Shiny Tiara",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_scanengerhunt2020shinytiara_1&type=clothing"
    },
    {
      "id": "bag-n_junepearldailies2020pearlcrossbag",
      "nameAr": "Pearl Crossbody Bag (حقيبة / معطف)",
      "name": "Pearl Crossbody Bag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_junepearldailies2020pearlcrossbag&type=clothing"
    },
    {
      "id": "earrings-f_16",
      "nameAr": "Pearl Earrings (أقراط)",
      "name": "Pearl Earrings",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-f_16&type=clothing"
    },
    {
      "id": "necklace-n_room12019necklace",
      "nameAr": "Gold Necklace (قلادة / وشاح)",
      "name": "Gold Necklace",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_room12019necklace&type=clothing"
    },
    {
      "id": "hair_front-n_goldilocksgrab2021bleachedwaves",
      "nameAr": "Bleached Waves (شعر أمامي)",
      "name": "Bleached Waves",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_goldilocksgrab2021bleachedwaves&type=clothing"
    },
    {
      "id": "hair_back-n_goldilocksgrab2021bleachedwaves",
      "nameAr": "Bleached Waves Back (شعر خلفي)",
      "name": "Bleached Waves Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_goldilocksgrab2021bleachedwaves&type=clothing"
    },
    {
      "id": "eye-f_rosegoldshadoweyes",
      "nameAr": "Rose Gold Shadow Eyes (عيون)",
      "name": "Rose Gold Shadow Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-f_rosegoldshadoweyes&type=clothing"
    },
    {
      "id": "eyebrow-n_salonshop2018fashionbrows",
      "nameAr": "Fashion Brows (حواجب)",
      "name": "Fashion Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_salonshop2018fashionbrows&type=clothing"
    },
    {
      "id": "mouth-f_07",
      "nameAr": "The Cupid (فم / شفاه)",
      "name": "The Cupid",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-f_07&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018highlight",
      "nameAr": "Cheek Highlight (أحمر خدود)",
      "name": "Cheek Highlight",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018highlight&type=clothing"
    }
  ]
};

export const PURPLE_BUTTERFLY_OUTFIT: OutfitPreset = {
  "id": "golden_king_palace_set",
  "num": 7,
  "name": "ملك القصر الذهبي 👑✨",
  "rawName": "ملك القصر الذهبي 👑✨",
  "description": "إطلالة ملكية مهيبة ببدلة بيضاء فاخرة، عباءة ملكية، تاج ذهبي وصولجان فخم.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022whiteblazershirtopen",
    "pants-n_weddingbubblegrab2022whiteslimpants",
    "shoes-n_skypassnov2021royalplatforms",
    "hat-n_scanengerhunt2020shinycrown_1",
    "bag-n_scanengerhunt2020regalcape",
    "necklace-n_skypassnov2021kingschain",
    "handbag-n_scanengerhunt2020regalstaff",
    "hair_front-m_33",
    "hair_back-m_33",
    "eye-m_01bs",
    "eyebrow-n_05",
    "mouth-n_02",
    "nose-n_21"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022whiteblazershirtopen",
      "nameAr": "Morning Ceremony Blazer (قميص / جاكيت)",
      "name": "Morning Ceremony Blazer",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022whiteblazershirtopen&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022whiteslimpants",
      "nameAr": "Slim Ivory Slacks (بنطال)",
      "name": "Slim Ivory Slacks",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022whiteslimpants&type=clothing"
    },
    {
      "id": "shoes-n_skypassnov2021royalplatforms",
      "nameAr": "Royal Gold Mary Janes (أحذية)",
      "name": "Royal Gold Mary Janes",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_skypassnov2021royalplatforms&type=clothing"
    },
    {
      "id": "hat-n_scanengerhunt2020shinycrown_1",
      "nameAr": "Shiny Crown (قبعة / تاج)",
      "name": "Shiny Crown",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_scanengerhunt2020shinycrown_1&type=clothing"
    },
    {
      "id": "bag-n_scanengerhunt2020regalcape",
      "nameAr": "Regal Cape (حقيبة / معطف)",
      "name": "Regal Cape",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_scanengerhunt2020regalcape&type=clothing"
    },
    {
      "id": "necklace-n_skypassnov2021kingschain",
      "nameAr": "King Initial Pendant (قلادة / وشاح)",
      "name": "King Initial Pendant",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_skypassnov2021kingschain&type=clothing"
    },
    {
      "id": "handbag-n_scanengerhunt2020regalstaff",
      "nameAr": "Regal Staff (إكسسوار يد)",
      "name": "Regal Staff",
      "category": "إكسسوار يد",
      "rarity": "common",
      "url": "https://high.rs/item?id=handbag-n_scanengerhunt2020regalstaff&type=clothing"
    },
    {
      "id": "hair_front-m_33",
      "nameAr": "Comb Over (شعر أمامي)",
      "name": "Comb Over",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_33&type=clothing"
    },
    {
      "id": "hair_back-m_33",
      "nameAr": "Comb Over Back (شعر خلفي)",
      "name": "Comb Over Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_33&type=clothing"
    },
    {
      "id": "eye-m_01bs",
      "nameAr": "m_01bs (عيون)",
      "name": "m_01bs",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_01bs&type=clothing"
    },
    {
      "id": "eyebrow-n_05",
      "nameAr": "Sleek Brows (حواجب)",
      "name": "Sleek Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_05&type=clothing"
    },
    {
      "id": "mouth-n_02",
      "nameAr": "The Gentleman (فم / شفاه)",
      "name": "The Gentleman",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_02&type=clothing"
    },
    {
      "id": "nose-n_21",
      "nameAr": "Brick Nose (أنف)",
      "name": "Brick Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_21&type=clothing"
    }
  ]
};

export const ANGEL_WHITE_DRESS_OUTFIT: OutfitPreset = {
  "id": "white_classic_suit_set",
  "num": 8,
  "name": "البدلة البيضاء الكلاسيكية 🤍🎩",
  "rawName": "البدلة البيضاء الكلاسيكية 🤍🎩",
  "description": "بدلة بيضاء رسمية بقصة مريحة مع نظارات أفياتور وساعة ذهبية وسنيكرز أبيض أنيق.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022whiteblazershirtopen",
    "pants-n_weddingbubblegrab2022whitelooseslacks",
    "shoes-n_room32019chunkysneaks",
    "watch-n_06",
    "glasses-n_room22019aviators",
    "hair_front-m_36",
    "hair_back-m_36",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022whiteblazershirtopen",
      "nameAr": "Morning Ceremony Blazer (قميص / جاكيت)",
      "name": "Morning Ceremony Blazer",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022whiteblazershirtopen&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022whitelooseslacks",
      "nameAr": "Flowy Ivory Trousers (بنطال)",
      "name": "Flowy Ivory Trousers",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022whitelooseslacks&type=clothing"
    },
    {
      "id": "shoes-n_room32019chunkysneaks",
      "nameAr": "White Chunky Sneaks (أحذية)",
      "name": "White Chunky Sneaks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room32019chunkysneaks&type=clothing"
    },
    {
      "id": "watch-n_06",
      "nameAr": "Double Gold Bracelet (ساعة / سوار)",
      "name": "Double Gold Bracelet",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_06&type=clothing"
    },
    {
      "id": "glasses-n_room22019aviators",
      "nameAr": "Basic Aviators (نظارات)",
      "name": "Basic Aviators",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room22019aviators&type=clothing"
    },
    {
      "id": "hair_front-m_36",
      "nameAr": "Quiff (شعر أمامي)",
      "name": "Quiff",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_36&type=clothing"
    },
    {
      "id": "hair_back-m_36",
      "nameAr": "Quiff Back (شعر خلفي)",
      "name": "Quiff Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_36&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const CASUAL_STREETWEAR_OUTFIT: OutfitPreset = {
  "id": "black_corset_evening_set",
  "num": 9,
  "name": "كورسيه السهرة الأسود الفاخر 🖤🥂",
  "rawName": "كورسيه السهرة الأسود الفاخر 🖤🥂",
  "description": "كورسيه أسود مع تنورة رسمية سوداء، جوارب بيضاء رقيقة وكعب سهرة براق.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022blackblazercorsetslim",
    "skirt-n_imagepositivity2023thickskirtblack",
    "shoes-n_scanengerhunt2020shinyheels",
    "sock-n_dailyquestv22024whitestockings",
    "bag-n_room12019purse",
    "earrings-f_19",
    "hair_front-n_basic2018mediumstraightbob",
    "hair_back-n_basic2018mediumstraightbob",
    "eye-n_basic2018smokeyeye",
    "eyebrow-n_20",
    "mouth-n_salonshopshop2018overdrawnlips",
    "nose-n_salonshop2018highlighternose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022blackblazercorsetslim",
      "nameAr": "Slim Evening Ceremony Corset (قميص / جاكيت)",
      "name": "Slim Evening Ceremony Corset",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022blackblazercorsetslim&type=clothing"
    },
    {
      "id": "skirt-n_imagepositivity2023thickskirtblack",
      "nameAr": "Black Fine Frills Skirt (تنورة)",
      "name": "Black Fine Frills Skirt",
      "category": "تنورة",
      "rarity": "common",
      "url": "https://high.rs/item?id=skirt-n_imagepositivity2023thickskirtblack&type=clothing"
    },
    {
      "id": "shoes-n_scanengerhunt2020shinyheels",
      "nameAr": "Shiny Heels (أحذية)",
      "name": "Shiny Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_scanengerhunt2020shinyheels&type=clothing"
    },
    {
      "id": "sock-n_dailyquestv22024whitestockings",
      "nameAr": "Dew-Kissed Stockings (جوارب)",
      "name": "Dew-Kissed Stockings",
      "category": "جوارب",
      "rarity": "common",
      "url": "https://high.rs/item?id=sock-n_dailyquestv22024whitestockings&type=clothing"
    },
    {
      "id": "bag-n_room12019purse",
      "nameAr": "Plain Black Purse (حقيبة / معطف)",
      "name": "Plain Black Purse",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019purse&type=clothing"
    },
    {
      "id": "earrings-f_19",
      "nameAr": "Gold Earrings (أقراط)",
      "name": "Gold Earrings",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-f_19&type=clothing"
    },
    {
      "id": "hair_front-n_basic2018mediumstraightbob",
      "nameAr": "Sleek Long Bob (شعر أمامي)",
      "name": "Sleek Long Bob",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_basic2018mediumstraightbob&type=clothing"
    },
    {
      "id": "hair_back-n_basic2018mediumstraightbob",
      "nameAr": "Sleek Long Bob (شعر خلفي)",
      "name": "Sleek Long Bob",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_basic2018mediumstraightbob&type=clothing"
    },
    {
      "id": "eye-n_basic2018smokeyeye",
      "nameAr": "Smokey Eye (عيون)",
      "name": "Smokey Eye",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_basic2018smokeyeye&type=clothing"
    },
    {
      "id": "eyebrow-n_20",
      "nameAr": "Sultry Brows (حواجب)",
      "name": "Sultry Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_20&type=clothing"
    },
    {
      "id": "mouth-n_salonshopshop2018overdrawnlips",
      "nameAr": "Overdrawn Lips (فم / شفاه)",
      "name": "Overdrawn Lips",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_salonshopshop2018overdrawnlips&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    }
  ]
};

export const GOLDEN_ROYAL_OUTFIT: OutfitPreset = {
  "id": "pink_ceremony_bridesmaid_set",
  "num": 10,
  "name": "إطلالة الحفل الوردية الأنيقة 🌸💍",
  "rawName": "إطلالة الحفل الوردية الأنيقة 🌸💍",
  "description": "طقم احتفالي وردي متناسق بأقراط اللؤلؤ وحقيبة الباستيل الوردية وكعب ناعم.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022pinkblazershirtopen",
    "pants-n_weddingbubblegrab2022pinkslimpants",
    "shoes-n_room22019heelspink",
    "bag-n_pastelmallcollection2022pinkdeerlybag",
    "earrings-f_16",
    "hair_front-n_octhrsupport2024halfgrabshort",
    "hair_back-n_octhrsupport2024halfgrabshort",
    "eye-f_brightpinkaccenteyes",
    "eyebrow-n_09",
    "mouth-n_pastelmallcollection2022pastelpout",
    "nose-n_octhrsupport2024blushednose",
    "blush-n_basic2018blush40"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022pinkblazershirtopen",
      "nameAr": "Bubblegum Best Man (قميص / جاكيت)",
      "name": "Bubblegum Best Man",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022pinkblazershirtopen&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022pinkslimpants",
      "nameAr": "Slim Bubblegum Slacks (بنطال)",
      "name": "Slim Bubblegum Slacks",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022pinkslimpants&type=clothing"
    },
    {
      "id": "shoes-n_room22019heelspink",
      "nameAr": "Basic Pink Heels (أحذية)",
      "name": "Basic Pink Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room22019heelspink&type=clothing"
    },
    {
      "id": "bag-n_pastelmallcollection2022pinkdeerlybag",
      "nameAr": "Pink Champagne Deerly Purse (حقيبة / معطف)",
      "name": "Pink Champagne Deerly Purse",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_pastelmallcollection2022pinkdeerlybag&type=clothing"
    },
    {
      "id": "earrings-f_16",
      "nameAr": "Pearl Earrings (أقراط)",
      "name": "Pearl Earrings",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-f_16&type=clothing"
    },
    {
      "id": "hair_front-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls (شعر أمامي)",
      "name": "Oopsie Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "hair_back-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls Back (شعر خلفي)",
      "name": "Oopsie Curls Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "eye-f_brightpinkaccenteyes",
      "nameAr": "Pink Accent Eyes (عيون)",
      "name": "Pink Accent Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-f_brightpinkaccenteyes&type=clothing"
    },
    {
      "id": "eyebrow-n_09",
      "nameAr": "Baby Eyebrows (حواجب)",
      "name": "Baby Eyebrows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_09&type=clothing"
    },
    {
      "id": "mouth-n_pastelmallcollection2022pastelpout",
      "nameAr": "Deerly Pout (فم / شفاه)",
      "name": "Deerly Pout",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_pastelmallcollection2022pastelpout&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    },
    {
      "id": "blush-n_basic2018blush40",
      "nameAr": "Pink Heart Freckles (أحمر خدود)",
      "name": "Pink Heart Freckles",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_basic2018blush40&type=clothing"
    }
  ]
};

export const ANIME_SCHOOL_OUTFIT: OutfitPreset = {
  "id": "pink_gentleman_blazer_set",
  "num": 11,
  "name": "جنتلمان البدلة الوردية 🌸👔",
  "rawName": "جنتلمان البدلة الوردية 🌸👔",
  "description": "جاكيت وبنطال وردي بقصة كلاسيكية مريحة مع وردة يد وصندل أبيض راقٍ.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022pinkblazershirtopen",
    "pants-n_weddingbubblegrab2022pinklooseslacks",
    "shoes-n_videorewards2021whitesandals",
    "handbag-n_room22019rose",
    "watch-n_room12019watch",
    "hair_front-m_34",
    "hair_back-m_34",
    "eye-m_02b",
    "eyebrow-n_salonshop2018fashionbrows",
    "mouth-n_20",
    "nose-n_08"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022pinkblazershirtopen",
      "nameAr": "Bubblegum Best Man (قميص / جاكيت)",
      "name": "Bubblegum Best Man",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022pinkblazershirtopen&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022pinklooseslacks",
      "nameAr": "Flowy Bubblegum Trousers (بنطال)",
      "name": "Flowy Bubblegum Trousers",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022pinklooseslacks&type=clothing"
    },
    {
      "id": "shoes-n_videorewards2021whitesandals",
      "nameAr": "Plain White Sandals (أحذية)",
      "name": "Plain White Sandals",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_videorewards2021whitesandals&type=clothing"
    },
    {
      "id": "handbag-n_room22019rose",
      "nameAr": "White Rose (إكسسوار يد)",
      "name": "White Rose",
      "category": "إكسسوار يد",
      "rarity": "common",
      "url": "https://high.rs/item?id=handbag-n_room22019rose&type=clothing"
    },
    {
      "id": "watch-n_room12019watch",
      "nameAr": "Basic Watch (ساعة / سوار)",
      "name": "Basic Watch",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_room12019watch&type=clothing"
    },
    {
      "id": "hair_front-m_34",
      "nameAr": "50's DuckTail (شعر أمامي)",
      "name": "50's DuckTail",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_34&type=clothing"
    },
    {
      "id": "hair_back-m_34",
      "nameAr": "50's DuckTail Back (شعر خلفي)",
      "name": "50's DuckTail Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_34&type=clothing"
    },
    {
      "id": "eye-m_02b",
      "nameAr": "Round eyes (عيون)",
      "name": "Round eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_02b&type=clothing"
    },
    {
      "id": "eyebrow-n_salonshop2018fashionbrows",
      "nameAr": "Fashion Brows (حواجب)",
      "name": "Fashion Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_salonshop2018fashionbrows&type=clothing"
    },
    {
      "id": "mouth-n_20",
      "nameAr": "The Charmer (فم / شفاه)",
      "name": "The Charmer",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_20&type=clothing"
    },
    {
      "id": "nose-n_08",
      "nameAr": "Wise Nose (أنف)",
      "name": "Wise Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_08&type=clothing"
    }
  ]
};

export const CYBERPUNK_NEON_OUTFIT: OutfitPreset = {
  "id": "velvet_black_gala_dress",
  "num": 12,
  "name": "الفستان الأسود للسهرة المخملية 🖤✨",
  "rawName": "الفستان الأسود للسهرة المخملية 🖤✨",
  "description": "فستان سهرة أسود بدون أكتاف مع عقد فيونكة بيضاء وأقراط ماسية ونجوم ليلية.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "dress-f_strapless",
    "shoes-n_scanengerhunt2020shinyheels",
    "necklace-n_dailyquest2024whiteribbonnecklace",
    "bag-n_wakeupudcskypass2023ethengammer222blackstarrycluster",
    "earrings-n_diamonddailies2020earring",
    "gloves-n_salonshop2018rednails",
    "hair_front-n_basic2018mediumstraightsidebangs",
    "hair_back-n_basic2018mediumstraightsidebangs",
    "eye-n_julyrubydailies2020rubyeyes",
    "eyebrow-n_salonshop2018fashionbrows",
    "mouth-vip_n_01",
    "nose-n_salonshop2018highlighternose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "dress-f_strapless",
      "nameAr": "Black Strapless Dress (فستان / عباءة)",
      "name": "Black Strapless Dress",
      "category": "فستان / عباءة",
      "rarity": "common",
      "url": "https://high.rs/item?id=dress-f_strapless&type=clothing"
    },
    {
      "id": "shoes-n_scanengerhunt2020shinyheels",
      "nameAr": "Shiny Heels (أحذية)",
      "name": "Shiny Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_scanengerhunt2020shinyheels&type=clothing"
    },
    {
      "id": "necklace-n_dailyquest2024whiteribbonnecklace",
      "nameAr": "White Locket Choker (قلادة / وشاح)",
      "name": "White Locket Choker",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_dailyquest2024whiteribbonnecklace&type=clothing"
    },
    {
      "id": "bag-n_wakeupudcskypass2023ethengammer222blackstarrycluster",
      "nameAr": "Night Starry Clusters (حقيبة / معطف)",
      "name": "Night Starry Clusters",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_wakeupudcskypass2023ethengammer222blackstarrycluster&type=clothing"
    },
    {
      "id": "earrings-n_diamonddailies2020earring",
      "nameAr": "Diamond Dangly Earrings (أقراط)",
      "name": "Diamond Dangly Earrings",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-n_diamonddailies2020earring&type=clothing"
    },
    {
      "id": "gloves-n_salonshop2018rednails",
      "nameAr": "Red Manicure (قفازات)",
      "name": "Red Manicure",
      "category": "قفازات",
      "rarity": "common",
      "url": "https://high.rs/item?id=gloves-n_salonshop2018rednails&type=clothing"
    },
    {
      "id": "hair_front-n_basic2018mediumstraightsidebangs",
      "nameAr": "Choppy Layered Bob (شعر أمامي)",
      "name": "Choppy Layered Bob",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_basic2018mediumstraightsidebangs&type=clothing"
    },
    {
      "id": "hair_back-n_basic2018mediumstraightsidebangs",
      "nameAr": "Choppy Layered Bob (شعر خلفي)",
      "name": "Choppy Layered Bob",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_basic2018mediumstraightsidebangs&type=clothing"
    },
    {
      "id": "eye-n_julyrubydailies2020rubyeyes",
      "nameAr": "Ruby Eyes (عيون)",
      "name": "Ruby Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_julyrubydailies2020rubyeyes&type=clothing"
    },
    {
      "id": "eyebrow-n_salonshop2018fashionbrows",
      "nameAr": "Fashion Brows (حواجب)",
      "name": "Fashion Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_salonshop2018fashionbrows&type=clothing"
    },
    {
      "id": "mouth-vip_n_01",
      "nameAr": "Vampy Mouth (فم / شفاه)",
      "name": "Vampy Mouth",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-vip_n_01&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    }
  ]
};

export const PASTEL_FAIRY_OUTFIT: OutfitPreset = {
  "id": "royal_white_bride_gown",
  "num": 13,
  "name": "فستان الاحتفال الملكي الأبيض 🤍💐",
  "rawName": "فستان الاحتفال الملكي الأبيض 🤍💐",
  "description": "فستان أبيض ملكي طويل مع تاج اللافندر الرقيق وهالة نجوم ذهبية وحذاء نيود.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "dress-mothersday2020_newmommygown",
    "shoes-n_room22019heelsnude",
    "hat-n_virgo2019virgolavandercrown_1",
    "bag-n_wakeupudcskypass2023ethengammer222goldstarrycluster",
    "necklace-n_dailyquestv22024bownecklace",
    "earrings-f_16",
    "hair_front-n_goldilocksgrab2021bleachedwaves",
    "hair_back-n_goldilocksgrab2021bleachedwaves",
    "eye-f_rosegoldshadoweyes",
    "eyebrow-n_salonshop2018fashionbrows",
    "mouth-f_07",
    "nose-n_salonshop2018highlighternose",
    "blush-n_salonshop2018highlight"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "dress-mothersday2020_newmommygown",
      "nameAr": "New Mommy Gown by PettyLeaf (فستان / عباءة)",
      "name": "New Mommy Gown by PettyLeaf",
      "category": "فستان / عباءة",
      "rarity": "common",
      "url": "https://high.rs/item?id=dress-mothersday2020_newmommygown&type=clothing"
    },
    {
      "id": "shoes-n_room22019heelsnude",
      "nameAr": "Basic Nude Heels (أحذية)",
      "name": "Basic Nude Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room22019heelsnude&type=clothing"
    },
    {
      "id": "hat-n_virgo2019virgolavandercrown_1",
      "nameAr": "Lavender Crown (قبعة / تاج)",
      "name": "Lavender Crown",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_virgo2019virgolavandercrown_1&type=clothing"
    },
    {
      "id": "bag-n_wakeupudcskypass2023ethengammer222goldstarrycluster",
      "nameAr": "Day Starry Clusters (حقيبة / معطف)",
      "name": "Day Starry Clusters",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_wakeupudcskypass2023ethengammer222goldstarrycluster&type=clothing"
    },
    {
      "id": "necklace-n_dailyquestv22024bownecklace",
      "nameAr": "Love's Melody Choker (قلادة / وشاح)",
      "name": "Love's Melody Choker",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_dailyquestv22024bownecklace&type=clothing"
    },
    {
      "id": "earrings-f_16",
      "nameAr": "Pearl Earrings (أقراط)",
      "name": "Pearl Earrings",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-f_16&type=clothing"
    },
    {
      "id": "hair_front-n_goldilocksgrab2021bleachedwaves",
      "nameAr": "Bleached Waves (شعر أمامي)",
      "name": "Bleached Waves",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_goldilocksgrab2021bleachedwaves&type=clothing"
    },
    {
      "id": "hair_back-n_goldilocksgrab2021bleachedwaves",
      "nameAr": "Bleached Waves Back (شعر خلفي)",
      "name": "Bleached Waves Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_goldilocksgrab2021bleachedwaves&type=clothing"
    },
    {
      "id": "eye-f_rosegoldshadoweyes",
      "nameAr": "Rose Gold Shadow Eyes (عيون)",
      "name": "Rose Gold Shadow Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-f_rosegoldshadoweyes&type=clothing"
    },
    {
      "id": "eyebrow-n_salonshop2018fashionbrows",
      "nameAr": "Fashion Brows (حواجب)",
      "name": "Fashion Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_salonshop2018fashionbrows&type=clothing"
    },
    {
      "id": "mouth-f_07",
      "nameAr": "The Cupid (فم / شفاه)",
      "name": "The Cupid",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-f_07&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018highlight",
      "nameAr": "Cheek Highlight (أحمر خدود)",
      "name": "Cheek Highlight",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018highlight&type=clothing"
    }
  ]
};

export const RED_VELVET_TUXEDO_OUTFIT: OutfitPreset = {
  "id": "executive_white_chic_set",
  "num": 14,
  "name": "بدلة السيدة التنفيذية الأنيقة 💼🤍",
  "rawName": "بدلة السيدة التنفيذية الأنيقة 💼🤍",
  "description": "كورسيه أبيض رسمي مع بنطال سليم أبيض ونظارات لؤلؤية وحقيبة كروس بيضاء.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "shirt-n_weddingbubblegrab2022whiteblazercorsetslim",
    "pants-n_weddingbubblegrab2022whiteslimpants",
    "shoes-n_room22019heelsnude",
    "bag-n_junepearldailies2020pearlcrossbag",
    "glasses-n_junepearldailies2020glasses",
    "watch-n_06",
    "hair_front-n_2016teacherhair",
    "hair_back-n_2016teacherhair",
    "eye-f_rosegoldshadoweyes",
    "eyebrow-n_salonshop2018fashionbrows",
    "mouth-f_07",
    "nose-n_salonshop2018highlighternose",
    "blush-n_salonshop2018highlight"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_weddingbubblegrab2022whiteblazercorsetslim",
      "nameAr": "Slim Morning Ceremony Corset (قميص / جاكيت)",
      "name": "Slim Morning Ceremony Corset",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_weddingbubblegrab2022whiteblazercorsetslim&type=clothing"
    },
    {
      "id": "pants-n_weddingbubblegrab2022whiteslimpants",
      "nameAr": "Slim Ivory Slacks (بنطال)",
      "name": "Slim Ivory Slacks",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_weddingbubblegrab2022whiteslimpants&type=clothing"
    },
    {
      "id": "shoes-n_room22019heelsnude",
      "nameAr": "Basic Nude Heels (أحذية)",
      "name": "Basic Nude Heels",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room22019heelsnude&type=clothing"
    },
    {
      "id": "bag-n_junepearldailies2020pearlcrossbag",
      "nameAr": "Pearl Crossbody Bag (حقيبة / معطف)",
      "name": "Pearl Crossbody Bag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_junepearldailies2020pearlcrossbag&type=clothing"
    },
    {
      "id": "glasses-n_junepearldailies2020glasses",
      "nameAr": "Pearl Specs (نظارات)",
      "name": "Pearl Specs",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_junepearldailies2020glasses&type=clothing"
    },
    {
      "id": "watch-n_06",
      "nameAr": "Double Gold Bracelet (ساعة / سوار)",
      "name": "Double Gold Bracelet",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_06&type=clothing"
    },
    {
      "id": "hair_front-n_2016teacherhair",
      "nameAr": "Prim Hair (شعر أمامي)",
      "name": "Prim Hair",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_2016teacherhair&type=clothing"
    },
    {
      "id": "hair_back-n_2016teacherhair",
      "nameAr": "Prim Hair Back (شعر خلفي)",
      "name": "Prim Hair Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_2016teacherhair&type=clothing"
    },
    {
      "id": "eye-f_rosegoldshadoweyes",
      "nameAr": "Rose Gold Shadow Eyes (عيون)",
      "name": "Rose Gold Shadow Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-f_rosegoldshadoweyes&type=clothing"
    },
    {
      "id": "eyebrow-n_salonshop2018fashionbrows",
      "nameAr": "Fashion Brows (حواجب)",
      "name": "Fashion Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_salonshop2018fashionbrows&type=clothing"
    },
    {
      "id": "mouth-f_07",
      "nameAr": "The Cupid (فم / شفاه)",
      "name": "The Cupid",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-f_07&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018highlight",
      "nameAr": "Cheek Highlight (أحمر خدود)",
      "name": "Cheek Highlight",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018highlight&type=clothing"
    }
  ]
};

export const SUMMER_BEACH_BOY_OUTFIT: OutfitPreset = {
  "id": "white_tea_dress_set",
  "num": 15,
  "name": "فستان الشاي الأبيض الكلاسيكي ☕🤍",
  "rawName": "فستان الشاي الأبيض الكلاسيكي ☕🤍",
  "description": "فستان شاي أبيض رقيق مع إكسسوار شعر لوفليس وتشوكير كلاسيكي وحذاء فيونكة.",
  "category": "formal",
  "itemIds": [
    "body-flesh",
    "dress-f_teadress",
    "shoes-n_periodromancegrab2021bowshoes",
    "hat-n_womensday2019lovelacehairpiece_1",
    "necklace-n_periodromancegrab2021choker",
    "bag-n_junepearldailies2020pearlcrossbag",
    "hair_front-n_swampcoreskypass2022maschair",
    "hair_back-n_swampcoreskypass2022maschair",
    "eye-n_animecollection2018shoujomangaeyes",
    "eyebrow-n_05",
    "mouth-f_04",
    "nose-n_17",
    "blush-n_basic2018blush22"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "dress-f_teadress",
      "nameAr": "White Tea Dress (فستان / عباءة)",
      "name": "White Tea Dress",
      "category": "فستان / عباءة",
      "rarity": "common",
      "url": "https://high.rs/item?id=dress-f_teadress&type=clothing"
    },
    {
      "id": "shoes-n_periodromancegrab2021bowshoes",
      "nameAr": "Regency Bow Slippers (أحذية)",
      "name": "Regency Bow Slippers",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_periodromancegrab2021bowshoes&type=clothing"
    },
    {
      "id": "hat-n_womensday2019lovelacehairpiece_1",
      "nameAr": "Lovelace Hair Piece (قبعة / تاج)",
      "name": "Lovelace Hair Piece",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_womensday2019lovelacehairpiece_1&type=clothing"
    },
    {
      "id": "necklace-n_periodromancegrab2021choker",
      "nameAr": "Cameo Choker (قلادة / وشاح)",
      "name": "Cameo Choker",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_periodromancegrab2021choker&type=clothing"
    },
    {
      "id": "bag-n_junepearldailies2020pearlcrossbag",
      "nameAr": "Pearl Crossbody Bag (حقيبة / معطف)",
      "name": "Pearl Crossbody Bag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_junepearldailies2020pearlcrossbag&type=clothing"
    },
    {
      "id": "hair_front-n_swampcoreskypass2022maschair",
      "nameAr": "Jessamine Hair (شعر أمامي)",
      "name": "Jessamine Hair",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_swampcoreskypass2022maschair&type=clothing"
    },
    {
      "id": "hair_back-n_swampcoreskypass2022maschair",
      "nameAr": "Jessamine Hair Back (شعر خلفي)",
      "name": "Jessamine Hair Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_swampcoreskypass2022maschair&type=clothing"
    },
    {
      "id": "eye-n_animecollection2018shoujomangaeyes",
      "nameAr": "Shoujo Eyes (عيون)",
      "name": "Shoujo Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_animecollection2018shoujomangaeyes&type=clothing"
    },
    {
      "id": "eyebrow-n_05",
      "nameAr": "Sleek Brows (حواجب)",
      "name": "Sleek Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_05&type=clothing"
    },
    {
      "id": "mouth-f_04",
      "nameAr": "Petite Mouth (فم / شفاه)",
      "name": "Petite Mouth",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-f_04&type=clothing"
    },
    {
      "id": "nose-n_17",
      "nameAr": "Tiny Nose (أنف)",
      "name": "Tiny Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_17&type=clothing"
    },
    {
      "id": "blush-n_basic2018blush22",
      "nameAr": "Rosy Cheeks (أحمر خدود)",
      "name": "Rosy Cheeks",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_basic2018blush22&type=clothing"
    }
  ]
};

export const DARK_ACADEMIA_OUTFIT: OutfitPreset = {
  "id": "denim_varsity_urban_set",
  "num": 16,
  "name": "كاجوال جاكيت الدينيم العصري 🧥👖",
  "rawName": "كاجوال جاكيت الدينيم العصري 🧥👖",
  "description": "جاكيت فارسيتي دينيم مع بنطال جينز مغسول وسنيكرز كاجوال وحقيبة ظهر سوداء.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-n_vintagethriftjanuaryskypass2023varsityjacketdenim",
    "pants-n_worstdayeverskypass2022acidwashjeans",
    "shoes-n_registrationupdate2025casualsneakers",
    "bag-n_room12019backpack",
    "glasses-n_room12019halfrimblack",
    "hair_front-m_28",
    "hair_back-m_28",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_vintagethriftjanuaryskypass2023varsityjacketdenim",
      "nameAr": "Not Your Dad's Jacket (حقيبة / معطف)",
      "name": "Not Your Dad's Jacket",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_vintagethriftjanuaryskypass2023varsityjacketdenim&type=clothing"
    },
    {
      "id": "pants-n_worstdayeverskypass2022acidwashjeans",
      "nameAr": "Acid Dunk (بنطال)",
      "name": "Acid Dunk",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_worstdayeverskypass2022acidwashjeans&type=clothing"
    },
    {
      "id": "shoes-n_registrationupdate2025casualsneakers",
      "nameAr": "Lacroc Sneakers (أحذية)",
      "name": "Lacroc Sneakers",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_registrationupdate2025casualsneakers&type=clothing"
    },
    {
      "id": "bag-n_room12019backpack",
      "nameAr": "Basic Black Backpack (حقيبة / معطف)",
      "name": "Basic Black Backpack",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019backpack&type=clothing"
    },
    {
      "id": "glasses-n_room12019halfrimblack",
      "nameAr": "Black Half Rim Glasses (نظارات)",
      "name": "Black Half Rim Glasses",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019halfrimblack&type=clothing"
    },
    {
      "id": "hair_front-m_28",
      "nameAr": "Undercut (شعر أمامي)",
      "name": "Undercut",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_28&type=clothing"
    },
    {
      "id": "hair_back-m_28",
      "nameAr": "Undercut Back (شعر خلفي)",
      "name": "Undercut Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_28&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const Y2K_POP_STAR_OUTFIT: OutfitPreset = {
  "id": "blue_vest_jogger_casual",
  "num": 17,
  "name": "ستريت الفيست الأزرق والجوجرز 🎓💙",
  "rawName": "ستريت الفيست الأزرق والجوجرز 🎓💙",
  "description": "قميص فيست أزرق مريح مع بنطال جوجرز تان، قبعة رياضية وسنيكرز أبيض كلاسيكي.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-n_vesthoboshirtblue",
    "pants-n_tanjoggerpants",
    "shoes-n_whitelaceupdans",
    "hat-n_virgo2019virgohat_1",
    "bag-n_room12019backpack",
    "hair_front-n_bhm2018lowfade",
    "hair_back-n_bhm2018lowfade",
    "eye-m_30b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_07",
    "nose-n_17"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_vesthoboshirtblue",
      "nameAr": "Blue Hobo Vest Shirt (قميص / جاكيت)",
      "name": "Blue Hobo Vest Shirt",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_vesthoboshirtblue&type=clothing"
    },
    {
      "id": "pants-n_tanjoggerpants",
      "nameAr": "Tan Jogger Pants (بنطال)",
      "name": "Tan Jogger Pants",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_tanjoggerpants&type=clothing"
    },
    {
      "id": "shoes-n_whitelaceupdans",
      "nameAr": "White Lace Up Dans (أحذية)",
      "name": "White Lace Up Dans",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_whitelaceupdans&type=clothing"
    },
    {
      "id": "hat-n_virgo2019virgohat_1",
      "nameAr": "Virgo Trucker Hat (قبعة / تاج)",
      "name": "Virgo Trucker Hat",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_virgo2019virgohat_1&type=clothing"
    },
    {
      "id": "bag-n_room12019backpack",
      "nameAr": "Basic Black Backpack (حقيبة / معطف)",
      "name": "Basic Black Backpack",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019backpack&type=clothing"
    },
    {
      "id": "hair_front-n_bhm2018lowfade",
      "nameAr": "Low Fade (شعر أمامي)",
      "name": "Low Fade",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_bhm2018lowfade&type=clothing"
    },
    {
      "id": "hair_back-n_bhm2018lowfade",
      "nameAr": "Low Fade Back (شعر خلفي)",
      "name": "Low Fade Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_bhm2018lowfade&type=clothing"
    },
    {
      "id": "eye-m_30b",
      "nameAr": "Animated Eyes (عيون)",
      "name": "Animated Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_30b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_07",
      "nameAr": "Chipper Mouth (فم / شفاه)",
      "name": "Chipper Mouth",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_07&type=clothing"
    },
    {
      "id": "nose-n_17",
      "nameAr": "Tiny Nose (أنف)",
      "name": "Tiny Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_17&type=clothing"
    }
  ]
};

export const KAWAII_BUNNY_OUTFIT: OutfitPreset = {
  "id": "blue_oversized_white_ripped",
  "num": 18,
  "name": "أوفرسايز أزرق مع جينز أبيض 🔵🤍",
  "rawName": "أوفرسايز أزرق مع جينز أبيض 🔵🤍",
  "description": "سويتر أزرق واسع مع جينز أبيض ممزق وحذاء قماشي أزرق وأبيض ونظارات بيضاء.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-novemberdailies2021blueoversizedsweater",
    "pants-n_room32019rippedpantswhite",
    "shoes-n_whitecanvasblue",
    "glasses-n_room12019halfrimwhite",
    "watch-n_room12019watch",
    "hair_front-n_gluttonygrab2020messyboyhair",
    "hair_back-n_gluttonygrab2020messyboyhair",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-novemberdailies2021blueoversizedsweater",
      "nameAr": "Plain Blue Oversized Shirt (قميص / جاكيت)",
      "name": "Plain Blue Oversized Shirt",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-novemberdailies2021blueoversizedsweater&type=clothing"
    },
    {
      "id": "pants-n_room32019rippedpantswhite",
      "nameAr": "Ripped White Jeans (بنطال)",
      "name": "Ripped White Jeans",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_room32019rippedpantswhite&type=clothing"
    },
    {
      "id": "shoes-n_whitecanvasblue",
      "nameAr": "White & Blue Canvas Shoes (أحذية)",
      "name": "White & Blue Canvas Shoes",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_whitecanvasblue&type=clothing"
    },
    {
      "id": "glasses-n_room12019halfrimwhite",
      "nameAr": "White Half Rim Glasses (نظارات)",
      "name": "White Half Rim Glasses",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019halfrimwhite&type=clothing"
    },
    {
      "id": "watch-n_room12019watch",
      "nameAr": "Basic Watch (ساعة / سوار)",
      "name": "Basic Watch",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_room12019watch&type=clothing"
    },
    {
      "id": "hair_front-n_gluttonygrab2020messyboyhair",
      "nameAr": "Unkempt Curls (شعر أمامي)",
      "name": "Unkempt Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_gluttonygrab2020messyboyhair&type=clothing"
    },
    {
      "id": "hair_back-n_gluttonygrab2020messyboyhair",
      "nameAr": "Unkempt Curls (شعر خلفي)",
      "name": "Unkempt Curls",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_gluttonygrab2020messyboyhair&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const ROCKSTAR_LEATHER_OUTFIT: OutfitPreset = {
  "id": "layered_blue_street_set",
  "num": 19,
  "name": "ستريت وير الطبقات الأزرق 💙🧢",
  "rawName": "ستريت وير الطبقات الأزرق 💙🧢",
  "description": "قميص بطبقات زرقاء متناسق مع جينز أسيد واش، سنيكرز أزرق، وسلسلة ذهبية.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-novemberdailies2021bluelayeredshirts",
    "pants-n_worstdayeverskypass2022acidwashjeans",
    "shoes-n_pbalance_blue",
    "bag-n_room12019messengerbag",
    "necklace-n_room12019chain",
    "hair_front-n_bhm2021longfadedpart",
    "hair_back-n_bhm2021longfadedpart",
    "eye-m_01bs",
    "eyebrow-n_05",
    "mouth-n_02",
    "nose-n_21"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-novemberdailies2021bluelayeredshirts",
      "nameAr": "Plain Blue Layered Shirt (قميص / جاكيت)",
      "name": "Plain Blue Layered Shirt",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-novemberdailies2021bluelayeredshirts&type=clothing"
    },
    {
      "id": "pants-n_worstdayeverskypass2022acidwashjeans",
      "nameAr": "Acid Dunk (بنطال)",
      "name": "Acid Dunk",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_worstdayeverskypass2022acidwashjeans&type=clothing"
    },
    {
      "id": "shoes-n_pbalance_blue",
      "nameAr": "Blue Sneakers (أحذية)",
      "name": "Blue Sneakers",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_pbalance_blue&type=clothing"
    },
    {
      "id": "bag-n_room12019messengerbag",
      "nameAr": "Plain Black Messenger Bag (حقيبة / معطف)",
      "name": "Plain Black Messenger Bag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019messengerbag&type=clothing"
    },
    {
      "id": "necklace-n_room12019chain",
      "nameAr": "Plain Gold Chain (قلادة / وشاح)",
      "name": "Plain Gold Chain",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_room12019chain&type=clothing"
    },
    {
      "id": "hair_front-n_bhm2021longfadedpart",
      "nameAr": "Long Parted Fade (شعر أمامي)",
      "name": "Long Parted Fade",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_bhm2021longfadedpart&type=clothing"
    },
    {
      "id": "hair_back-n_bhm2021longfadedpart",
      "nameAr": "Long Parted Fade Back (شعر خلفي)",
      "name": "Long Parted Fade Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_bhm2021longfadedpart&type=clothing"
    },
    {
      "id": "eye-m_01bs",
      "nameAr": "m_01bs (عيون)",
      "name": "m_01bs",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_01bs&type=clothing"
    },
    {
      "id": "eyebrow-n_05",
      "nameAr": "Sleek Brows (حواجب)",
      "name": "Sleek Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_05&type=clothing"
    },
    {
      "id": "mouth-n_02",
      "nameAr": "The Gentleman (فم / شفاه)",
      "name": "The Gentleman",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_02&type=clothing"
    },
    {
      "id": "nose-n_21",
      "nameAr": "Brick Nose (أنف)",
      "name": "Brick Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_21&type=clothing"
    }
  ]
};

export const VIKING_WARRIOR_OUTFIT: OutfitPreset = {
  "id": "yellow_street_vibe_set",
  "num": 20,
  "name": "أصفر مشرق وستايل الشارع 💛⚡",
  "rawName": "أصفر مشرق وستايل الشارع 💛⚡",
  "description": "سويتر أصفر واسع مع جينز أسود فضفاض، سنيكرز أصفر مربع، وفاني باك أصفر.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-novemberdailies2021yellowoversizedsweater",
    "pants-novemberdailies2021blackbaggyjeans",
    "shoes-n_pineapplegrab2021checkeredsneaks",
    "bag-n_room32019fannypackyellow",
    "glasses-n_videorewards2021yellowglasses",
    "hair_front-n_casualteenskypass2021shortcurls",
    "hair_back-n_casualteenskypass2021shortcurls",
    "eye-m_30b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_07",
    "nose-n_17"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-novemberdailies2021yellowoversizedsweater",
      "nameAr": "Plain Yellow Oversized Sweater (قميص / جاكيت)",
      "name": "Plain Yellow Oversized Sweater",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-novemberdailies2021yellowoversizedsweater&type=clothing"
    },
    {
      "id": "pants-novemberdailies2021blackbaggyjeans",
      "nameAr": "Plain Black Baggy Jeans (بنطال)",
      "name": "Plain Black Baggy Jeans",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-novemberdailies2021blackbaggyjeans&type=clothing"
    },
    {
      "id": "shoes-n_pineapplegrab2021checkeredsneaks",
      "nameAr": "Yellow Checkered Sneaks (أحذية)",
      "name": "Yellow Checkered Sneaks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_pineapplegrab2021checkeredsneaks&type=clothing"
    },
    {
      "id": "bag-n_room32019fannypackyellow",
      "nameAr": "Yellow Fanny Pack (حقيبة / معطف)",
      "name": "Yellow Fanny Pack",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room32019fannypackyellow&type=clothing"
    },
    {
      "id": "glasses-n_videorewards2021yellowglasses",
      "nameAr": "Plain Yellow Glasses (نظارات)",
      "name": "Plain Yellow Glasses",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_videorewards2021yellowglasses&type=clothing"
    },
    {
      "id": "hair_front-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves (شعر أمامي)",
      "name": "Casual Messy Waves",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "hair_back-n_casualteenskypass2021shortcurls",
      "nameAr": "Casual Messy Waves Back (شعر خلفي)",
      "name": "Casual Messy Waves Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing"
    },
    {
      "id": "eye-m_30b",
      "nameAr": "Animated Eyes (عيون)",
      "name": "Animated Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_30b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_07",
      "nameAr": "Chipper Mouth (فم / شفاه)",
      "name": "Chipper Mouth",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_07&type=clothing"
    },
    {
      "id": "nose-n_17",
      "nameAr": "Tiny Nose (أنف)",
      "name": "Tiny Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_17&type=clothing"
    }
  ]
};

export const GALAXY_ASTRONAUT_OUTFIT: OutfitPreset = {
  "id": "gray_overalls_bucket_set",
  "num": 21,
  "name": "أوفرهول الجينز الرمادي الكاجوال 🩶🎒",
  "rawName": "أوفرهول الجينز الرمادي الكاجوال 🩶🎒",
  "description": "أوفرهول رمادي مريح مع باكت هات أسود وحقيبة ظهر وسنيكرز أبيض مكتنز.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "fullsuit-n_driverslicense2021grayoveralls",
    "shoes-n_room32019chunkysneaks",
    "hat-n_room32019buckethatblack_1",
    "bag-n_room12019backpack",
    "glasses-n_room12019circleframes",
    "hair_front-n_octhrsupport2024halfgrabshort",
    "hair_back-n_octhrsupport2024halfgrabshort",
    "eye-n_octhrsupport2024almond",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose",
    "blush-n_salonshop2018blush"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "fullsuit-n_driverslicense2021grayoveralls",
      "nameAr": "Oversized Overalls (بدلة كاملة)",
      "name": "Oversized Overalls",
      "category": "بدلة كاملة",
      "rarity": "common",
      "url": "https://high.rs/item?id=fullsuit-n_driverslicense2021grayoveralls&type=clothing"
    },
    {
      "id": "shoes-n_room32019chunkysneaks",
      "nameAr": "White Chunky Sneaks (أحذية)",
      "name": "White Chunky Sneaks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room32019chunkysneaks&type=clothing"
    },
    {
      "id": "hat-n_room32019buckethatblack_1",
      "nameAr": "Black Bucket Hat (قبعة / تاج)",
      "name": "Black Bucket Hat",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_room32019buckethatblack_1&type=clothing"
    },
    {
      "id": "bag-n_room12019backpack",
      "nameAr": "Basic Black Backpack (حقيبة / معطف)",
      "name": "Basic Black Backpack",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_room12019backpack&type=clothing"
    },
    {
      "id": "glasses-n_room12019circleframes",
      "nameAr": "Black Circular Frames (نظارات)",
      "name": "Black Circular Frames",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room12019circleframes&type=clothing"
    },
    {
      "id": "hair_front-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls (شعر أمامي)",
      "name": "Oopsie Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "hair_back-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls Back (شعر خلفي)",
      "name": "Oopsie Curls Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "eye-n_octhrsupport2024almond",
      "nameAr": "Bright & Busy Eyes (عيون)",
      "name": "Bright & Busy Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018blush",
      "nameAr": "Soft Blush (أحمر خدود)",
      "name": "Soft Blush",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018blush&type=clothing"
    }
  ]
};

export const VINTAGE_DETECTIVE_OUTFIT: OutfitPreset = {
  "id": "clean_white_denim_shorts",
  "num": 22,
  "name": "تيشيرت أبيض وشورت دينيم عصري ☀️👖",
  "rawName": "تيشيرت أبيض وشورت دينيم عصري ☀️👖",
  "description": "إطلالة صيفية خفيفة بتانك توب أبيض وشورت دينيم مغسول ونظارات شمسية أفياتور.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-n_videorewards2021whitetanktop",
    "shorts-m_washeddenim",
    "shoes-n_sneakers",
    "glasses-n_room22019aviators",
    "watch-n_room12019watch",
    "hair_front-m_36",
    "hair_back-m_36",
    "eye-m_26b",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_videorewards2021whitetanktop",
      "nameAr": "Plain White Tank Top (قميص / جاكيت)",
      "name": "Plain White Tank Top",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_videorewards2021whitetanktop&type=clothing"
    },
    {
      "id": "shorts-m_washeddenim",
      "nameAr": "Washed Denim (شورت)",
      "name": "Washed Denim",
      "category": "شورت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shorts-m_washeddenim&type=clothing"
    },
    {
      "id": "shoes-n_sneakers",
      "nameAr": "SF Sneakers (أحذية)",
      "name": "SF Sneakers",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_sneakers&type=clothing"
    },
    {
      "id": "glasses-n_room22019aviators",
      "nameAr": "Basic Aviators (نظارات)",
      "name": "Basic Aviators",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_room22019aviators&type=clothing"
    },
    {
      "id": "watch-n_room12019watch",
      "nameAr": "Basic Watch (ساعة / سوار)",
      "name": "Basic Watch",
      "category": "ساعة / سوار",
      "rarity": "common",
      "url": "https://high.rs/item?id=watch-n_room12019watch&type=clothing"
    },
    {
      "id": "hair_front-m_36",
      "nameAr": "Quiff (شعر أمامي)",
      "name": "Quiff",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_36&type=clothing"
    },
    {
      "id": "hair_back-m_36",
      "nameAr": "Quiff Back (شعر خلفي)",
      "name": "Quiff Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_36&type=clothing"
    },
    {
      "id": "eye-m_26b",
      "nameAr": "Almond Eyes (عيون)",
      "name": "Almond Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-m_26b&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    }
  ]
};

export const ROYAL_EMPRESS_OUTFIT: OutfitPreset = {
  "id": "white_hoodie_comfy_set",
  "num": 23,
  "name": "هودي أبيض نظيف وستايل مريح 🤍👟",
  "rawName": "هودي أبيض نظيف وستايل مريح 🤍👟",
  "description": "هودي أبيض أنيق مع بنطال رياضي رمادي وجوارب بيضاء وسنيكرز كلاسيكي وحقيبة قلب.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-n_womensmonth2024hoodiewhite",
    "pants-n_tightsweatpantsgrey",
    "shoes-n_whitelaceupdans",
    "sock-n_imagepositivity2023thicksockswhite",
    "bag-n_octhrsupport2024whiteheartbag",
    "hair_front-n_schoolreporterponytailhair",
    "hair_back-n_schoolreporterponytailhair",
    "eye-f_brightblueaccenteyes",
    "eyebrow-n_05",
    "mouth-f_16",
    "nose-n_17",
    "blush-n_salonshop2018blush"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_womensmonth2024hoodiewhite",
      "nameAr": "Women's Month 2024 Hoodie (قميص / جاكيت)",
      "name": "Women's Month 2024 Hoodie",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_womensmonth2024hoodiewhite&type=clothing"
    },
    {
      "id": "pants-n_tightsweatpantsgrey",
      "nameAr": "Tight Gray Sweatpants (بنطال)",
      "name": "Tight Gray Sweatpants",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_tightsweatpantsgrey&type=clothing"
    },
    {
      "id": "shoes-n_whitelaceupdans",
      "nameAr": "White Lace Up Dans (أحذية)",
      "name": "White Lace Up Dans",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_whitelaceupdans&type=clothing"
    },
    {
      "id": "sock-n_imagepositivity2023thicksockswhite",
      "nameAr": "White Fab N Full Socks (جوارب)",
      "name": "White Fab N Full Socks",
      "category": "جوارب",
      "rarity": "common",
      "url": "https://high.rs/item?id=sock-n_imagepositivity2023thicksockswhite&type=clothing"
    },
    {
      "id": "bag-n_octhrsupport2024whiteheartbag",
      "nameAr": "Hasty Postbag (حقيبة / معطف)",
      "name": "Hasty Postbag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_octhrsupport2024whiteheartbag&type=clothing"
    },
    {
      "id": "hair_front-n_schoolreporterponytailhair",
      "nameAr": "Peppy Pony (شعر أمامي)",
      "name": "Peppy Pony",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_schoolreporterponytailhair&type=clothing"
    },
    {
      "id": "hair_back-n_schoolreporterponytailhair",
      "nameAr": "Peppy Pony Back (شعر خلفي)",
      "name": "Peppy Pony Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_schoolreporterponytailhair&type=clothing"
    },
    {
      "id": "eye-f_brightblueaccenteyes",
      "nameAr": "Blue Accent Eyes (عيون)",
      "name": "Blue Accent Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-f_brightblueaccenteyes&type=clothing"
    },
    {
      "id": "eyebrow-n_05",
      "nameAr": "Sleek Brows (حواجب)",
      "name": "Sleek Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_05&type=clothing"
    },
    {
      "id": "mouth-f_16",
      "nameAr": "Filler Mouth (فم / شفاه)",
      "name": "Filler Mouth",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-f_16&type=clothing"
    },
    {
      "id": "nose-n_17",
      "nameAr": "Tiny Nose (أنف)",
      "name": "Tiny Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_17&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018blush",
      "nameAr": "Soft Blush (أحمر خدود)",
      "name": "Soft Blush",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018blush&type=clothing"
    }
  ]
};

export const WINTER_SNOW_PRINCESS_OUTFIT: OutfitPreset = {
  "id": "biker_leather_rebel_set",
  "num": 24,
  "name": "المتمرد بجاكيت الجلد الأسود 🖤🏍️",
  "rawName": "المتمرد بجاكيت الجلد الأسود 🖤🏍️",
  "description": "جاكيت جلد أسود مع جينز ممزق وبوت أسود قوي ونظارات داكنة وسلسلة عنق.",
  "category": "men",
  "itemIds": [
    "body-flesh",
    "shirt-n_taurusdaily2019leatherjacket",
    "pants-n_taurusdaily2019rippedjeans",
    "shoes-n_timberootslightblack",
    "glasses-n_scorpiodailies2019shades",
    "necklace-n_dailyquestoutfitnov2024chainnecklace",
    "hair_front-m_32",
    "hair_back-m_32",
    "eye-n_basic2018malealmondsleepy",
    "eyebrow-n_pineapplegrab2021_shavedbrow",
    "mouth-n_06",
    "nose-n_09"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_taurusdaily2019leatherjacket",
      "nameAr": "Taurus Jacket (قميص / جاكيت)",
      "name": "Taurus Jacket",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_taurusdaily2019leatherjacket&type=clothing"
    },
    {
      "id": "pants-n_taurusdaily2019rippedjeans",
      "nameAr": "Taurus Jeans (بنطال)",
      "name": "Taurus Jeans",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_taurusdaily2019rippedjeans&type=clothing"
    },
    {
      "id": "shoes-n_timberootslightblack",
      "nameAr": "Black Timber Boots (أحذية)",
      "name": "Black Timber Boots",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_timberootslightblack&type=clothing"
    },
    {
      "id": "glasses-n_scorpiodailies2019shades",
      "nameAr": "Dark Shades (نظارات)",
      "name": "Dark Shades",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_scorpiodailies2019shades&type=clothing"
    },
    {
      "id": "necklace-n_dailyquestoutfitnov2024chainnecklace",
      "nameAr": "Ash and Ember Chain (قلادة / وشاح)",
      "name": "Ash and Ember Chain",
      "category": "قلادة / وشاح",
      "rarity": "common",
      "url": "https://high.rs/item?id=necklace-n_dailyquestoutfitnov2024chainnecklace&type=clothing"
    },
    {
      "id": "hair_front-m_32",
      "nameAr": "Spiky (شعر أمامي)",
      "name": "Spiky",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-m_32&type=clothing"
    },
    {
      "id": "hair_back-m_32",
      "nameAr": "Spiky Back (شعر خلفي)",
      "name": "Spiky Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-m_32&type=clothing"
    },
    {
      "id": "eye-n_basic2018malealmondsleepy",
      "nameAr": "Sleepy Almond (masc) (عيون)",
      "name": "Sleepy Almond (masc)",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_basic2018malealmondsleepy&type=clothing"
    },
    {
      "id": "eyebrow-n_pineapplegrab2021_shavedbrow",
      "nameAr": "Eyebrow Cut (حواجب)",
      "name": "Eyebrow Cut",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_pineapplegrab2021_shavedbrow&type=clothing"
    },
    {
      "id": "mouth-n_06",
      "nameAr": "The Smirk (فم / شفاه)",
      "name": "The Smirk",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_06&type=clothing"
    },
    {
      "id": "nose-n_09",
      "nameAr": "Pointy Nose (أنف)",
      "name": "Pointy Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_09&type=clothing"
    }
  ]
};

export const URBAN_SKATER_OUTFIT: OutfitPreset = {
  "id": "purple_oversized_urban_set",
  "num": 25,
  "name": "أوفرسايز بنفسجي وجينز أبيض 💜👟",
  "rawName": "أوفرسايز بنفسجي وجينز أبيض 💜👟",
  "description": "سويتر بنفسجي عصري مع جينز أبيض فضفاض وأقراط جمشت وحذاء سنيكرز أبيض وأسود.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-novemberdailies2021purpleoversizedsweater",
    "pants-novemberdailies2021whitebaggyjeans",
    "shoes-n_scorpiodailies2019sneaks",
    "glasses-n_10",
    "earrings-n_virgo2019virgoamythestearring",
    "hair_front-n_bhm2021tripplebun",
    "hair_back-n_bhm2021tripplebun",
    "eye-n_basic2018smokeyeye",
    "eyebrow-n_20",
    "mouth-n_salonshopshop2018overdrawnlips",
    "nose-n_salonshop2018highlighternose"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-novemberdailies2021purpleoversizedsweater",
      "nameAr": "Plain Purple Oversized Sweater (قميص / جاكيت)",
      "name": "Plain Purple Oversized Sweater",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-novemberdailies2021purpleoversizedsweater&type=clothing"
    },
    {
      "id": "pants-novemberdailies2021whitebaggyjeans",
      "nameAr": "Plain White Baggy Jeans (بنطال)",
      "name": "Plain White Baggy Jeans",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-novemberdailies2021whitebaggyjeans&type=clothing"
    },
    {
      "id": "shoes-n_scorpiodailies2019sneaks",
      "nameAr": "Black n White Sneaks (أحذية)",
      "name": "Black n White Sneaks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_scorpiodailies2019sneaks&type=clothing"
    },
    {
      "id": "glasses-n_10",
      "nameAr": "Faded Shades (نظارات)",
      "name": "Faded Shades",
      "category": "نظارات",
      "rarity": "common",
      "url": "https://high.rs/item?id=glasses-n_10&type=clothing"
    },
    {
      "id": "earrings-n_virgo2019virgoamythestearring",
      "nameAr": "Amethyst Earring  (أقراط)",
      "name": "Amethyst Earring ",
      "category": "أقراط",
      "rarity": "common",
      "url": "https://high.rs/item?id=earrings-n_virgo2019virgoamythestearring&type=clothing"
    },
    {
      "id": "hair_front-n_bhm2021tripplebun",
      "nameAr": "Triple Bun (شعر أمامي)",
      "name": "Triple Bun",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_bhm2021tripplebun&type=clothing"
    },
    {
      "id": "hair_back-n_bhm2021tripplebun",
      "nameAr": "Triple Bun Back (شعر خلفي)",
      "name": "Triple Bun Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_bhm2021tripplebun&type=clothing"
    },
    {
      "id": "eye-n_basic2018smokeyeye",
      "nameAr": "Smokey Eye (عيون)",
      "name": "Smokey Eye",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_basic2018smokeyeye&type=clothing"
    },
    {
      "id": "eyebrow-n_20",
      "nameAr": "Sultry Brows (حواجب)",
      "name": "Sultry Brows",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_20&type=clothing"
    },
    {
      "id": "mouth-n_salonshopshop2018overdrawnlips",
      "nameAr": "Overdrawn Lips (فم / شفاه)",
      "name": "Overdrawn Lips",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_salonshopshop2018overdrawnlips&type=clothing"
    },
    {
      "id": "nose-n_salonshop2018highlighternose",
      "nameAr": "Nose Highlight (أنف)",
      "name": "Nose Highlight",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_salonshop2018highlighternose&type=clothing"
    }
  ]
};

export const CODE_SNIPPET_PRESET_OUTFIT: OutfitPreset = {
  "id": "code_pastel_overalls_set",
  "num": 26,
  "name": "أوفرهول الربيع الباستيل المبهج 🌸🌼",
  "rawName": "أوفرهول الربيع الباستيل المبهج 🌸🌼",
  "description": "أوفرهول ملون مبهج مع سنيكرز أبيض وتوت باق التوليب وقبعة لطيفة.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "fullsuit-n_eastershop2021overalls",
    "shoes-n_room32019chunkysneaks",
    "bag-n_mayflowersudcskypass2023goombitulipgoosetotebag",
    "hat-n_septemberdailies2017chickadeehood_3",
    "hair_front-n_octhrsupport2024halfgrabshort",
    "hair_back-n_octhrsupport2024halfgrabshort",
    "eye-n_octhrsupport2024almond",
    "eyebrow-n_octhrsupport2024brashedbrows",
    "mouth-n_octhrsupport2024sweetlips",
    "nose-n_octhrsupport2024blushednose",
    "blush-n_salonshop2018blush"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "fullsuit-n_eastershop2021overalls",
      "nameAr": "Easter Overalls  (بدلة كاملة)",
      "name": "Easter Overalls ",
      "category": "بدلة كاملة",
      "rarity": "common",
      "url": "https://high.rs/item?id=fullsuit-n_eastershop2021overalls&type=clothing"
    },
    {
      "id": "shoes-n_room32019chunkysneaks",
      "nameAr": "White Chunky Sneaks (أحذية)",
      "name": "White Chunky Sneaks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_room32019chunkysneaks&type=clothing"
    },
    {
      "id": "bag-n_mayflowersudcskypass2023goombitulipgoosetotebag",
      "nameAr": "Goosy Tulip Bag (حقيبة / معطف)",
      "name": "Goosy Tulip Bag",
      "category": "حقيبة / معطف",
      "rarity": "common",
      "url": "https://high.rs/item?id=bag-n_mayflowersudcskypass2023goombitulipgoosetotebag&type=clothing"
    },
    {
      "id": "hat-n_septemberdailies2017chickadeehood_3",
      "nameAr": "Chickadee Hood (قبعة / تاج)",
      "name": "Chickadee Hood",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_septemberdailies2017chickadeehood_3&type=clothing"
    },
    {
      "id": "hair_front-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls (شعر أمامي)",
      "name": "Oopsie Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "hair_back-n_octhrsupport2024halfgrabshort",
      "nameAr": "Oopsie Curls Back (شعر خلفي)",
      "name": "Oopsie Curls Back",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing"
    },
    {
      "id": "eye-n_octhrsupport2024almond",
      "nameAr": "Bright & Busy Eyes (عيون)",
      "name": "Bright & Busy Eyes",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing"
    },
    {
      "id": "eyebrow-n_octhrsupport2024brashedbrows",
      "nameAr": "Gentle Flicks (حواجب)",
      "name": "Gentle Flicks",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing"
    },
    {
      "id": "mouth-n_octhrsupport2024sweetlips",
      "nameAr": "Busy Bee Smile (فم / شفاه)",
      "name": "Busy Bee Smile",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing"
    },
    {
      "id": "nose-n_octhrsupport2024blushednose",
      "nameAr": "Rosy Rush Nose (أنف)",
      "name": "Rosy Rush Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing"
    },
    {
      "id": "blush-n_salonshop2018blush",
      "nameAr": "Soft Blush (أحمر خدود)",
      "name": "Soft Blush",
      "category": "أحمر خدود",
      "rarity": "common",
      "url": "https://high.rs/item?id=blush-n_salonshop2018blush&type=clothing"
    }
  ]
};

export const OFFICIAL_PRESET_OUTFIT: OutfitPreset = {
  "id": "skater_urban_xoxo_set",
  "num": 27,
  "name": "ستريت السكيتبورد والشارع 🛹🖤",
  "rawName": "ستريت السكيتبورد والشارع 🛹🖤",
  "description": "إطلالة تزلج متكاملة بلوح XOXO، قفازات نصفية، قبعة كاب وتيشيرت أسود عصري.",
  "category": "casual",
  "itemIds": [
    "body-flesh",
    "shirt-n_yeeshirtblack",
    "pants-n_room32019longtrackshortsblack",
    "shoes-n_septskypass2021athletickicks",
    "handbag-n_room32019skateboardxo",
    "hat-n_septskypass2021piercedcap_1",
    "gloves-n_2016skaterhalfgloves",
    "hair_front-n_gluttonygrab2020messyboyhair",
    "hair_back-n_gluttonygrab2020messyboyhair",
    "eye-n_basic2018malealmondsleepy",
    "eyebrow-n_pineapplegrab2021_shavedbrow",
    "mouth-n_06",
    "nose-n_09"
  ],
  "items": [
    {
      "id": "body-flesh",
      "nameAr": "بشرة البوت (فتح الأساس)",
      "name": "Body Flesh",
      "category": "بشرة الأساس",
      "rarity": "common",
      "url": "https://high.rs/item?id=body-flesh&type=clothing"
    },
    {
      "id": "shirt-n_yeeshirtblack",
      "nameAr": "Black Yee Shirt (قميص / جاكيت)",
      "name": "Black Yee Shirt",
      "category": "قميص / جاكيت",
      "rarity": "common",
      "url": "https://high.rs/item?id=shirt-n_yeeshirtblack&type=clothing"
    },
    {
      "id": "pants-n_room32019longtrackshortsblack",
      "nameAr": "Black Track Shorts (بنطال)",
      "name": "Black Track Shorts",
      "category": "بنطال",
      "rarity": "common",
      "url": "https://high.rs/item?id=pants-n_room32019longtrackshortsblack&type=clothing"
    },
    {
      "id": "shoes-n_septskypass2021athletickicks",
      "nameAr": "Jaywalk Kicks (أحذية)",
      "name": "Jaywalk Kicks",
      "category": "أحذية",
      "rarity": "common",
      "url": "https://high.rs/item?id=shoes-n_septskypass2021athletickicks&type=clothing"
    },
    {
      "id": "handbag-n_room32019skateboardxo",
      "nameAr": "XOXO Skateboard (إكسسوار يد)",
      "name": "XOXO Skateboard",
      "category": "إكسسوار يد",
      "rarity": "common",
      "url": "https://high.rs/item?id=handbag-n_room32019skateboardxo&type=clothing"
    },
    {
      "id": "hat-n_septskypass2021piercedcap_1",
      "nameAr": "Pierced Cap (قبعة / تاج)",
      "name": "Pierced Cap",
      "category": "قبعة / تاج",
      "rarity": "common",
      "url": "https://high.rs/item?id=hat-n_septskypass2021piercedcap_1&type=clothing"
    },
    {
      "id": "gloves-n_2016skaterhalfgloves",
      "nameAr": "Skater Half Gloves (قفازات)",
      "name": "Skater Half Gloves",
      "category": "قفازات",
      "rarity": "common",
      "url": "https://high.rs/item?id=gloves-n_2016skaterhalfgloves&type=clothing"
    },
    {
      "id": "hair_front-n_gluttonygrab2020messyboyhair",
      "nameAr": "Unkempt Curls (شعر أمامي)",
      "name": "Unkempt Curls",
      "category": "شعر أمامي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_front-n_gluttonygrab2020messyboyhair&type=clothing"
    },
    {
      "id": "hair_back-n_gluttonygrab2020messyboyhair",
      "nameAr": "Unkempt Curls (شعر خلفي)",
      "name": "Unkempt Curls",
      "category": "شعر خلفي",
      "rarity": "common",
      "url": "https://high.rs/item?id=hair_back-n_gluttonygrab2020messyboyhair&type=clothing"
    },
    {
      "id": "eye-n_basic2018malealmondsleepy",
      "nameAr": "Sleepy Almond (masc) (عيون)",
      "name": "Sleepy Almond (masc)",
      "category": "عيون",
      "rarity": "common",
      "url": "https://high.rs/item?id=eye-n_basic2018malealmondsleepy&type=clothing"
    },
    {
      "id": "eyebrow-n_pineapplegrab2021_shavedbrow",
      "nameAr": "Eyebrow Cut (حواجب)",
      "name": "Eyebrow Cut",
      "category": "حواجب",
      "rarity": "common",
      "url": "https://high.rs/item?id=eyebrow-n_pineapplegrab2021_shavedbrow&type=clothing"
    },
    {
      "id": "mouth-n_06",
      "nameAr": "The Smirk (فم / شفاه)",
      "name": "The Smirk",
      "category": "فم / شفاه",
      "rarity": "common",
      "url": "https://high.rs/item?id=mouth-n_06&type=clothing"
    },
    {
      "id": "nose-n_09",
      "nameAr": "Pointy Nose (أنف)",
      "name": "Pointy Nose",
      "category": "أنف",
      "rarity": "common",
      "url": "https://high.rs/item?id=nose-n_09&type=clothing"
    }
  ]
};

export const ALL_OUTFIT_PRESETS: OutfitPreset[] = [
  { ...HOTEL_MAN_OUTFIT, num: 1, category: 'men' },
  { ...NAVY_SWIMWEAR_OUTFIT, num: 2, category: 'summer' },
  { ...BLACK_SUIT_MAN_OUTFIT, num: 3, category: 'formal' },
  { ...BOY_BLACK_JACKET_OUTFIT, num: 4, category: 'men' },
  { ...NEW_PINK_SKIRT_OUTFIT, num: 5, category: 'women' },
  { ...GOTHIC_BLACK_OUTFIT, num: 6, category: 'formal' },
  { ...PURPLE_BUTTERFLY_OUTFIT, num: 7, category: 'formal' },
  { ...ANGEL_WHITE_DRESS_OUTFIT, num: 8, category: 'formal' },
  { ...CASUAL_STREETWEAR_OUTFIT, num: 9, category: 'formal' },
  { ...GOLDEN_ROYAL_OUTFIT, num: 10, category: 'formal' },
  { ...ANIME_SCHOOL_OUTFIT, num: 11, category: 'formal' },
  { ...CYBERPUNK_NEON_OUTFIT, num: 12, category: 'formal' },
  { ...PASTEL_FAIRY_OUTFIT, num: 13, category: 'formal' },
  { ...RED_VELVET_TUXEDO_OUTFIT, num: 14, category: 'formal' },
  { ...SUMMER_BEACH_BOY_OUTFIT, num: 15, category: 'formal' },
  { ...DARK_ACADEMIA_OUTFIT, num: 16, category: 'casual' },
  { ...Y2K_POP_STAR_OUTFIT, num: 17, category: 'casual' },
  { ...KAWAII_BUNNY_OUTFIT, num: 18, category: 'casual' },
  { ...ROCKSTAR_LEATHER_OUTFIT, num: 19, category: 'casual' },
  { ...VIKING_WARRIOR_OUTFIT, num: 20, category: 'casual' },
  { ...GALAXY_ASTRONAUT_OUTFIT, num: 21, category: 'casual' },
  { ...VINTAGE_DETECTIVE_OUTFIT, num: 22, category: 'casual' },
  { ...ROYAL_EMPRESS_OUTFIT, num: 23, category: 'casual' },
  { ...WINTER_SNOW_PRINCESS_OUTFIT, num: 24, category: 'men' },
  { ...URBAN_SKATER_OUTFIT, num: 25, category: 'casual' },
  { ...CODE_SNIPPET_PRESET_OUTFIT, num: 26, category: 'casual' },
  { ...OFFICIAL_PRESET_OUTFIT, num: 27, category: 'casual' },
  ...NEW_50_OUTFIT_PRESETS,
  ...NEW_50_OUTFIT_PRESETS_PART2,
  ...NEW_50_OUTFIT_PRESETS_PART3
];

export function getItemCategoryAr(itemId: string): string {
  if (!itemId) return 'قطعة أخرى';
  const prefix = itemId.split('-')[0];
  const catMap: Record<string, string> = {
    'shirt': 'قميص / جاكيت',
    'dress': 'فستان',
    'jacket': 'جاكيت',
    'top': 'قميص علوي',
    'pants': 'بنطال / جينز',
    'shorts': 'شورت / بنطال',
    'skirt': 'تنورة',
    'shoes': 'أحذية',
    'shoe': 'أحذية',
    'boots': 'أحذية',
    'hair_front': 'شعر أمامي',
    'hair_back': 'شعر خلفي',
    'glasses': 'نظارات',
    'bag': 'حقيبة / أورا',
    'handbag': 'إكسسوار يد',
    'gloves': 'قفازات',
    'hat': 'قبعة',
    'eye': 'عيون',
    'eyes': 'عيون',
    'eyebrow': 'حواجب',
    'eyebrows': 'حواجب',
    'mouth': 'فم / شفاه',
    'mouths': 'فم / شفاه',
    'nose': 'أنف',
    'noses': 'أنف',
    'freckle': 'ملامح / كنتور',
    'freckles': 'ملامح / كنتور',
    'body': 'بشرة الأساس',
    'fullsuit': 'بدلة كاملة',
    'sock': 'جوارب',
    'socks': 'جوارب',
    'watch': 'ساعة',
    'earrings': 'أقراط'
  };
  return catMap[prefix] || 'قطعة ملابس';
}

export function convertCustomOutfitToPreset(custom: { 
  id: string; 
  num?: number | string; 
  name: string; 
  rawName?: string;
  description?: string; 
  itemIds: string[];
  createdBy?: string;
}): OutfitPreset {
  const items: OutfitItemDef[] = (custom.itemIds || []).map(id => {
    const category = getItemCategoryAr(id);
    const cleanName = id.replace(/^[a-z_]+-[a-z_]*/i, '').replace(/_/g, ' ');
    return {
      id,
      nameAr: `${category} (${cleanName || id})`,
      category,
      url: `https://high.rs/item?id=${id}&type=clothing`
    };
  });

  const parsedNum = custom.num ? parseInt(String(custom.num), 10) : undefined;
  const cleanName = custom.rawName || (custom.name ? custom.name.replace(/^\d+[:\s-]*/, '') : 'طقم مخصص');

  return {
    id: custom.id,
    num: parsedNum,
    name: cleanName,
    description: custom.description || 'طقم محفوظ تلقائياً ومستضاف لجميع البوتات عبر الشات والموقع',
    items,
    isCustom: true,
    category: 'custom',
    createdBy: custom.createdBy
  };
}

export function extractHighriseItemId(inputUrlOrId: string): string {
  if (!inputUrlOrId || typeof inputUrlOrId !== 'string') return '';
  const trimmed = inputUrlOrId.trim();
  const urlParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_\-]+)/i);
  if (urlParamMatch) return urlParamMatch[1];

  const urlPathMatch = trimmed.match(/\/item\/([a-zA-Z0-9_\-]+)/i);
  if (urlPathMatch) return urlPathMatch[1];

  const idMatch = trimmed.match(/([a-zA-Z0-9_]+-[a-zA-Z0-9_\-]+)/i);
  if (idMatch) return idMatch[1];

  return trimmed;
}
