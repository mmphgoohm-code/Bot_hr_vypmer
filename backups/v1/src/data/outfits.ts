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

export const NAVY_SWIMWEAR_OUTFIT: OutfitPreset = {
  id: 'navy_swimwear_set',
  name: 'طقم بحري 🌊🖤👙',
  description: 'طقم بحري أنيق يتضمن توب أسود وبنطال بيكيني مع ملامح وشعر الفتاة الوردي الناعم.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_swimwear2018blackhaltertop', nameAr: 'توب بحري أسود 👙🖤', category: 'توب / قميص', url: 'https://high.rs/item?id=shirt-n_swimwear2018blackhaltertop&type=clothing' },
    { id: 'pants-n_swimwear2018blacktiebikinibottom', nameAr: 'بيكيني بحري أسود 🩲🖤', category: 'بنطال / بيكيني', url: 'https://high.rs/item?id=pants-n_swimwear2018blacktiebikinibottom&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي مميز 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_octhrsupport2024halfgrabshort', nameAr: 'شعر خلفي مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'eye-n_octhrsupport2024almond', nameAr: 'عيون اللوزية المميزة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب ناعمة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر كيوت 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الكنتور والوجه ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const HOTEL_MAN_OUTFIT: OutfitPreset = {
  id: 'hotel_man_set',
  name: 'رجل فندق 🏨👔✨',
  description: 'طقم رجل فندق الأنيق والراقي يتضمن قميص النزهة الصيفية وجاكيت البدلة، النظارات البيضاء، بنطال الكارجو، حذاء الكونفرس، والشعر الكيرلي الأمامي والخلفي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت البدلة الأنيقة 🧥', category: 'قميص / جاكيت', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'bag-n_junepicnicskypassudc2023cozypicnicshirt', nameAr: 'معطف قميص النزهة الصيفية 🧥👔', category: 'حقيبة / معطف', url: 'https://high.rs/item?id=bag-n_junepicnicskypassudc2023cozypicnicshirt&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_converse', nameAr: 'حذاء كلاسيك كونفرس 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_converse&type=clothing' },
    { id: 'glasses-n_room12019halfrimwhite', nameAr: 'نظارات إطار نصف أبيض 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_room12019halfrimwhite&type=clothing' },
    { id: 'hair_front-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون أنمي جذابة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب حادة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'فم مفتوح مبتسم 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_01', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_01&type=clothing' },
    { id: 'freckle-n_basic2018freckle22', nameAr: 'نمش وملامح ناعمة ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_basic2018freckle22&type=clothing' }
  ]
};

export const BLACK_SUIT_MAN_OUTFIT: OutfitPreset = {
  id: 'black_suit_man_set',
  name: 'رجل بدلة اسود 🖤👔🌹',
  description: 'طقم رجالي أنيق يتضمن البدلة السوداء، النظارات الدائرية، وردة اليد الحمراء، وعيون الأنمي والبنطال الكارجو.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت البدلة السوداء الحمراء 🧥👔', category: 'جاكيت / قميص', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'handbag-n_room22019rose', nameAr: 'وردة يد حمراء أنيقة 🌹', category: 'إكسسوار يد', url: 'https://high.rs/item?id=handbag-n_room22019rose&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات دائرية 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'shoes-n_videorewards2021blacksandals', nameAr: 'حذاء صندل أسود 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_videorewards2021blacksandals&type=clothing' },
    { id: 'hair_front-n_malenew16', nameAr: 'شعر رجالي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_malenew16&type=clothing' },
    { id: 'hair_back-n_malenew16', nameAr: 'شعر رجالي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_malenew16&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون أنمي جذابة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب حادة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_01', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_01&type=clothing' },
    { id: 'freckle-n_basic2018freckle22', nameAr: 'نمش وملامح ناعمة ✨', category: 'فركل', url: 'https://high.rs/item?id=freckle-n_basic2018freckle22&type=clothing' }
  ]
};

