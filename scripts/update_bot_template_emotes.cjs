const fs = require('fs');
const path = require('path');

const customEmotes = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'custom_emotes.json'), 'utf-8'));

let mapCode = 'const HIGHRISE_EMOTES_MAP = {\n';
for (const item of customEmotes) {
  const triggerPart = item.triggerWord ? `, triggerWord: ${JSON.stringify(item.triggerWord)}` : '';
  mapCode += `  ${item.id}: { id: ${JSON.stringify(item.emoteStringId)}, nameAr: ${JSON.stringify(item.nameAr)}, nameEn: ${JSON.stringify(item.nameEn)}${triggerPart} },\n`;
}
mapCode += '};\n\n';

mapCode += `// Named Dance Shortcuts requested directly by user
const BUILTIN_DANCE_SHORTCUTS = {
  'جلسة شاي': { id: 'sit-idle-laidBack', nameAr: 'رقصة جلسة شاي ☕', num: 189 },
  'جلسه شاي': { id: 'sit-idle-laidBack', nameAr: 'رقصة جلسة شاي ☕', num: 189 },
  'عنكبوت': { id: 'emote-spiderman', nameAr: 'رقصة عنكبوت 🕷️', num: 141 },
  'نجم': { id: 'emote-wink-star', nameAr: 'غمزة نجمية متألقة ✨', num: 275 },
  'كيتار': { id: 'emote-punkguitar', nameAr: 'رقصة كيتار 🎸', num: 170 },
  'جيتار': { id: 'emote-punkguitar', nameAr: 'رقصة كيتار 🎸', num: 170 },
  'ارنب': { id: 'emote-bunnyhop', nameAr: 'رقصة ارنب 🐰', num: 88 },
  'أرنب': { id: 'emote-bunnyhop', nameAr: 'رقصة ارنب 🐰', num: 88 },
  'موديل': { id: 'emote-model', nameAr: 'استعراض الموديل والأزياء 📸', num: 52 },
  'سكوبا': { id: 'emote-scuba-dance', nameAr: 'رقصة سكوبا 🤿', num: 272 },
  'جلسة': { id: 'idle-loop-sitfloor', nameAr: 'جلوس على الأرض 🧘', num: 9 },
  'جلسه': { id: 'idle-loop-sitfloor', nameAr: 'جلوس على الأرض 🧘', num: 9 },
  'ريست': { id: 'sit-open', nameAr: 'رقصة ريست 🧘', num: 188 },
  'ريلاكس': { id: 'idle-floorsleeping2', nameAr: 'ريلاكس واسترخاء 🛏️', num: 17 },
  'rest': { id: 'sit-idle-laidBack', nameAr: 'جلسة شاي واسترخاء ☕', num: 189 },
  'زومبي': { id: 'dance-zombie', nameAr: 'رقصة الزومبي 🧟', num: 1 },
  'شبح': { id: 'emote-ghostfloat', nameAr: 'طيران الشبح الشفاف 👻', num: 70 }
};`;

const templatePath = path.join(process.cwd(), 'src', 'bot_template.js');
let templateContent = fs.readFileSync(templatePath, 'utf-8');

const startMarker = 'const HIGHRISE_EMOTES_MAP = {';
const endMarker = 'const BUILTIN_DANCE_SHORTCUTS = {';
const afterEndMarker = '// Arabic text & emoji normalization helpers for clean outfit and chat matching';

const startIndex = templateContent.indexOf(startMarker);
const afterEndIndex = templateContent.indexOf(afterEndMarker);

if (startIndex === -1 || afterEndIndex === -1) {
  console.error("Markers not found! startIndex:", startIndex, "afterEndIndex:", afterEndIndex);
  process.exit(1);
}

const newTemplateContent = templateContent.substring(0, startIndex) + mapCode + '\n\n' + templateContent.substring(afterEndIndex);
fs.writeFileSync(templatePath, newTemplateContent, 'utf-8');
console.log('✅ Successfully updated HIGHRISE_EMOTES_MAP and BUILTIN_DANCE_SHORTCUTS in src/bot_template.js');
