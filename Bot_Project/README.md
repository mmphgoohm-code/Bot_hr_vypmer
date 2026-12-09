# Highrise Multi-Bot System (Python + Flask + SQLite + PythonAnywhere Ready)

نسخة Python + Flask متكاملة من لوحة تحكم وإدارة بوتات **Highrise Multi-Bot System** مع قاعدة بيانات SQLite وتصميم RTL عربي مطابق تماماً للنظام الأصلي بدون الاعتماد على Node.js أو Express أو Google Cloud Run.

---

## هيكل المشروع

```text
Bot_Project/
├── app.py                   # تطبيق Flask الرئيسي ومسارات SPA
├── wsgi.py                  # نقطة الدخول لاستضافة PythonAnywhere (WSGI)
├── worker_supervisor.py     # مشرف تشغيل البوتات المستمر 24/7 (لـ Always-on Task / VPS)
├── config.py                # تحميل الإعدادات من .env بشكل آمن
├── database.py              # محرك SQLite + الجداول + الترحيلات التلقائية (WAL mode)
├── requirements.txt         # مكتبات بايثون المطلوبة
├── .env.example             # قالب متغيرات البيئة بدون أي أسرار
├── .gitignore
├── templates/
│   ├── index.html           # واجهة لوحة التحكم العربية RTL
│   └── login.html           # صفحة تسجيل الدخول (عند تفعيل REQUIRE_DASHBOARD_AUTH)
├── static/
│   ├── css/                 # ملفات التصميم المبنية
│   ├── js/                  # حزمة الواجهة التفاعلية
│   ├── images/              # الأيقونات والشعار
│   └── assets/              # ملفات الملابس والأطقم الثابتة JSON
├── routes/
│   ├── api.py               # جميع مسارات /api/* (Bots, Emotes, Outfits, DMs, AI, Backup)
│   └── auth.py              # مسارات المصادقة وصلاحيات الأدوار (RBAC)
├── services/
│   ├── auth_service.py      # تشفير كلمات المرور PBKDF2 وفحص الجلسات والصلاحيات
│   ├── highrise_api.py      # فحص التوكن واسم الغرفة واللاعب عبر WebAPI / WebSocket
│   ├── bot_worker.py        # محرك اتصال Highrise WebSocket + التفاعلات الطائرة + مصدر Python Runner
│   ├── bot_manager.py       # إدارة البوتات في وضع threaded أو wsgi
│   ├── ai_service.py        # محرك الذكاء الاصطناعي عبر حزمة google-genai الرسمية
│   ├── migration_service.py # ترحيل ملفات data/*.json القديمة إلى SQLite
│   └── defaults.py          # تحميل القيم والأوامر والرقصات الافتراضية
├── database/
│   └── seed_defaults.json   # بذور الأوامر والرقصات والأطقم الافتراضية (بدون أي توكنات)
└── tests/
    └── test_app.py          # اختبارات شاملة للخادم، القاعدة، المصادقة، والاستمرارية
```

---

## التشغيل المحلي (Local)

```bash
cd Bot_Project
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# عدّل .env وأضف SECRET_KEY و GEMINI_API_KEY إذا أردت ميزة الذكاء الاصطناعي
python3 app.py
```

افتح المتصفح على: `http://127.0.0.1:3000`

---

## النشر على استضافة PythonAnywhere

1. ارفع مجلد `Bot_Project` إلى مسارك مثل: `/home/YOUR_USERNAME/Bot_Project`.
2. أنشئ بيئة افتراضية وثبّت المكتبات:
   ```bash
   mkvirtualenv --python=/usr/bin/python3.11 highrise_env
   cd ~/Bot_Project
   pip install -r requirements.txt
   cp .env.example .env
   ```
3. عدّل ملف `.env`:
   - `SECRET_KEY`: ضع مفتاحاً عشوائياً طويلاً.
   - `BOT_EXECUTION_MODE=wsgi`
   - `GEMINI_API_KEY`: اختياري لميزة الدردشة بالذكاء الاصطناعي.
4. من لوحة **Web** في PythonAnywhere:
   - **Source code**: `/home/YOUR_USERNAME/Bot_Project`
   - **Virtualenv**: `/home/YOUR_USERNAME/.virtualenvs/highrise_env`
   - **WSGI configuration file**: استبدل محتواه بـ:
     ```python
     import sys
     path = '/home/YOUR_USERNAME/Bot_Project'
     if path not in sys.path:
         sys.path.insert(0, path)
     from wsgi import application
     ```
   - **Static files**:
     - URL: `/static/`
     - Directory: `/home/YOUR_USERNAME/Bot_Project/static`
5. اضغط **Reload** وسيعمل الموقع وقاعدة البيانات فوراً.

---

## ملاحظات تقنية صادقة حول قيود PythonAnywhere

- **الاتصال بخوادم Highrise (`webapi.highrise.game` و `wss://highrise.game/web/botapi`)**:
  - في **خطة PythonAnywhere المجانية (Free)** يتم حظر الاتصال الصادر عبر الـ Proxy باستثناء قائمة بيضاء محدودة لا تشمل Highrise، وبالتالي قد تفشل طلبات فحص التوكن أو اتصال WebSocket للبوت من داخل الخطة المجانية.
  - في **الخطط المدفوعة** يفتح الاتصال الخارجي بالكامل.
- **استمرارية البوتات 24/7 داخل WSGI**:
  - خادم الويب في PythonAnywhere (uWSGI) يخدم طلبات HTTP فقط ولا يدعم إبقاء خيوط WebSocket مفتوحة 24/7 داخل عمليات الطلبات؛ لذلك عند تفعيل الوضع `BOT_EXECUTION_MODE=wsgi`، يتم حفظ حالة البوت وأوامر التحكم في SQLite، ويمكن تشغيل:
    ```bash
    python3 /home/YOUR_USERNAME/Bot_Project/worker_supervisor.py
    ```
    كـ **Always-on Task** (في الخطط المدفوعة) أو استخدام زر تصدير السكربت المستقل (`/api/bots/<id>/export-runner`) لتشغيل البوت على أي خادم خارجي.

---

## ترحيل البيانات السابقة (`data/*.json`) إلى SQLite

إذا كانت لديك ملفات `data/` قديمة (مثل `bots.json`, `bot_data_*.json`, `bot_dms_*.json`), يمكنك ترحيلها بأمان دون نسخ التوكنات داخل الحزمة عبر:
- إرسال `POST /api/database/migrate-json` مع `{"dataDir": "/path/to/old/data"}`، أو استيراد ملف النسخة الاحتياطية من واجهة الموقع عبر `/api/backup/import`.