export const BOY_BLACK_JACKET_OUTFIT: OutfitPreset = {
  id: 'boy_black_jacket_set',
  name: 'طقم ولد جاكيت اسود 🖤🍔',
  description: 'طقم شبابي أنيق يتضمن سويتر البرجر، البنطال الممزق العصري، الحذاء الأبيض، والشعر الكيرلي المجعد.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_fastfoodskypass2023burgersweater', nameAr: 'سويتر البرجر والجاكيت الأسود 🍔🖤', category: 'قميص / سويتر', url: 'https://high.rs/item?id=shirt-n_fastfoodskypass2023burgersweater&type=clothing' },
    { id: 'pants-n_friendlymonstersmarchskypass2022patchedpants', nameAr: 'بنطال مزخرف وممزق عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_friendlymonstersmarchskypass2022patchedpants&type=clothing' },
    { id: 'shoes-n_whitelaceupdans', nameAr: 'حذاء أبيض برباط 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_whitelaceupdans&type=clothing' },
    { id: 'hair_front-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'eye-m_01bs', nameAr: 'عيون ولد كلاسيكية 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-m_01bs&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'eyebrow-n_octhrsupport2024brashedbrows', nameAr: 'حواجب مرتفعة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_octhrsupport2024brashedbrows&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الوجه الكنتور ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const NEW_PINK_SKIRT_OUTFIT: OutfitPreset = {
  id: 'pink_shirt_skirt_kitty_set',
  name: 'طقم التنورة الوردي وحقيبة القطة 👚🌸🐱',
  description: 'طقم أنيق بستايل كواي يتضمن القبعة والقميص والتنورة الوردي، حقيبة القطة، الحذاء الوردي، والشفاه الحلوة.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'hat-n_octhrsupport2024pinkcap', nameAr: 'قبعة كاب وردية أنيقة 🧢💗', category: 'قبعة', url: 'https://high.rs/item?id=hat-n_octhrsupport2024pinkcap&type=clothing' },
    { id: 'shirt-n_octhrsupport2024pinkshirtnskirt', nameAr: 'قميص وتنورة وردية أنيقة 👚', category: 'قميص وتنورة', url: 'https://high.rs/item?id=shirt-n_octhrsupport2024pinkshirtnskirt&type=clothing' },
    { id: 'bag-n_emeralddaily2020thekitty', nameAr: 'حقيبة القطة الكيوت 👜🐱', category: 'حقيبة', url: 'https://high.rs/item?id=bag-n_emeralddaily2020thekitty&type=clothing' },
    { id: 'shoes-n_octhrsupport2024pinkplatformwhitepantys', nameAr: 'حذاء كعب وردي مع كولون 👠', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_octhrsupport2024pinkplatformwhitepantys&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي مميز 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_octhrsupport2024halfgrabshort', nameAr: 'شعر خلفي مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'eye-n_octhrsupport2024almond', nameAr: 'عيون اللوزية المميزة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب ناعمة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر كيوت 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الكنتور والوجه ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const CODE_SNIPPET_PRESET_OUTFIT: OutfitPreset = {
  id: 'user_code_snippet_set',
  name: 'طقم الكود المباشر (Overalls & Prestige Waves) 🌸✨',
  description: 'الطقم المباشر المأخوذ من كودك البرمجي ويتضمن الأوفرول، باقة الورد، شعر الويف المميز، والملامح الأساسية.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'eye-n_octhrsupport2024almond', nameAr: 'عيون اللوزية المميزة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب ناعمة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'nose-n_basic2018newnose05', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_basic2018newnose05&type=clothing' },
    { id: 'mouth-basic2018chippermouth', nameAr: 'فم مبتسم 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-basic2018chippermouth&type=clothing' },
    { id: 'freckle-n_basic2018freckle04', nameAr: 'نمش خفيف ✨', category: 'فركل', url: 'https://high.rs/item?id=freckle-n_basic2018freckle04&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي قصير 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر خلفي امواج مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'fullsuit-n_eastershop2021overalls', nameAr: 'بدلة الأوفرول (Overalls) 👗', category: 'بدلة', url: 'https://high.rs/item?id=fullsuit-n_eastershop2021overalls&type=clothing' },
    { id: 'handbag-n_MothersDay2018bouquet', nameAr: 'باقة ورد يد موقعة 💐', category: 'حقيبة / إكسسوار', url: 'https://high.rs/item?id=handbag-n_MothersDay2018bouquet&type=clothing' },
    { id: 'shoes-n_room32019socksneakersgrey', nameAr: 'حذاء رمادي رياضي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_room32019socksneakersgrey&type=clothing' }
  ]
};

export const GOTHIC_BLACK_OUTFIT: OutfitPreset = {
  id: 'gothic_black_set',
  name: 'طقم القوطي الجريء 🖤⛓️🥀',
  description: 'طقم قوطي أسود فاخر مع شعر العرق وشعر الخلفية، النظارات البنية، والبنطال الكارجو مع أحذية الكونفرس.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت البدلة السوداء الحمراء 🧥👔', category: 'قميص / جاكيت', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_converse', nameAr: 'حذاء كلاسيك كونفرس 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_converse&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات دائرية بنية 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'hair_front-n_gothatlantis2021malehair', nameAr: 'شعر قوطي أسود أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_gothatlantis2021malehair&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون أنمي سوداء 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب حادة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_01', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_01&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد وجه كنتور ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const PURPLE_BUTTERFLY_OUTFIT: OutfitPreset = {
  id: 'purple_butterfly_set',
  name: 'طقم الفراشة الملكي الأرجواني 💜🦋✨',
  description: 'طقم ساحر بستايل الفراشة والأورورا الملكية يتضمن الفستان الوردي، الأورا الساطعة، شعر الويف، والعيون التركوازية.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_weddingbubblegrab2022shortpinkdresscurvy', nameAr: 'فستان وردي فاخر 👗', category: 'فستان / قميص', url: 'https://high.rs/item?id=shirt-n_weddingbubblegrab2022shortpinkdresscurvy&type=clothing' },
    { id: 'bag-n_opaldailies2020blackopalstaraura', nameAr: 'أورا هالة أوبال الساطعة 💫✨', category: 'حقيبة / أورا', url: 'https://high.rs/item?id=bag-n_opaldailies2020blackopalstaraura&type=clothing' },
    { id: 'pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever', nameAr: 'بنطال أبيض بسلسلة أنيقة 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever&type=clothing' },
    { id: 'shoes-n_pixelshoespink', nameAr: 'حذاء بكسل وردي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_pixelshoespink&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي مميز 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر خلفي أمواج مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'eye-n_decturquoise2020turquoiseeyes', nameAr: 'عيون تركواز ساطعة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_decturquoise2020turquoiseeyes&type=clothing' },
    { id: 'eyebrow-n_dailyquest2024cutbrows', nameAr: 'حواجب مميزة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_dailyquest2024cutbrows&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر كيوت 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الكنتور والوجه ✨', category: 'فركل / ملامح', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const OFFICIAL_PRESET_OUTFIT: OutfitPreset = {
  id: 'snow_and_black_bot_set',
  name: 'طقم البوت الملكي والوشاح الشتوي ❄️🖤',
  description: 'طقم فاخر متكامل يتضمن الجاكيت الشتوي مع الوشاح، قبعة البوت، الحذاء الأسود، والقفازات والملامح الخاصة.',
  items: [
    {
      id: 'freckle-n_registrationavatars2023contour',
      nameAr: 'تحديد الوجه الكنتور والنمش ✨',
      category: 'فركل / ملامح',
      url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing'
    },
    {
      id: 'nose-n_01',
      nameAr: 'الأنف الكلاسيكي 👃',
      category: 'أنف',
      url: 'https://high.rs/item?id=nose-n_01&type=clothing'
    },
    {
      id: 'eye-n_decturquoise2020turquoiseeyes',
      nameAr: 'العيون التركوازية الساطعة 👁️',
      category: 'عيون',
      url: 'https://high.rs/item?id=eye-n_decturquoise2020turquoiseeyes&type=clothing'
    },
    {
      id: 'pants-n_2016snowboardpants',
      nameAr: 'بنطال التزلج الثلجي 👖',
      category: 'بنطال',
      url: 'https://high.rs/item?id=pants-n_2016snowboardpants&type=clothing'
    },
    {
      id: 'shoes-n_2016snowboardbootsblack',
      nameAr: 'حذاء التزلج الأسود الفاخر 👟',
      category: 'أحذية',
      url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing'
    },
    {
      id: 'hair_front-n_arcticfriendsskypass2022frozentipsmale',
      nameAr: 'الشعر الأمامي الثلجي 💇‍♂️',
      category: 'شعر أمامي',
      url: 'https://high.rs/item?id=hair_front-n_arcticfriendsskypass2022frozentipsmale&type=clothing'
    },
    {
      id: 'shirt-n_dailyfallscarfjacket',
      nameAr: 'جاكيت الوشاح الشتوي الدافيء 🧥',
      category: 'قميص / جاكيت',
      url: 'https://high.rs/item?id=shirt-n_dailyfallscarfjacket&type=clothing'
    },
    {
      id: 'mouth-n_aprilfoolsinvisible2020mouth',
      nameAr: 'الفم الشفاف الخاص 👄',
      category: 'فم',
      url: 'https://high.rs/item?id=mouth-n_aprilfoolsinvisible2020mouth&type=clothing'
    },
    {
      id: 'eyebrow-n_dailyquest2024cutbrows',
      nameAr: 'الحواجب الحادة المميزة 🤨',
      category: 'حواجب',
      url: 'https://high.rs/item?id=eyebrow-n_dailyquest2024cutbrows&type=clothing'
    },
    {
      id: 'gloves-n_casinobothands',
      nameAr: 'قفازات الكازينو الذهبية 🧤',
      category: 'قفازات',
      url: 'https://high.rs/item?id=gloves-n_casinobothands&type=clothing'
    },
    {
      id: 'hat-n_brucebothead_3',
      nameAr: 'قبعة رأس البوت الروبوتية 🤖',
      category: 'قبعة',
      url: 'https://high.rs/item?id=hat-n_brucebothead_3&type=clothing'
    },
    {
      id: 'hair_back-n_arcticfriendsskypass2022frozentipsmale',
      nameAr: 'الشعر الخلفي الثلجي 💇',
      category: 'شعر خلفي',
      url: 'https://high.rs/item?id=hair_back-n_arcticfriendsskypass2022frozentipsmale&type=clothing'
    }
  ]
};

export const ANGEL_WHITE_DRESS_OUTFIT: OutfitPreset = {
  id: 'angel_white_dress_set',
  name: 'طقم الملاك الأبيض الفاخر 👼🤍✨',
  description: 'طقم ملاك أبيض ملكي مع فستان اللؤلؤ الأبيض، شعر الويف المميز، والأورا الساطعة مع العيون التركوازية.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_weddingbubblegrab2022shortpinkdresscurvy', nameAr: 'فستان اللؤلؤ الأبيض الفاخر 👗', category: 'فستان', url: 'https://high.rs/item?id=shirt-n_weddingbubblegrab2022shortpinkdresscurvy&type=clothing' },
    { id: 'pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever', nameAr: 'بنطال أبيض بسلسلة 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever&type=clothing' },
    { id: 'shoes-n_pixelshoespink', nameAr: 'حذاء بكسل وردي أنيق 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_pixelshoespink&type=clothing' },
    { id: 'bag-n_opaldailies2020blackopalstaraura', nameAr: 'أورا هالة أوبال الساطعة 💫✨', category: 'أورا', url: 'https://high.rs/item?id=bag-n_opaldailies2020blackopalstaraura&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي مميز 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر خلفي أمواج مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'eye-n_decturquoise2020turquoiseeyes', nameAr: 'عيون تركوازية ساطعة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_decturquoise2020turquoiseeyes&type=clothing' },
    { id: 'eyebrow-n_dailyquest2024cutbrows', nameAr: 'حواجب ناعمة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_dailyquest2024cutbrows&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر كيوت 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الكنتور والوجه ✨', category: 'فركل', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const CASUAL_STREETWEAR_OUTFIT: OutfitPreset = {
  id: 'casual_streetwear_set',
  name: 'طقم الستريت وير العصري 🧢👟🔥',
  description: 'طقم كاجوال شبابي عصري بسويت شيرت البرجر، بنطال الكارجو الأسود، حذاء الكونفرس، وقبعة الكاب.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_fastfoodskypass2023burgersweater', nameAr: 'سويتر البرجر والجاكيت الأسود 🍔', category: 'قميص / سويتر', url: 'https://high.rs/item?id=shirt-n_fastfoodskypass2023burgersweater&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_converse', nameAr: 'حذاء كلاسيك كونفرس 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_converse&type=clothing' },
    { id: 'hat-n_octhrsupport2024pinkcap', nameAr: 'قبعة كاب أنيقة 🧢', category: 'قبعة', url: 'https://high.rs/item?id=hat-n_octhrsupport2024pinkcap&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات دائرية 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'hair_front-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي مجعد خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون أنمي جذابة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب حادة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_01', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_01&type=clothing' }
  ]
};

export const GOLDEN_ROYAL_OUTFIT: OutfitPreset = {
  id: 'golden_royal_set',
  name: 'طقم الملك الذهبي الفاخر 👑⚜️',
  description: 'طقم ملكي فاخر يتضمن جاكيت البدلة الأنيق، قفازات الكازينو الذهبية، ونظارات الإطار الأبيض مع عيون الأنمي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت البدلة الفاخر 🧥', category: 'قميص / جاكيت', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'bag-n_junepicnicskypassudc2023cozypicnicshirt', nameAr: 'معطف قميص النزهة الصيفية 🧥👔', category: 'معطف', url: 'https://high.rs/item?id=bag-n_junepicnicskypassudc2023cozypicnicshirt&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود عصري 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_2016snowboardbootsblack', nameAr: 'حذاء أسود فاخر 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing' },
    { id: 'gloves-n_casinobothands', nameAr: 'قفازات الكازينو الذهبية 🧤', category: 'قفازات', url: 'https://high.rs/item?id=gloves-n_casinobothands&type=clothing' },
    { id: 'glasses-n_room12019halfrimwhite', nameAr: 'نظارات إطار نصف أبيض 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_room12019halfrimwhite&type=clothing' },
    { id: 'hair_front-n_malenew16', nameAr: 'شعر رجالي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_malenew16&type=clothing' },
    { id: 'hair_back-n_malenew16', nameAr: 'شعر رجالي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_malenew16&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون أنمي جذابة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب حادة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_01', nameAr: 'أنف كلاسيكي 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_01&type=clothing' }
  ]
};

export const ANIME_SCHOOL_OUTFIT: OutfitPreset = {
  id: 'anime_school_set',
  name: 'طقم المدرسة الأنمي الياباني 🎒🌸',
  description: 'طقم مدرسة أنمي لطيف بالقميص والتنورة مع حقيبة القطة وحذاء البكسل الوردي وشعر الأمواج المميز.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت (فتح الأساس)', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_octhrsupport2024pinkshirtnskirt', nameAr: 'قميص وتنورة أنمي وردية 👚', category: 'قميص وتنورة', url: 'https://high.rs/item?id=shirt-n_octhrsupport2024pinkshirtnskirt&type=clothing' },
    { id: 'bag-n_emeralddaily2020thekitty', nameAr: 'حقيبة القطة الكيوت 🎒🐱', category: 'حقيبة', url: 'https://high.rs/item?id=bag-n_emeralddaily2020thekitty&type=clothing' },
    { id: 'shoes-n_octhrsupport2024pinkplatformwhitepantys', nameAr: 'حذاء كعب وردي مع كولون 👠', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_octhrsupport2024pinkplatformwhitepantys&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر أمامي مميز 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر خلفي أمواج مميز 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'eye-n_octhrsupport2024almond', nameAr: 'عيون اللوزية المميزة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_octhrsupport2024almond&type=clothing' },
    { id: 'eyebrow-n_basic2018newbrows07', nameAr: 'حواجب ناعمة 🤨', category: 'حواجب', url: 'https://high.rs/item?id=eyebrow-n_basic2018newbrows07&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه حلوة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' },
    { id: 'nose-n_octhrsupport2024blushednose', nameAr: 'أنف محمر كيوت 👃', category: 'أنف', url: 'https://high.rs/item?id=nose-n_octhrsupport2024blushednose&type=clothing' },
    { id: 'freckle-n_registrationavatars2023contour', nameAr: 'تحديد الكنتور والوجه ✨', category: 'فركل', url: 'https://high.rs/item?id=freckle-n_registrationavatars2023contour&type=clothing' }
  ]
};

export const CYBERPUNK_NEON_OUTFIT: OutfitPreset = {
  id: 'cyberpunk_neon_set',
  name: 'طقم السايبر بنك النيون 🤖⚡',
  description: 'طقم تقني مستقبل نيوني بلمسات فضية وقفازات وسروال كارجو مع نظارات حادة وشعر النيون.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_fastfoodskypass2023burgersweater', nameAr: 'جاكيت نيون عصري 🧥', category: 'قميص', url: 'https://high.rs/item?id=shirt-n_fastfoodskypass2023burgersweater&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال كارجو أسود 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_2016snowboardbootsblack', nameAr: 'حذاء سايبر أسود 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing' },
    { id: 'glasses-n_room12019halfrimwhite', nameAr: 'نظارات نيون بيضاء 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_room12019halfrimwhite&type=clothing' },
    { id: 'gloves-n_casinobothands', nameAr: 'قفازات السايبر 🧤', category: 'قفازات', url: 'https://high.rs/item?id=gloves-n_casinobothands&type=clothing' },
    { id: 'hair_front-n_gothatlantis2021malehair', nameAr: 'شعر سايبر أسود أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_gothatlantis2021malehair&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر سايبر خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'eye-n_animecollection2018bishoneneyes', nameAr: 'عيون حادة 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_animecollection2018bishoneneyes&type=clothing' }
  ]
};

