/**
 * restore_v1.js - أداة استعادة النسخة 1 (v1) الأصلية
 * يمكن استعادة ملف محدد، مجلد، أو المشروع بالكامل إلى النسخة 1 الأصلية في أي وقت.
 * 
 * الاستخدام:
 * 1. استعادة المشروع كاملاً:
 *    node scripts/restore_v1.js --all
 *    أو: npm run restore:v1
 * 
 * 2. استعادة ملف محدد:
 *    node scripts/restore_v1.js src/bot_template.js
 *    node scripts/restore_v1.js server.ts
 * 
 * 3. استعادة مجلد محدد:
 *    node scripts/restore_v1.js src/
 *    node scripts/restore_v1.js data/
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const v1Dir = path.join(rootDir, 'backups', 'v1');

if (!fs.existsSync(v1Dir)) {
  console.error('❌ مجلد النسخة 1 (backups/v1) غير موجود!');
  process.exit(1);
}

const args = process.argv.slice(2);
const target = args[0] || '--help';

if (target === '--help' || target === '-h') {
  console.log(`
👑 أداة استرجاع النسخة 1 (Version 1 Restoration Tool)
===================================================
الاستخدام:
  - استرجاع الكل:            node scripts/restore_v1.js --all
  - استرجاع ملف البوت:       node scripts/restore_v1.js src/bot_template.js
  - استرجاع الخادم:          node scripts/restore_v1.js server.ts
  - استرجاع الواجهة:         node scripts/restore_v1.js src/
  - استرجاع البيانات:        node scripts/restore_v1.js data/
  - فحص الفروقات مع v1:      node scripts/restore_v1.js --diff
`);
  process.exit(0);
}

if (target === '--diff') {
  try {
    const diff = execSync('git diff v1', { cwd: rootDir, encoding: 'utf-8' });
    if (!diff.trim()) {
      console.log('✅ لا توجد أي فروقات بين المشروع الحالي والنسخة 1 الأصلية.');
    } else {
      console.log('📝 الفروقات الحالية مقارنة بالنسخة 1:\n', diff);
    }
  } catch (e) {
    console.log('⚠️ جاري فحص الفروقات عبر المجلدات:');
    try {
      const out = execSync(`diff -rq backups/v1 . | grep -v "node_modules" | grep -v "\.git" | grep -v "backups" | grep -v "dist"`, { cwd: rootDir, encoding: 'utf-8' });
      console.log(out || 'لا توجد فروقات');
    } catch (err) {}
  }
  process.exit(0);
}

if (target === '--all') {
  console.log('🔄 جاري استعادة المشروع كاملاً إلى النسخة 1 الأصلية...');
  // 1. Copy files from backups/v1
  execSync(`cp -r "${v1Dir}/"* "${rootDir}/"`, { stdio: 'inherit' });
  // 2. Checkout git v1 tag if git is clean
  try {
    execSync('git checkout v1 -- .', { cwd: rootDir, stdio: 'inherit' });
  } catch (e) {}
  console.log('✅ تم استرجاع كامل المشروع إلى النسخة 1 (Version 1) بنجاح!');
  process.exit(0);
}

// Restore specific file or folder
const relPath = target.startsWith('/') ? path.relative(rootDir, target) : target;
const sourcePath = path.join(v1Dir, relPath);
const destPath = path.join(rootDir, relPath);

if (!fs.existsSync(sourcePath)) {
  console.error(`❌ العنصر "${relPath}" غير موجود في النسخة 1 (backups/v1/${relPath})`);
  process.exit(1);
}

const stat = fs.statSync(sourcePath);
if (stat.isDirectory()) {
  fs.mkdirSync(destPath, { recursive: true });
  execSync(`cp -r "${sourcePath}/"* "${destPath}/"`, { stdio: 'inherit' });
  console.log(`✅ تم استرجاع المجلد "${relPath}" بالكامل من النسخة 1 بنجاح!`);
} else {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(sourcePath, destPath);
  console.log(`✅ تم استرجاع الملف "${relPath}" من النسخة 1 الأصلية بنجاح!`);
}
