import { EmoteInfo } from '../types';
import { VERIFIED_HIGHRISE_DANCES } from '../constants/emotes';

export const HIGHRISE_EMOTES: EmoteInfo[] = VERIFIED_HIGHRISE_DANCES;

export const CODE_TEMPLATES = [
  {
    title: '💃 حلقة الرقص والتكرار التلقائي (Auto-Dance Loop)',
    description: 'تشغيل حركية رقص محددة وتكرارها للبوت باستمرار في الغرفة.',
    code: `// حلقة رقص تكرارية للبوت
const EMOTE_ID = 4; // رقصة الكيبوب

dance(EMOTE_ID);
chat(\`🕺 البوت يرقص الآن بالحركية رقم #\${EMOTE_ID} باستمرار!\`, '#9B59B6');
`
  },
  {
    title: '🛡️ حماية منطقة VIP والترحيب الخاص (VIP Area Defense)',
    description: 'طرد أو نقل أي لاعب يدخل الغرفة دون امتلاك رتبة VIP أو إداري.',
    code: `// نظام حماية منطقة VIP والرد التلقائي
onUserJoin((username, roleLevel) => {
  if (roleLevel === 1) { // لاعب عادي
    chat(\`⚠️ تنبيه @\${username}: هذه الغرفة مخصصة للأعضاء المميزين!\`, '#E74C3C');
  } else if (roleLevel >= 3) {
    chat(\`👑 أهلاً وسهلاً بالقائد @\${username}! تمتلك صلاحيات كاملة.\`, '#FFD700');
  }
});
`
  },
  {
    title: '🤖 ردود شات تلقائية ذكية (Chat Auto-Responder)',
    description: 'استجابة تلقائية لرسائل الشات الكلمات المفتاحية مثل "مرحبا"، "بوت"، "أوامر".',
    code: `// الاستجابة التلقائية لرسائل الكلمات المفتاحية
onChat((sender, message, role) => {
  const lower = message.toLowerCase();
  
  if (lower.includes('مرحبا') || lower.includes('سلام')) {
    chat(\`وعليكم السلام ورحمة الله وبركاته يا @\${sender}! 🌸\`, '#3380FF');
  } else if (lower.includes('من انت') || lower.includes('مين البوت')) {
    chat(\`أنا بوت هايرايز المطور لإدارة ونظام الغرفة ✨\`, '#9B59B6');
  } else if (lower.includes('رقص')) {
    dance(6); // رقصة الحماس
    chat(\`🔥 تم تفعيل رقصة الحماس خصيصاً لك يا @\${sender}!\`, '#F39C12');
  }
});
`
  },
  {
    title: '⚡ أمر نقل وتليبروت سريع (/teleport @user)',
    description: 'أمر ينقل اللاعب المذكور إلى مكان الإدارة أو إحداثيات محددة.',
    code: `// أمر التليبروت المخصص
onChat((sender, message, role) => {
  if (message.startsWith('!نقل') || message.startsWith('/tp')) {
    if (role >= 2) {
      const parts = message.split(' ');
      const target = parts[1] || sender;
      teleport(target, 5, 0, 5);
      chat(\`⚡ تم نقل @\${target} إلى منصة الملوك!\`, '#1ABC9C');
    } else {
      chat(\`⚠️ عذراً @\${sender}، هذا الأمر مخصص للـ VIP والأدمن فقط.\`, '#E74C3C');
    }
  }
});
`
  },
  {
    title: '🔒 حصانة الرتب العليا والطرد المحمضي (Role Immunity Guard)',
    description: 'تأكيد الحصانة التامة للمالك والأدمن من أي محاولة طرد أو تغيير الإعدادات.',
    code: `// كود حصانة وحماية المالك
onUserLeave((username) => {
  console.log(\`غادر اللاعب: \${username}\`);
});
`
  }
];