export const PASTEL_FAIRY_OUTFIT: OutfitPreset = {
  id: 'pastel_fairy_set',
  name: 'طقم الجنية الوردي 🧚‍♀️✨',
  description: 'طقم خيالي ناعم بفستان وردي وهالة الأورا الساطعة مع الشعر المموج والعيون التركوازية.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_weddingbubblegrab2022shortpinkdresscurvy', nameAr: 'فستان ناعم 👗', category: 'فستان', url: 'https://high.rs/item?id=shirt-n_weddingbubblegrab2022shortpinkdresscurvy&type=clothing' },
    { id: 'bag-n_opaldailies2020blackopalstaraura', nameAr: 'هالة أورا ناعمة 💫', category: 'أورا', url: 'https://high.rs/item?id=bag-n_opaldailies2020blackopalstaraura&type=clothing' },
    { id: 'shoes-n_pixelshoespink', nameAr: 'حذاء وردي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_pixelshoespink&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر مموج أمامي 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر مموج خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'eye-n_decturquoise2020turquoiseeyes', nameAr: 'عيون تركوازية 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_decturquoise2020turquoiseeyes&type=clothing' }
  ]
};

export const RED_VELVET_TUXEDO_OUTFIT: OutfitPreset = {
  id: 'red_velvet_tuxedo_set',
  name: 'طقم البدلة المخملية 🍷🤵',
  description: 'بدلة رسمية فاخرة باللون المخملي الأنيق مع إكسسوارات ذهبية ووردة اليد الراقية.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت مخملي فاخر 🧥', category: 'جاكيت', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال رسمي أسود 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'handbag-n_room22019rose', nameAr: 'وردة حمراء أنيقة 🌹', category: 'إكسسوار', url: 'https://high.rs/item?id=handbag-n_room22019rose&type=clothing' },
    { id: 'shoes-n_2016snowboardbootsblack', nameAr: 'حذاء كلاسيك أسود 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing' },
    { id: 'hair_front-n_malenew16', nameAr: 'شعر رسمي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_malenew16&type=clothing' },
    { id: 'hair_back-n_malenew16', nameAr: 'شعر رسمي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_malenew16&type=clothing' }
  ]
};

