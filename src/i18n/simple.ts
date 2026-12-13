export type SimpleLang = 'en' | 'hi' | 'gu';

const SIMPLE_LANG_KEY = 'growledger_simple_lang';

const SIMPLE_DICT: Record<SimpleLang, Record<string, string>> = {
  en: {
    gharKaCash: 'Household Cash',
    setupButton: 'Set up Household Cash',
    setupSubtitle: 'Start one simple cash box for daily household expenses.',
    expenseBtn: 'Expense',
    incomeBtn: 'Received',
    countBtn: 'Count Cash',
    fullAppLink: 'Open Full App',
    weeklyLeft: '{left} left this week · {days} days left',
    weeklyOver: '{over} over weekly budget · {days} days left',
    weeklyLeftLastDay: '{left} left · last day of the week',
    weeklyOverLastDay: '{over} over budget · last day of the week',
    setWeeklyBudget: 'Set weekly budget',
    editWeeklyBudget: 'Edit weekly budget',
    budgetPrompt: 'Weekly household cash budget (0 = hide)',
    shareSummary: 'Share',
    sharedToast: 'Weekly summary ready',
    countTitle: 'Count Cash',
    expectedLabel: 'Expected balance:',
    countedLabel: 'How much cash is in hand right now?',
    spentPrefix: 'Spent:',
    correctionPrefix: 'Cash added:',
    equalHint: 'Balance matches exactly',
    negativeError: 'Please enter a valid cash amount (0 or higher).',
    save: 'Save',
    cancel: 'Cancel',
    presetsTitle: 'Quick Expenses',
    editPresets: 'Edit',
    addPreset: 'Add button',
    presetName: 'Item name',
    presetAmount: 'Amount',
    done: 'Done',
    backupNow: 'Backup now',
    backupReady: 'Backup ready',
    lastBackupNever: 'Last backup: Not yet',
    lastBackupToday: 'Last backup: Today',
    lastBackupDays: 'Last backup: {days} days ago',
    backupReminderOld: 'Please take a backup soon (over 14 days)',
    nudgeDaysTitle: '{days} days since cash was counted. Count now?',
    nudgeNeverTitle: 'Count your household cash once to match your balance.',
    nudgeCountNow: 'Count now',
    nudgeDismissToday: 'Not today',
    todayEntriesTitle: "Today's entries",
    todayEntriesEmpty: 'No entries today yet.',
    viewAllEntries: 'See all',
    entryDeletedToast: 'Deleted "{label}"',
    undo: 'Undo',
  },
  hi: {
    gharKaCash: 'घर का कैश',
    setupButton: 'घर का कैश शुरू करें',
    setupSubtitle: 'रोज़ के घर खर्च के लिए एक आसान कैश बॉक्स।',
    expenseBtn: 'खर्च',
    incomeBtn: 'पैसे मिले',
    countBtn: 'कैश गिनें',
    fullAppLink: 'पूरा ऐप खोलें',
    weeklyLeft: 'इस हफ्ते {left} बचा · {days} दिन बाकी',
    weeklyOver: 'इस हफ्ते {over} ज़्यादा खर्च · {days} दिन बाकी',
    weeklyLeftLastDay: '{left} बचे · आज सप्ताह का आखिरी दिन',
    weeklyOverLastDay: '{over} ज़्यादा खर्च · आज सप्ताह का आखिरी दिन',
    setWeeklyBudget: 'साप्ताहिक बजट सेट करें',
    editWeeklyBudget: 'बजट बदलें',
    budgetPrompt: 'साप्ताहिक घर कैश बजट (0 = छुपाएं)',
    shareSummary: 'शेयर',
    sharedToast: 'साप्ताहिक रिपोर्ट तैयार है',
    countTitle: 'कैश गिनें',
    expectedLabel: 'अनुमानित शेष:',
    countedLabel: 'अभी हाथ में कितना कैश है?',
    spentPrefix: 'खर्च:',
    correctionPrefix: 'अतिरिक्त कैश मिला:',
    equalHint: 'हिसाब बिल्कुल बराबर है',
    negativeError: 'कृपया सही राशि लिखें (0 या उससे ज़्यादा)।',
    save: 'सेव करें',
    cancel: 'रद्द करें',
    presetsTitle: 'त्वरित खर्च',
    editPresets: 'बदलें',
    addPreset: 'नया जोड़ें',
    presetName: 'नाम',
    presetAmount: 'राशि',
    done: 'हो गया',
    backupNow: 'अभी बैकअप लें',
    backupReady: 'बैकअप तैयार है',
    lastBackupNever: 'आख़िरी बैकअप: अभी तक नहीं',
    lastBackupToday: 'आख़िरी बैकअप: आज',
    lastBackupDays: 'आख़िरी बैकअप: {days} दिन पहले',
    backupReminderOld: 'कृपया जल्द बैकअप लें (14 दिन से ज़्यादा हो गए)',
    nudgeDaysTitle: '{days} दिन से कैश की गिनती नहीं हुई। अभी करें?',
    nudgeNeverTitle: 'बैलेंस मिलाने के लिए अभी घर का कैश गिनें।',
    nudgeCountNow: 'अभी गिनें',
    nudgeDismissToday: 'आज नहीं',
    todayEntriesTitle: 'आज की एंट्री',
    todayEntriesEmpty: 'आज अभी कोई एंट्री नहीं है।',
    viewAllEntries: 'सब देखें',
    entryDeletedToast: '"{label}" हटाया गया',
    undo: 'वापस लाएं',
  },
  gu: {
    gharKaCash: 'ઘરનું કેશ',
    setupButton: 'ઘરનું કેશ શરૂ કરો',
    setupSubtitle: 'રોજના ઘરખર્ચ માટે એક સરળ કેશ બોક્સ.',
    expenseBtn: 'ખર્ચ',
    incomeBtn: 'પૈસા મળ્યા',
    countBtn: 'કેશ ગણો',
    fullAppLink: 'આખી એપ ખોલો',
    weeklyLeft: 'આ અઠવાડિયે {left} બાકી · {days} દિવસ બાકી',
    weeklyOver: 'આ અઠવાડિયે {over} વધુ ખર્ચ · {days} દિવસ બાકી',
    weeklyLeftLastDay: '{left} બાકી · આજે અઠવાડિયાનો છેલ્લો દિવસ',
    weeklyOverLastDay: '{over} વધુ ખર્ચ · આજે અઠવાડિયાનો છેલ્લો દિવસ',
    setWeeklyBudget: 'અઠવાડિયાનું બજેટ સેટ કરો',
    editWeeklyBudget: 'બજેટ બદલો',
    budgetPrompt: 'અઠવાડિયાનું ઘર કેશ બજેટ (0 = છુપાવો)',
    shareSummary: 'શેર',
    sharedToast: 'અઠવાડિયાનો સારાંશ તૈયાર છે',
    countTitle: 'કેશ ગણો',
    expectedLabel: 'અંદાજિત સિલક:',
    countedLabel: 'હવે હાથમાં કેટલા રૂપિયા છે?',
    spentPrefix: 'ખર્ચ:',
    correctionPrefix: 'વધારાના કેશ મળ્યા:',
    equalHint: 'હિસાબ બિલકુલ બરાબર છે',
    negativeError: 'કૃપા કરીને સાચી રકમ લખો (0 કે તેથી વધુ).',
    save: 'સેવ કરો',
    cancel: 'રદ કરો',
    presetsTitle: 'ઝડપી ખર્ચ',
    editPresets: 'ફેરફાર',
    addPreset: 'નવું ઉમેરો',
    presetName: 'નામ',
    presetAmount: 'રકમ',
    done: 'પૂર્ણ',
    backupNow: 'હમણાં બેકઅપ લો',
    backupReady: 'બેકઅપ તૈયાર છે',
    lastBackupNever: 'છેલ્લું બેકઅપ: હજી સુધી નહીં',
    lastBackupToday: 'છેલ્લું બેકઅપ: આજે',
    lastBackupDays: 'છેલ્લું બેકઅપ: {days} દિવસ પહેલાં',
    backupReminderOld: 'કૃપા કરીને જલ્દી બેકઅપ લો (14 દિવસથી વધુ થયા)',
    nudgeDaysTitle: '{days} દિવસથી રોકડ ગણાઈ નથી. હમણાં ગણીએ?',
    nudgeNeverTitle: 'હિસાબ મેળવવા માટે ઘરનું કેશ એકવાર ગણો.',
    nudgeCountNow: 'હમણાં ગણો',
    nudgeDismissToday: 'આજે નહીં',
    todayEntriesTitle: 'આજની એન્ટ્રીઓ',
    todayEntriesEmpty: 'આજે હજી કોઈ એન્ટ્રી નથી.',
    viewAllEntries: 'બધું જુઓ',
    entryDeletedToast: '"{label}" દૂર કર્યું',
    undo: 'પાછું લાવો',
  },
};

export function getSimpleLang(): SimpleLang {
  if (typeof localStorage === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(SIMPLE_LANG_KEY);
    if (saved === 'hi' || saved === 'gu' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function setSimpleLang(lang: SimpleLang): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SIMPLE_LANG_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export function tSimple(
  lang: SimpleLang,
  key: string,
  vars?: Record<string, string | number>
): string {
  const template = SIMPLE_DICT[lang]?.[key] ?? SIMPLE_DICT.en[key] ?? key;
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
    template
  );
}
