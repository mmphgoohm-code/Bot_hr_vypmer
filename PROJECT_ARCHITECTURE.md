# خريطة بنية المشروع والأدلة السريعة (Project Architecture & Fast Repair Guide)

هذا المستند منظّم لتمكين الفهم والتشخيص والإصلاح المباشر لأي مشكلة في ثوانٍ، دون الحاجة للتحليل من الصفر.

---

## 1. الهيكل العام للملفات (Project Structure)

```text
/
├── server.ts               # الخادم الخلفي (Express API + WebSocket Bridge + إدارة عمليات البوتات الفرعية + المراقبة الحية)
├── package.json            # إعدادات الحزم وأوامر التشغيل والبناء (npm run dev / build)
├── vite.config.ts          # إعدادات Vite مع Tailwind CSS
├── tsconfig.json           # تكوين مترجم TypeScript
├── metadata.json           # بيانات التطبيق وصلاحيات AI Studio
├── index.html              # المدخل الرئيسي لصفحة الويب
│
├── src/                    # كود الواجهة الأمامية وقالب البوت الأساسي
│   ├── main.tsx            # نقطة البداية لتطبيق React 19
│   ├── App.tsx             # التطبيق الرئيسي، إدارة الحالة والمزامنة مع السيرفر
│   ├── types.ts            # جميع واجهات وأنواع البيانات (Bot, BotConfig, Roles, etc.)
│   ├── index.css           # تنسيقات Tailwind CSS الشاملة
│   ├── bot_template.js     # محرك البوت الكامل (Worker Script) المتصل بـ Highrise عبر WebSocket
│   │
│   ├── components/         # مكونات واجهة المستخدم (UI Components)
│   │   ├── Navbar.tsx              # شريط التنقل العلوي والإحصائيات
│   │   ├── BotsOverview.tsx        # عرض شبكة البوتات، إيقاف/تشغيل، ومراقبة الحالة
│   │   ├── LiveControlPanelTab.tsx # لوحة التحكم اللحظية بالبوت المحدد
│   │   ├── LiveConsoleTab.tsx      # الطرفية وسجلات البوت التفاعلية المباشرة
│   │   ├── CodeEditorTab.tsx       # محرر الأكواد والسكريبتات المخصصة
│   │   ├── CommandsGuideTab.tsx    # دليل الأوامر وتعديلها
│   │   ├── EmotesGuideTab.tsx      # دليل الرقصات والحركات
│   │   ├── OutfitsGuideTab.tsx     # إدارة وتغيير ملابس البوتات
│   │   ├── ColorCustomizerSection.tsx # مخصص ألوان رسائل البوت
│   │   ├── OutfitManagerSection.tsx   # منسق الملابس والإكسسوارات
│   │   ├── PeriodicBroadcastTab.tsx   # الرسائل الدورية التلقائية
│   │   ├── WelcomeGoodbyeTab.tsx      # رسائل الترحيب والمغادرة
│   │   ├── BotDmsGuideTab.tsx         # إدارة الرسائل الخاصة والذكاء الاصطناعي
│   │   ├── AiGuideTab.tsx             # إعدادات المساعد الذكي
│   │   ├── BotManagerModal.tsx        # نافذة إضافة/تعديل البوت
│   │   ├── DeleteBotModal.tsx         # نافذة حذف البوت مع تأكيد الأمان
│   │   └── Hosting247GuideModal.tsx   # دليل الاستضافة الدائمة 24/7
│   │
│   ├── constants/          # الثوابت والإعدادات الافتراضية
│   │   ├── defaultConfig.ts        # الإعدادات الافتراضية لأي بوت جديد
│   │   ├── defaultCommands.ts      # قائمة الأوامر المدمجة مع البوت
│   │   ├── defaultEmotes.ts        # الرقصات الافتراضية وتصنيفاتها
│   │   └── emotes.ts               # حركات إضافية
│   │
│   ├── data/               # كود بيانات الملابس والرقصات الموسعة
│   │   ├── outfits.ts              # كتالوج أطقم الملابس الجاهزة
│   │   ├── newOutfits50.ts         # مجموعات إضافية من الأطقم
│   │   └── emotes.ts               # بيانات الرقصات
│   │
│   └── utils/              # الدوال المساعدة
│       └── localStorageCache.ts    # إدارة التخزين المؤقت وحماية البيانات في المتصفح
│
├── data/                   # مجلد حفظ البيانات المستمرة (Persistent Storage)
│   ├── bots.json           # قائمة البوتات وتوكناتها وحالاتها
│   ├── deleted_bot_ids.json# معرفات البوتات المحذوفة نهائياً لمنع عودتها
│   ├── bot_data_*.json     # إعدادات وأذونات كل بوت فردي (bot_data_{botId}.json)
│   ├── bot_dms_*.json      # سجل المحادثات الخاصة لكل بوت
│   ├── custom_commands.json# الأوامر المخصصة المشتركة
│   ├── custom_emotes.json  # الرقصات المخصصة
│   ├── custom_outfits.json # الملابس المخصصة
│   ├── teleport_points.json# نقاط الانتقال والتنقل المحفوظة
│   ├── user_aliases.json   # أسماء وألقاب المستخدمين
│   └── room_aliases_*.json # ألقاب المستخدمين الخاصة بالغرف
│
├── assets/                 # الملحقات والكتالوجات الاحتياطية
│   └── catalogs/           # كتالوجات عناصر هايرايز الاحتياطية
│
└── python_bot/             # البوت الاختياري بلغة بايثون
    ├── bot.py
    └── runner.py
```