export const SUMMER_BEACH_BOY_OUTFIT: OutfitPreset = {
  id: 'summer_beach_boy_set',
  name: 'طقم الشاطئ الصيفي 🏖️☀️',
  description: 'طقم صيفي كاجوال خفيف للشاطئ مع توب أسود ونظارات دائرية وشعر الكيرلي الشبابي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_swimwear2018blackhaltertop', nameAr: 'توب صيفي خفيف 🎽', category: 'توب', url: 'https://high.rs/item?id=shirt-n_swimwear2018blackhaltertop&type=clothing' },
    { id: 'pants-n_friendlymonstersmarchskypass2022patchedpants', nameAr: 'شورت صيفي عصري 🩳', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_friendlymonstersmarchskypass2022patchedpants&type=clothing' },
    { id: 'shoes-n_videorewards2021blacksandals', nameAr: 'صندل أسود شاطئي 🩴', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_videorewards2021blacksandals&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات شمسية دائرية 🕶️', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'hair_front-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي صيفي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي صيفي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' }
  ]
};

export const DARK_ACADEMIA_OUTFIT: OutfitPreset = {
  id: 'dark_academia_set',
  name: 'طقم الأكاديمية المظلمة 📜🖤',
  description: 'ستايل كلاسيكي راقي بطابع الكتب والأبحاث مع سويتر أنيق ونظارات طبية وبنطال جينز دافئ.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_fastfoodskypass2023burgersweater', nameAr: 'سويتر صوف دافئ 🧥', category: 'سويتر', url: 'https://high.rs/item?id=shirt-n_fastfoodskypass2023burgersweater&type=clothing' },
    { id: 'pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever', nameAr: 'بنطال أبيض كلاسيكي 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات أكاديمية 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'shoes-n_converse', nameAr: 'حذاء قماش كلاسيكي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_converse&type=clothing' },
    { id: 'hair_front-n_gothatlantis2021malehair', nameAr: 'شعر أكاديمي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_gothatlantis2021malehair&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر أكاديمي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' }
  ]
};

