// Sabit sözlükler: ekipman, bölgeler, kategoriler, güvenlik işaretleri, varsayılan boks müfredatı.
export const PROFILE_IDS = ['YC', 'YHC'];

export const EQUIPMENT = [
  { id: 'bodyweight', name: 'Vücut ağırlığı', fixed: true },
  { id: 'dumbbell', name: 'Dumbbell', weights: true },
  { id: 'bar', name: 'Barfiks demiri' },
  { id: 'band', name: 'Direnç bandı', levels: true },
  { id: 'scale', name: 'Akıllı tartı', noExercise: true },
  { id: 'headball', name: 'Koordinasyon kafa topu' },
  { id: 'gripper', name: 'El bilek çalışma aleti' },
  { id: 'pilatesBall', name: 'Pilates topu' },
];
export const BAND_LEVELS = ['çok hafif', 'hafif', 'orta', 'sert', 'çok sert'];

export const REGIONS = {
  boyun: 'Boyun', omuz: 'Omuz', ust_sirt: 'Üst sırt', bel: 'Bel', dirsek: 'Dirsek', bilek: 'El bileği',
  kalca: 'Kalça', diz: 'Diz', ayak_bilegi: 'Ayak bileği',
};

export const CATEGORIES = {
  mobility: 'Mobilite', stretch: 'Esneme', posture: 'Duruş', pilates: 'Pilates', core: 'Core', balance: 'Denge',
  strength: 'Kuvvet', boxing: 'Boks', coordination: 'Koordinasyon', conditioning: 'Kondisyon', warmup: 'Isınma', breath: 'Nefes',
};

export const MUSCLES = {
  boyun: 'Boyun kasları', trapez: 'Trapez', omuz: 'Omuz (deltoid)', gogus: 'Göğüs', triceps: 'Triceps', biceps: 'Biceps',
  sirt: 'Sırt (latissimus)', romboid: 'Romboid / kürek kemiği', core: 'Karın / core', bel: 'Bel kasları', kalca: 'Kalça (gluteus)',
  on_bacak: 'Ön bacak (quadriceps)', arka_bacak: 'Arka bacak (hamstring)', baldir: 'Baldır', onkol: 'Ön kol / kavrama', tum: 'Tüm vücut',
};

export const RED_FLAGS = [
  { id: 'numb', label: 'Uyuşma veya karıncalanma' },
  { id: 'weak', label: 'Kolda / bacakta güç kaybı' },
  { id: 'dizzy', label: 'Baş dönmesi' },
  { id: 'radiating', label: 'Kola / bacağa yayılan ağrı' },
  { id: 'chest', label: 'Göğüs ağrısı veya olağan dışı nefes darlığı' },
];

export const DIFFICULTY = ['Çok kolay', 'Kolay', 'Uygun', 'Zor', 'Çok zor'];
export const DURATIONS = [5, 10, 15, 20, 30, 45, 60];
export const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];


// Kombinasyon kodları: 1 jab, 2 cross, 3 lead hook, 6 rear uppercut, S slip, R roll
export const COMBOS = [
  { code: '1', tech: ['jab'] }, { code: '1-1', tech: ['jab'] }, { code: '1-2', tech: ['jab', 'cross'] },
  { code: '1-1-2', tech: ['jab', 'cross'] }, { code: '1-2-S', tech: ['jab', 'cross', 'slip'] }, { code: 'S-2', tech: ['cross', 'slip'] },
  { code: '1-2-3', tech: ['jab', 'cross', 'hook'] }, { code: '1-6', tech: ['jab', 'uppercut'] }, { code: '1-2-R-2', tech: ['jab', 'cross', 'roll'] },
  { code: '1-2-3-2', tech: ['jab', 'cross', 'hook'] },
];
export const COMBO_WORDS = { 1: 'jab', 2: 'kros', 3: 'hook', 6: 'aperkat', S: 'slip', R: 'roll' };

export const PROFILE_DEFAULTS = {
  YC: {
    name: 'YC', experience: 'baslangic', goals: ['kuvvet', 'kondisyon', 'boks'], limitations: [],
    days: [1, 3, 5, 6], courseDays: [2, 4], dailyMinutes: 30, weeklySessions: 3,
    equipment: { dumbbell: { has: true, weights: [5, 7.5, 10] }, bar: { has: true }, band: { has: true, levels: ['orta'] }, scale: { has: true }, headball: { has: true }, gripper: { has: true }, pilatesBall: { has: false } },
  },
  YHC: {
    name: 'YHC', experience: 'baslangic', goals: ['kilo', 'kas', 'hareket', 'agri', 'aliskanlik'], limitations: ['boyun', 'omuz'],
    days: [0, 1, 2, 3, 4, 5, 6], courseDays: [], dailyMinutes: 20, weeklySessions: 5,
    equipment: { dumbbell: { has: true, weights: [1, 2] }, bar: { has: true }, band: { has: true, levels: ['hafif'] }, scale: { has: true }, headball: { has: false }, gripper: { has: true }, pilatesBall: { has: false } },
  },
};
export const GOALS = { kilo: 'Kilo kontrolü', kas: 'Kas güçlendirme', hareket: 'Hareket kabiliyeti', agri: 'Ağrı yönetimi', aliskanlik: 'Düzenli spor alışkanlığı', kuvvet: 'Kuvvet', kondisyon: 'Kondisyon / dayanıklılık', boks: 'Boks performansı', koordinasyon: 'Koordinasyon' };