---

## 2. دليل الإصلاح المباشر حسب نوع المشكلة (Quick Triage & Fix Guide)

### أ) مشاكل السجن (Jail) وحصانة الإدارة والمالك الروحي
* **الملف المسؤول**: `src/bot_template.js`
* **المواقع المحددة**:
  - فحص الحصانة في تحميل السجناء: الأسطر `1350-1395` (`loadJailedUsers`)
  - دالة سجن المستخدم ومنع حبس أصحاب الحصانة: الأسطر `1422-1460` (`jailUserInRoom`)
  - دالة التحرير وإنزال السجين إلى الأرض: الأسطر `1491-1550` (`unjailUserInRoom`)
  - حماية عند دخول اللاعب الغرفة: الأسطر `11170-11225`
  - حماية عند تحرك اللاعب داخل الغرفة: الأسطر `11825-11845`
  - أمر الشات في اللعبة `تحرير` / `سجن`: الأسطر `10840-10950`
* **الأشخاص الممنوع سجنهم نهائياً (حصانة مطلقة)**:
  - `XZRZo_oBANX` (وجميع أشكاله: `xzrzo_obanx`, `xzrzoobanx`, `63b7d984f9a6a9504638b59a`)
  - `M.h_a.me.d_O_O` (وجميع أشكاله: `m.h_a.me.d_o_o`, `mhamedoo`, `6a7764a30dd713626b1e02b0`)
  - أي لقب يحتوي على `روحي` أو `ادمن روحي` أو `المالك الروحي`.

---

### ب) مشاكل استجابة البوت للأوامر (Bot Unresponsive / Ignoring Commands)
* **الملف المسؤول**: `src/bot_template.js`
* **المواقع المحددة**:
  - معالجة رسائل الشات الواردة: السطر `8433` (`handleBotIncomingChat`)
  - استقبال رسائل WebSocket: الأسطر `12240-12300`
  - وضع التسكيت `isBotSilenced`: الأسطر `8480-8535`
    - أمر التسكيت: `سكت البوت` (يعطل الأوامر العامة فقط لكن يبقى مستجيباً للمالك الروحي ومالك الغرفة وأوامر التحرير).
    - أمر التشغيل: `خدم البوت` أو `شغل البوت`.
  - التحقق من تكرار الأوامر و Spam: السطر `8547` (`isUserCommandSpamming`)
  - رتب المستخدمين والصلاحيات: الأسطر `3180-3230` (`getPlayerRoleLevel`)

---

### ج) مشاكل تشغيل وإيقاف البوتات من الواجهة (Start / Stop Bots)
* **الملف المسؤول**: `server.ts`
* **المواقع المحددة**:
  - إيقاف البوت وقتل العمليات: الأسطر `1390-1425` (`stopBotProcess`)
  - تشغيل عملية البوت الفرعية: الأسطر `1100-1180` (`startBotProcess`)
  - منع العمليات المعلقة (Orphans): السطر `1050` (`killOrphanProcessForBot`)
  - واجهات API:
    - `/api/bots/:id/start` (السطر `2230`)
    - `/api/bots/:id/stop` (السطر `2250`)
* **الملف المسؤول في واجهة المستخدم**:
  - `src/App.tsx` (الأسطر `295-345` للدوال `handleStartBot` و `handleStopBot`)
  - `src/components/BotsOverview.tsx` (أزرار التشغيل والإيقاف والإيقاف الكلي)