export const Y2K_POP_STAR_OUTFIT: OutfitPreset = {
  id: 'y2k_pop_star_set',
  name: 'طقم نجم البوب Y2K 🎤💫',
  description: 'طقم مميز بروح التسعينات مع قبعة الكاب والتنورة وحقيبة القطة المضيئة مع حذاء البكسل.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'hat-n_octhrsupport2024pinkcap', nameAr: 'كاب Y2K وردي 🧢', category: 'قبعة', url: 'https://high.rs/item?id=hat-n_octhrsupport2024pinkcap&type=clothing' },
    { id: 'shirt-n_octhrsupport2024pinkshirtnskirt', nameAr: 'توب وتنورة بوب 👚', category: 'قميص', url: 'https://high.rs/item?id=shirt-n_octhrsupport2024pinkshirtnskirt&type=clothing' },
    { id: 'bag-n_emeralddaily2020thekitty', nameAr: 'حقيبة قطة زهرية 🎒', category: 'حقيبة', url: 'https://high.rs/item?id=bag-n_emeralddaily2020thekitty&type=clothing' },
    { id: 'shoes-n_pixelshoespink', nameAr: 'حذاء منصة وردي 👠', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_pixelshoespink&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر بوب أمامي 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر بوب خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' }
  ]
};

export const KAWAII_BUNNY_OUTFIT: OutfitPreset = {
  id: 'kawaii_bunny_set',
  name: 'طقم الأرنب الكيوت 🐰💖',
  description: 'طقم لطيف جداً بالألوان الباستيل الناعمة مع تنورة قصيرة وحقيبة كيوت ومظهر ناعم جداً.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_octhrsupport2024pinkshirtnskirt', nameAr: 'قميص باستيل كيوت 👚', category: 'قميص', url: 'https://high.rs/item?id=shirt-n_octhrsupport2024pinkshirtnskirt&type=clothing' },
    { id: 'bag-n_emeralddaily2020thekitty', nameAr: 'حقيبة القطة الكيوت 🐱', category: 'حقيبة', url: 'https://high.rs/item?id=bag-n_emeralddaily2020thekitty&type=clothing' },
    { id: 'shoes-n_pixelshoespink', nameAr: 'حذاء وردي لطيف 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_pixelshoespink&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر لطيف أمامي 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر لطيف خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' },
    { id: 'mouth-n_octhrsupport2024sweetlips', nameAr: 'شفاه لطيفة 👄', category: 'فم', url: 'https://high.rs/item?id=mouth-n_octhrsupport2024sweetlips&type=clothing' }
  ]
};

export const ROCKSTAR_LEATHER_OUTFIT: OutfitPreset = {
  id: 'rockstar_leather_set',
  name: 'طقم روك ستار الجلد 🎸🔥',
  description: 'طقم روك جريء بملابس جلدية سوداء وقبعات ونظارات جريئة مع حذاء التزلج الأسود.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_hmjacketred', nameAr: 'جاكيت روك أسود 🧥', category: 'جاكيت', url: 'https://high.rs/item?id=shirt-n_hmjacketred&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال روك أسود 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'shoes-n_2016snowboardbootsblack', nameAr: 'حذاء جلد أسود 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارات روك دائرية 🕶️', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'hair_front-n_gothatlantis2021malehair', nameAr: 'شعر روك أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_gothatlantis2021malehair&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر روك خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' }
  ]
};

export const VIKING_WARRIOR_OUTFIT: OutfitPreset = {
  id: 'viking_warrior_set',
  name: 'طقم الفايكنج المحارب ⚔️🛡️',
  description: 'طقم محارب أسطوري بلمسات جاكيت التزلج الشتوي، القفازات الجلدية، وشعر التزلج الثلجي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_dailyfallscarfjacket', nameAr: 'جاكيت المحارب الشتوي 🧥', category: 'جاكيت', url: 'https://high.rs/item?id=shirt-n_dailyfallscarfjacket&type=clothing' },
    { id: 'pants-n_2016snowboardpants', nameAr: 'بنطال التزلج القوي 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_2016snowboardpants&type=clothing' },
    { id: 'gloves-n_casinobothands', nameAr: 'قفازات المحارب 🧤', category: 'قفازات', url: 'https://high.rs/item?id=gloves-n_casinobothands&type=clothing' },
    { id: 'shoes-n_2016snowboardbootsblack', nameAr: 'حذاء محارب أسود 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_2016snowboardbootsblack&type=clothing' },
    { id: 'hair_front-n_arcticfriendsskypass2022frozentipsmale', nameAr: 'شعر ثلجي حاد 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_arcticfriendsskypass2022frozentipsmale&type=clothing' },
    { id: 'hair_back-n_arcticfriendsskypass2022frozentipsmale', nameAr: 'شعر ثلجي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_arcticfriendsskypass2022frozentipsmale&type=clothing' }
  ]
};