---

### د) مشاكل حفظ البيانات والإعدادات (Persistence)
* **الملف المسؤول**: `server.ts` + `data/`
* **المسارات**:
  - البوتات الرئيسية: `data/bots.json`
  - إعدادات البوت الفردي: `data/bot_data_{botId}.json`
  - الأوامر والرقصات المخصصة: `data/custom_commands.json` و `data/custom_emotes.json`
  - منع عودة البوت المحذوف: `data/deleted_bot_ids.json`
* **قاعدة هامة**: لا تعتمد على الذاكرة المؤقتة فقط؛ كل تغيير يُحفظ فورياً وبشكل تزامني أو عبر fs في `data/`.

---

### هـ) أوامر الأطقم والمظهر وألوان البشرة والشعر والعيون (Outfits & Appearance)
* **الملف المسؤول**: `src/bot_template.js` + `src/constants/defaultCommands.ts` + `data/custom_commands.json`
* **المواقع المحددة**:
  - ارتداء طقم بالرقم أو الاسم: الأسطر `8050-8150` (`equipOutfitByQuery`)
  - أمر شات للأطقم: السطر `10354` (`outfitCmdMatch`) يدعم: `طقم 2`, `طقم 10`, `لبس طقم 4`, `سكن 3`, إلخ.
  - أوامر ألوان المظهر:
    - لون البشرة: السطر `10248` (`skinChangeMatch`) -> `changeBotAppearanceColor('skin', num)`
    - لون الشعر: السطر `10269` (`hairChangeMatch`) -> `changeBotAppearanceColor('hair', num)`
    - لون الحواجب واللحية والشنب: السطر `10289` (`eyebrowChangeMatch`) -> `changeBotAppearanceColor('eyebrow', num)`
    - لون العيون: السطر `10313` (`eyeChangeMatch`) -> `changeBotAppearanceColor('eye', num)`
    - لون الفم والشفاه: السطر `10333` (`mouthChangeMatch`) -> `changeBotAppearanceColor('mouth', num)`
* **قاعدة هامة**: أوامر المظهر والأطقم لها معالجات نظامية متخصصة ومحمية في `bot_template.js` ولا يجب أن تُعامل كأمر طقم افتراضي برقم 1 عند كتابة أسماء أو تصنيفات مجردة.

---

## 3. نظام النسخة 1 الأصلية والاسترجاع الفوري (Version 1 & Instant Rollback System)

تم بناء وتثبيت **نسخة 1 (Version 1 / v1)** أصلية كاملة وموثقة للمشروع بأكمله:
1. **المسار الفعلي للنسخة 1**:
   - `backups/v1/` يحتوي على نسخة مطابقة تماماً لكافة ملفات المشروع (الواجهة الأمامية `src/`، الخادم `server.ts`، الإعدادات، وقواعد البيانات والكتالوجات في `data/` و `assets/`).
2. **وسم Git المقفل (Git Tag v1)**:
   - تم إنشاء وسم `v1` وكوميت `v1_golden_master` لتسجيل الحالة الأصلية برمجياً.
3. **أداة الاسترجاع الفوري (`scripts/restore_v1.js`)**:
   - استرجاع كامل المشروع: `npm run restore:v1 -- --all`
   - استرجاع ملف البوت فقط: `node scripts/restore_v1.js src/bot_template.js`
   - استرجاع الخادم: `node scripts/restore_v1.js server.ts`
   - استرجاع مجلد معين: `node scripts/restore_v1.js src/` أو `node scripts/restore_v1.js data/`
   - فحص الفروقات: `node scripts/restore_v1.js --diff`

إذا طلبت مستقبلاً: **"ارجع إلى نسخة 1 من [اسم الشيء]"**، سيتم تنفيذ الاسترجاع فوراً خلال ثانية واحدة دون أي تأخير أو تغيير غير مرغوب.

---

## 4. إرشادات سريعة للمطور (Standard Operating Procedure)

1. **الوصول المباشر للملف**:
   - لا تبحث عشوائياً؛ راجع الفهرس أعلاه، وافتح السطر المحدد فوراً باستخدام `view_file`.
2. **التعديل الدقيق**:
   - استخدم `replace_file_content` بنطاق محدد لتجنب المساس بالأجزاء المستقرة.
3. **التحقق السريع**:
   - تشغيل `compile_applet` للتأكد من خلو المشروع من أخطاء البناء والترجمة.