export const GALAXY_ASTRONAUT_OUTFIT: OutfitPreset = {
  id: 'galaxy_astronaut_set',
  name: 'طقم الفضاء والمجرة 🌌👨‍🚀',
  description: 'طقم استكشاف الفضاء مع هالة أوبال النجمية والمظهر النيوني المتلألئ.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'bag-n_opaldailies2020blackopalstaraura', nameAr: 'هالة مجرة الأوبال 💫', category: 'أورا', url: 'https://high.rs/item?id=bag-n_opaldailies2020blackopalstaraura&type=clothing' },
    { id: 'pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever', nameAr: 'بنطال فضائي أبيض 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_subscribercontentrecolors2024pinstripeschainpantswhitever&type=clothing' },
    { id: 'shoes-n_room32019socksneakersgrey', nameAr: 'حذاء فضائي رمادي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_room32019socksneakersgrey&type=clothing' },
    { id: 'hair_front-n_gothatlantis2021malehair', nameAr: 'شعر فضائي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_gothatlantis2021malehair&type=clothing' },
    { id: 'eye-n_decturquoise2020turquoiseeyes', nameAr: 'عيون فضائية تركواز 👁️', category: 'عيون', url: 'https://high.rs/item?id=eye-n_decturquoise2020turquoiseeyes&type=clothing' }
  ]
};

export const VINTAGE_DETECTIVE_OUTFIT: OutfitPreset = {
  id: 'vintage_detective_set',
  name: 'طقم المحقق الكلاسيكي 🕵️‍♂️📜',
  description: 'طقم المحقق الجنائي مع معطف قميص النزهة الصوفية والنظارات الدائرية مع تفاصيل الغموض.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'bag-n_junepicnicskypassudc2023cozypicnicshirt', nameAr: 'معطف ترنش دافئ 🧥', category: 'معطف', url: 'https://high.rs/item?id=bag-n_junepicnicskypassudc2023cozypicnicshirt&type=clothing' },
    { id: 'pants-n_gothanchorstore2022cargopants', nameAr: 'بنطال رسمي أسود 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_gothanchorstore2022cargopants&type=clothing' },
    { id: 'glasses-n_starteritems201roundframesbrown', nameAr: 'نظارة المحقق 👓', category: 'نظارات', url: 'https://high.rs/item?id=glasses-n_starteritems201roundframesbrown&type=clothing' },
    { id: 'shoes-n_converse', nameAr: 'حذاء جلد كلاسيكي 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_converse&type=clothing' },
    { id: 'hair_front-n_malenew16', nameAr: 'شعر محقق كلاسيكي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_malenew16&type=clothing' }
  ]
};

export const ROYAL_EMPRESS_OUTFIT: OutfitPreset = {
  id: 'royal_empress_set',
  name: 'طقم الإمبراطورة الملكية 👑✨',
  description: 'طقم ملكي فاخر بالأزياء المذهبة وباقة الورد وهالة الأورا الملكية مع الشعر المموج.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_weddingbubblegrab2022shortpinkdresscurvy', nameAr: 'فستان مذهب فاخر 👗', category: 'فستان', url: 'https://high.rs/item?id=shirt-n_weddingbubblegrab2022shortpinkdresscurvy&type=clothing' },
    { id: 'handbag-n_MothersDay2018bouquet', nameAr: 'باقة ورد ملكية 💐', category: 'إكسسوار', url: 'https://high.rs/item?id=handbag-n_MothersDay2018bouquet&type=clothing' },
    { id: 'bag-n_opaldailies2020blackopalstaraura', nameAr: 'هالة التاج المضيئة 💫', category: 'أورا', url: 'https://high.rs/item?id=bag-n_opaldailies2020blackopalstaraura&type=clothing' },
    { id: 'hair_front-n_octhrsupport2024halfgrabshort', nameAr: 'شعر ملكي أمامي 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_octhrsupport2024halfgrabshort&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر ملكي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' }
  ]
};

export const WINTER_SNOW_PRINCESS_OUTFIT: OutfitPreset = {
  id: 'winter_snow_princess_set',
  name: 'طقم أميرة الثلج ❄️👸',
  description: 'طقم شتوي ملكي متكامل بالألوان البيضاء والثلجية الساحرة مع حذاء الكعب والوشاح الجليدي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_dailyfallscarfjacket', nameAr: 'جاكيت وشاح ثلجي 🧥', category: 'جاكيت', url: 'https://high.rs/item?id=shirt-n_dailyfallscarfjacket&type=clothing' },
    { id: 'pants-n_2016snowboardpants', nameAr: 'بنطال أبيض ثلجي 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_2016snowboardpants&type=clothing' },
    { id: 'shoes-n_octhrsupport2024pinkplatformwhitepantys', nameAr: 'حذاء كعب أبيض ثلجي 👠', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_octhrsupport2024pinkplatformwhitepantys&type=clothing' },
    { id: 'hair_front-n_arcticfriendsskypass2022frozentipsmale', nameAr: 'شعر ثلجي أمامي 💇‍♀️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_arcticfriendsskypass2022frozentipsmale&type=clothing' },
    { id: 'hair_back-n_hrideas2026prestigemusewaves', nameAr: 'شعر أمواج ثلجي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_hrideas2026prestigemusewaves&type=clothing' }
  ]
};

export const URBAN_SKATER_OUTFIT: OutfitPreset = {
  id: 'urban_skater_set',
  name: 'طقم المتزلج الجريء 🛹⚡',
  description: 'طقم الشباب الهيب هوب المتزلج مع بنطال مزخرف، حذاء أبيض برباط وشعر الكيرلي.',
  items: [
    { id: 'body-flesh', nameAr: 'بشرة البوت', category: 'بشرة', url: 'https://high.rs/item?id=body-flesh&type=clothing' },
    { id: 'shirt-n_swimwear2018blackhaltertop', nameAr: 'توب رياضي أسود 🎽', category: 'توب', url: 'https://high.rs/item?id=shirt-n_swimwear2018blackhaltertop&type=clothing' },
    { id: 'pants-n_friendlymonstersmarchskypass2022patchedpants', nameAr: 'بنطال السكيت الممزق 👖', category: 'بنطال', url: 'https://high.rs/item?id=pants-n_friendlymonstersmarchskypass2022patchedpants&type=clothing' },
    { id: 'shoes-n_whitelaceupdans', nameAr: 'حذاء سكيت برباط 👟', category: 'أحذية', url: 'https://high.rs/item?id=shoes-n_whitelaceupdans&type=clothing' },
    { id: 'hair_front-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي شبابي أمامي 💇‍♂️', category: 'شعر أمامي', url: 'https://high.rs/item?id=hair_front-n_casualteenskypass2021shortcurls&type=clothing' },
    { id: 'hair_back-n_casualteenskypass2021shortcurls', nameAr: 'شعر كيرلي شبابي خلفي 💇', category: 'شعر خلفي', url: 'https://high.rs/item?id=hair_back-n_casualteenskypass2021shortcurls&type=clothing' }
  ]
};

export const ALL_OUTFIT_PRESETS: OutfitPreset[] = [
  { ...HOTEL_MAN_OUTFIT, num: 1, category: 'men' },
  { ...NAVY_SWIMWEAR_OUTFIT, num: 2, category: 'women' },
  { ...BLACK_SUIT_MAN_OUTFIT, num: 3, category: 'formal' },
  { ...BOY_BLACK_JACKET_OUTFIT, num: 4, category: 'men' },
  { ...NEW_PINK_SKIRT_OUTFIT, num: 5, category: 'women' },
  { ...GOTHIC_BLACK_OUTFIT, num: 6, category: 'men' },
  { ...PURPLE_BUTTERFLY_OUTFIT, num: 7, category: 'fantasy' },
  { ...ANGEL_WHITE_DRESS_OUTFIT, num: 8, category: 'fantasy' },
  { ...CASUAL_STREETWEAR_OUTFIT, num: 9, category: 'casual' },
  { ...GOLDEN_ROYAL_OUTFIT, num: 10, category: 'formal' },
  { ...ANIME_SCHOOL_OUTFIT, num: 11, category: 'women' },
  { ...CYBERPUNK_NEON_OUTFIT, num: 12, category: 'fantasy' },
  { ...PASTEL_FAIRY_OUTFIT, num: 13, category: 'fantasy' },
  { ...RED_VELVET_TUXEDO_OUTFIT, num: 14, category: 'formal' },
  { ...SUMMER_BEACH_BOY_OUTFIT, num: 15, category: 'casual' },
  { ...DARK_ACADEMIA_OUTFIT, num: 16, category: 'formal' },
  { ...Y2K_POP_STAR_OUTFIT, num: 17, category: 'women' },
  { ...KAWAII_BUNNY_OUTFIT, num: 18, category: 'women' },
  { ...ROCKSTAR_LEATHER_OUTFIT, num: 19, category: 'men' },
  { ...VIKING_WARRIOR_OUTFIT, num: 20, category: 'fantasy' },
  { ...GALAXY_ASTRONAUT_OUTFIT, num: 21, category: 'fantasy' },
  { ...VINTAGE_DETECTIVE_OUTFIT, num: 22, category: 'formal' },
  { ...ROYAL_EMPRESS_OUTFIT, num: 23, category: 'formal' },
  { ...WINTER_SNOW_PRINCESS_OUTFIT, num: 24, category: 'fantasy' },
  { ...URBAN_SKATER_OUTFIT, num: 25, category: 'casual' },
  { ...CODE_SNIPPET_PRESET_OUTFIT, num: 26, category: 'casual' },
  { ...OFFICIAL_PRESET_OUTFIT, num: 27, category: 'formal' },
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
