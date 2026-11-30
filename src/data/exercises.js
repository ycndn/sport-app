// Egzersiz kütüphanesi — yalnızca veri. UI ve motorlar bu tanımları okur.
// anim: AnimationEngine verisi (src/engine/skeleton.js). verified:true olan animasyonlar tests/anim.test.js ile
// biyomekanik kısıtlara (kemik boyu, IK erişimi, zemin teması) karşı doğrulanır ve görsel olarak kontrol edilmiştir.
// anim:null olan hareketler motorla doğru temsil edilemediği için yalnızca yazılı anlatımla sunulur.

const F = 224; // zemin
// ---- Ortak pozlar ----
const STAND = { root: [150, 136], trunk: 0, neck: 0, armN: [182, 178, 180], armF: [178, 182, 180], legN: { ik: [150, 220], bend: 1, end: 100 }, legF: { ik: [146, 220], bend: 1, end: 100 } };
const FRONT = { root: [150, 136], trunk: 0, pelvis: 0, neck: 0, armN: [188, 180, 180], armF: [172, 180, 180], legN: { ik: [140, 220], bend: -1, end: 255 }, legF: { ik: [160, 220], bend: 1, end: 105 } };
const QUAD = { root: [110, 175], trunk: 78.9, neck: 95, spine: 0, armN: [180, 180, 90], armF: [180, 180, 90], legN: [180, -90, -95], legF: [180, -90, -95] };
const SUPINE = { root: [0, 0], anchor: { joint: 'neck', at: [70, 212] }, trunk: -90, neck: -90, armN: [90, 90, 90], armF: [90, 90, 90] };
const HOOK_LEGS = { legN: { ik: [165, 218], bend: 1, end: 100 }, legF: { ik: [161, 218], bend: 1, end: 100 } };
const GUARD = { root: [146, 144], trunk: 8, neck: 12, pitch: 8, legN: { ik: [176, 220], bend: 1, end: 95 }, legF: { ik: [114, 220], bend: 1, end: 110 }, armN: { ik: [176, 80], bend: -1, end: 60 }, armF: { ik: [167, 84], bend: -1, end: 40 } };
const FGUARD = { root: [150, 142], trunk: 0, pelvis: 0, neck: 0, legN: { ik: [124, 220], bend: -1, end: 255 }, legF: { ik: [176, 220], bend: 1, end: 105 }, armN: { ik: [143, 76], bend: -1, end: 20 }, armF: { ik: [157, 76], bend: 1, end: -20 } };
const ik = (x, y, bend = -1, end) => ({ ik: [x, y], bend, end });
// guard pozunu (eller dahil) dx,dy kadar kaydırır — ayak hareketi için
const gs = (dx, dy) => ({ ...GUARD, root: [146 + dx, 144 + dy], armN: ik(176 + dx, 80 + dy, -1, 60), armF: ik(167 + dx, 84 + dy, -1, 40) });
const toes = [{ joint: 'toN', y: F, tol: 1.6 }];

const jab = (t, x = 206, y = 82) => ({ ...GUARD, t, trunk: 11, armN: ik(x, y, -1, 85) });
const cross = (t) => ({ ...GUARD, t, root: [152, 144], trunk: 16, neck: 16, armF: ik(214, 82, -1, 88), legF: { ik: [117, 212], bend: 1, end: 145 } });

const squatAnim = (bottom) => ({
  view: 'side', dur: 3.4, verified: true,
  kf: [
    { ...STAND, t: 0, root: [148, 137], trunk: 4, neck: 4, armN: [175, 178, 178], armF: [172, 176, 176] },
    { ...STAND, t: 0.42, ...bottom, ease: 'linear' },
    { ...STAND, t: 0.55, ...bottom },
  ],
  highlight: ['thighN', 'thighF', 'hip'], trace: ['hip'], angles: ['knN'], contacts: [{ joint: 'anN', y: 220 }, { joint: 'anF', y: 220 }],
});
const pushAnim = { view: 'side', dur: 3, verified: true,
  kf: [
    { t: 0, root: [0, 0], anchor: { joint: 'anN', at: [60, 210] }, trunk: 71.3, neck: 74, legN: [-108.7, -108.7, 160], legF: [-108.7, -108.7, 160], armN: ik(190, 221, -1, 90), armF: ik(186, 221, -1, 90) },
    { t: 0.45, root: [0, 0], anchor: { joint: 'anN', at: [60, 210] }, trunk: 81.6, neck: 84, legN: [-98.4, -98.4, 160], legF: [-98.4, -98.4, 160], armN: ik(190, 221, -1, 90), armF: ik(186, 221, -1, 90) },
    { t: 0.55, root: [0, 0], anchor: { joint: 'anN', at: [60, 210] }, trunk: 81.6, neck: 84, legN: [-98.4, -98.4, 160], legF: [-98.4, -98.4, 160], armN: ik(190, 221, -1, 90), armF: ik(186, 221, -1, 90) },
  ],
  highlight: ['upperArmN', 'foreArmN', 'trunk'], angles: ['elN'], trace: ['neck'], contacts: [{ joint: 'wrN', y: 221 }, { joint: 'anN', y: 210, x: 60 }, ...toes] };

const CURL = { view: 'side', dur: 3.6, verified: true, kf: [
  { ...STAND, t: 0, armN: [178, 172, 172], armF: [176, 170, 170] }, { ...STAND, t: 0.38, armN: [174, 32, 32], armF: [172, 30, 30] }, { ...STAND, t: 0.5, armN: [174, 32, 32], armF: [172, 30, 30] },
], equip: [{ type: 'dumbbell', at: 'wrN' }], highlight: ['upperArmN'], angles: ['elN'], trace: ['wrN'], contacts: [{ joint: 'anN', y: 220 }] };
// Ön görünüm: kollar yukarıda "Y" → dirsekler aşağı "W"
const W_ANIM = (band) => ({ view: 'front', dur: 3.6, verified: true, kf: [
  { ...FRONT, t: 0, armN: [-25, -25, -25], armF: [25, 25, 25] }, { ...FRONT, t: 0.4, armN: [240, -10, -10], armF: [120, 10, 10] }, { ...FRONT, t: 0.58, armN: [240, -10, -10], armF: [120, 10, 10] },
], equip: band ? [{ type: 'band', from: 'haN', to: 'haF' }] : [], highlight: ['upperArmN', 'upperArmF'], trace: ['elN'], contacts: [{ joint: 'anN', y: 220 }] });
const PRONE = { root: [110, 212], trunk: 90, neck: 90, legN: [-90, -90, -100], legF: [-90, -90, -100], armN: [90, 90, 90], armF: [90, 90, 90] };
const SEAT = { root: [130, 176], trunk: 0, neck: 0, legN: [90, 180, 100], legF: [90, 180, 100], armN: [175, 180, 180], armF: [172, 180, 180] };
const CHAIR = { type: 'chair', x: 104, y: 182 };
const pullKf = (t, top) => top
  ? { t, root: [145, 95], trunk: -10, neck: 4, armN: ik(152, 32, -1, 0), armF: ik(150, 32, -1, 0), legN: [176, 186, 150], legF: [172, 190, 150] }
  : { t, root: [155, 138], trunk: -8, neck: -2, armN: ik(152, 32, -1, 0), armF: ik(150, 32, -1, 0), legN: [178, 186, 150], legF: [174, 190, 150] };

export const EXERCISES = [
  // ================= Ortak ısınma / soğuma =================
  { id: 'marching', name: 'Yerinde marş', cat: 'warmup', audience: ['YC', 'YHC'], focus: 'warmup', muscles: ['tum', 'kalca', 'core'], loads: { diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup'],
    mode: 'time', dose: { sets: 1, dur: 60, rest: 0 }, limits: { dur: [30, 180], sets: [1, 2] },
    setup: 'Dik dur, ayaklar kalça genişliğinde, omuzlar gevşek.', steps: ['Dizini kalça hizasına doğru rahatça kaldır.', 'Karşı kolu doğal şekilde öne salla.', 'Ritmi sabit tut, iki taraf sırayla.'], breath: 'Doğal ve ritmik nefes al.', mistakes: ['Gövdeyi geriye yaslamak', 'Ayağı sertçe yere vurmak'], safety: ['Diz ağrısı varsa dizi daha az kaldır.'], easier: [], harder: [], notFor: ['Akut diz veya kalça ağrısı'],
    anim: { view: 'side', dur: 1.6, verified: true, kf: [
      { ...STAND, t: 0, armN: [175, 170, 170], armF: [185, 190, 190] },
      { ...STAND, t: 0.25, legN: { ik: [178, 194], bend: 1, end: 120 }, armN: [205, 200, 200], armF: [150, 120, 120] },
      { ...STAND, t: 0.5, armN: [180, 178, 178], armF: [180, 182, 182] },
      { ...STAND, t: 0.75, legF: { ik: [174, 194], bend: 1, end: 120 }, armN: [150, 120, 120], armF: [205, 200, 200] },
    ], highlight: ['thighN', 'thighF'], trace: ['knN'] } },
  { id: 'cat-cow', name: 'Kedi-inek', cat: 'mobility', audience: ['YC', 'YHC'], focus: 'mobility', muscles: ['bel', 'core', 'sirt'], loads: { bilek: 1, diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'cooldown', 'main'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 20, spr: 5 }, limits: { reps: [8, 15], sets: [1, 3] },
    setup: 'Eller omuz altında, dizler kalça altında, sırt düz (dört ayak pozisyonu).', steps: ['Nefes verirken sırtını yuvarlayarak yukarı doğru kambur yap, çeneyi göğse yaklaştır (kedi).', 'Nefes alırken göğsü öne aç, beli hafifçe çukurlaştır, bakışı ileri al (inek).', 'Hareketi ağrısız aralıkta, yavaşça tekrarla.'], breath: 'Kedi: nefes ver. İnek: nefes al.', mistakes: ['Hareketi boyundan zorlamak', 'Dirsekleri kilitlemek', 'Hızlı yapmak'], safety: ['Boynu aşırı geriye bükme.', 'Bel ağrısı artarsa aralığı küçült.'], easier: [], harder: [], notFor: ['Akut bel fıtığı ataklarında doktor onayı olmadan'],
    anim: { view: 'side', dur: 7, verified: true, kf: [
      { ...QUAD, t: 0 }, { ...QUAD, t: 0.22, spine: 9, neck: 150 }, { ...QUAD, t: 0.4, spine: 9, neck: 150 },
      { ...QUAD, t: 0.62, spine: -6, neck: 62 }, { ...QUAD, t: 0.8, spine: -6, neck: 62 },
    ], highlight: ['trunk'], contacts: [{ joint: 'wrN', y: 220 }, { joint: 'knN', y: 218 }] } },
  { id: 'child-pose', name: 'Çocuk pozu', cat: 'stretch', audience: ['YC', 'YHC'], focus: 'cooldown', muscles: ['bel', 'sirt', 'kalca'], loads: { diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['cooldown'],
    mode: 'time', dose: { sets: 1, dur: 45, rest: 0 }, limits: { dur: [30, 120], sets: [1, 1] },
    setup: 'Dizlerin üzerine çök, ayak üstleri yerde.', steps: ['Kalçanı topuklarına doğru götür.', 'Kollarını öne uzat, alnını yere ya da bir yastığa bırak.', 'Sırtın ve omuzların gevşesin, bekle.'], breath: 'Burundan yavaş al, sırtının genişlediğini hisset; uzun ver.', mistakes: ['Omuzları kulaklara yaklaştırmak', 'Kalçayı zorla topuğa bastırmak'], safety: ['Diz rahatsızsa dizlerin arkasına katlanmış havlu koy.'], easier: [], harder: [], notFor: ['Diz ameliyatı sonrası erken dönem'],
    anim: { view: 'side', dur: 8, verified: true, kf: [
      { t: 0, root: [92, 198], trunk: 98.9, neck: 105, spine: 0, legN: [117.7, -90, -95], legF: [117.7, -90, -95], armN: [95, 95, 95], armF: [95, 95, 95] },
      { t: 0.5, root: [92, 198], trunk: 97.6, neck: 104, spine: 2.5, legN: [117.7, -90, -95], legF: [117.7, -90, -95], armN: [95, 95, 95], armF: [95, 95, 95] },
    ], highlight: ['trunk'], contacts: [{ joint: 'knN', y: 218 }, { joint: 'anN', y: 218 }] } },
  { id: 'breathing', name: 'Diyafram nefesi', cat: 'breath', audience: ['YC', 'YHC'], focus: 'cooldown', muscles: ['core'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['cooldown', 'warmup'],
    mode: 'time', dose: { sets: 1, dur: 60, rest: 0 }, limits: { dur: [30, 180], sets: [1, 1] },
    setup: 'Sırt üstü uzan, dizler bükülü, ayaklar yerde. Bir el göğüste, bir el karında.', steps: ['Burundan 4 saniye nefes al; karın eli yükselsin, göğüs eli sabit kalsın.', 'Ağızdan 6 saniye yavaşça ver.', 'Omuz ve boyun gevşek kalsın.'], breath: '4 sn al – 6 sn ver.', mistakes: ['Göğüsten ve omuzlarla nefes almak', 'Nefesi zorlamak'], safety: ['Baş dönmesi olursa normal nefese dön.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 10, verified: true, kf: [
      { ...SUPINE, ...HOOK_LEGS, t: 0, spine: 0 }, { ...SUPINE, ...HOOK_LEGS, t: 0.4, spine: -3 }, { ...SUPINE, ...HOOK_LEGS, t: 0.5, spine: -3 },
    ], highlight: ['trunk'], contacts: [{ joint: 'anN', y: 218 }] } },

  // ================= YHC: mobilite, duruş, pilates, denge, hafif kuvvet =================
  { id: 'neck-tilt', name: 'Boyun yana esneme', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'mobility', muscles: ['boyun', 'trapez'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'cooldown', 'main'],
    mode: 'reps', dose: { sets: 2, reps: 6, rest: 15, spr: 10 }, limits: { reps: [4, 10], sets: [1, 3] }, perSide: false,
    setup: 'Dik otur ya da ayakta dur, omuzlar aşağıda ve gevşek.', steps: ['Başını yavaşça sağ omzuna doğru eğ; omzunu kaldırma.', 'Hafif gerilme hissettiğin noktada 3–5 sn bekle.', 'Ortaya dön, diğer tarafa tekrarla.'], breath: 'Eğilirken nefes ver, beklerken sakin nefes al.', mistakes: ['Omzu kulağa kaldırmak', 'Başı elle çekmek', 'Ağrı noktasına kadar zorlamak'], safety: ['Yalnızca hafif gerilme; ağrı, uyuşma veya baş dönmesinde dur.', 'Kola yayılan ağrı olursa hareketi bırak ve doktora danış.'], easier: [], harder: [], notFor: ['Kola yayılan boyun ağrısı', 'Yakın zamanda boyun travması'],
    anim: { view: 'front', dur: 9, verified: true, kf: [
      { ...FRONT, t: 0 }, { ...FRONT, t: 0.18, neck: -30 }, { ...FRONT, t: 0.38, neck: -30 }, { ...FRONT, t: 0.5 },
      { ...FRONT, t: 0.68, neck: 30 }, { ...FRONT, t: 0.88, neck: 30 },
    ], highlight: ['neckSeg'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'chin-tuck', name: 'Çene geri çekme', cat: 'posture', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['boyun'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 20, spr: 5 }, limits: { reps: [8, 15], sets: [1, 4] },
    setup: 'Dik dur veya otur; bakış karşıya, omuzlar gevşek.', steps: ['Başını yatay olarak geriye kaydır, sanki çift çene yapıyormuşsun gibi.', 'Başı aşağı eğme ya da yukarı kaldırma; düz geriye.', '2–3 sn tut, yavaşça bırak.'], breath: 'Geri çekerken nefes ver.', mistakes: ['Başı öne eğmek', 'Omuzları kaldırmak', 'Hareketi zorlamak'], safety: ['Ağrı artarsa aralığı küçült; uyuşma olursa dur.'], easier: [], harder: [], notFor: ['Kola yayılan boyun ağrısı'],
    anim: { view: 'side', dur: 5, verified: true, kf: [
      { ...STAND, t: 0, neck: 18, pitch: 0 }, { ...STAND, t: 0.3, neck: -4, pitch: 8 }, { ...STAND, t: 0.6, neck: -4, pitch: 8 },
    ], highlight: ['neckSeg'], trace: ['head'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'band-row', name: 'Direnç bandı ile kürek çekiş', cat: 'posture', audience: ['YHC', 'YC'], focus: 'pull', muscles: ['romboid', 'sirt', 'biceps'], loads: { omuz: 1, ust_sirt: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 45, spr: 3.5 }, limits: { reps: [8, 15], sets: [1, 3] }, alt: ['db-row'],
    setup: 'Bandı göğüs hizasında sabit bir noktaya (kapı ankrajı) bağla, uzatılmış kollarla tut, dizler hafif bükük.', steps: ['Kürek kemiklerini hafifçe geri ve aşağı topla.', 'Dirsekleri gövdeye yakın tutarak geriye çek.', 'Kontrollü şekilde kolları öne uzat.'], breath: 'Çekerken nefes ver, bırakırken al.', mistakes: ['Omuzları kulağa kaldırmak', 'Gövdeyle geriye yaslanmak', 'Bandı hızla bırakmak'], safety: ['Bandın sağlam bağlandığını kontrol et.', 'Boyun/omuz ağrısı artarsa bandı hafiflet.'], easier: [], harder: ['db-row'], notFor: ['Akut omuz yaralanması'],
    anim: { view: 'side', dur: 3, verified: true, kf: [
      { ...STAND, t: 0, root: [150, 138], armN: ik(192, 112, -1, 90), armF: ik(190, 112, -1, 90) },
      { ...STAND, t: 0.4, root: [150, 138], armN: ik(158, 120, -1, 90), armF: ik(156, 120, -1, 90) },
      { ...STAND, t: 0.55, root: [150, 138], armN: ik(158, 120, -1, 90), armF: ik(156, 120, -1, 90) },
    ], equip: [{ type: 'band', from: [314, 112], to: 'haN' }, { type: 'anchor', at: [314, 112] }], highlight: ['upperArmN', 'trunk'], angles: ['elN'], trace: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'wall-pushup', name: 'Duvar şınavı', cat: 'strength', audience: ['YHC', 'YC'], focus: 'push', muscles: ['gogus', 'triceps', 'omuz'], loads: { omuz: 1, bilek: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 8, rest: 45, spr: 3.5 }, limits: { reps: [6, 15], sets: [1, 3] },
    setup: 'Duvara bir kol boyu uzaklıkta dur, elleri omuz hizasında duvara koy.', steps: ['Vücudu baştan topuğa düz tut.', 'Dirsekleri yaklaşık 45° açıyla bükerek göğsü duvara yaklaştır.', 'Elleri iterek başlangıca dön.'], breath: 'İnerken al, iterken ver.', mistakes: ['Kalçayı geride bırakmak', 'Başı öne uzatmak', 'Dirsekleri tamamen yana açmak'], safety: ['Kaymayan zemin kullan.', 'Omuz ya da bilekte ağrı artarsa hareket aralığını küçült.'], easier: [], harder: ['knee-pushup'], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [
      { t: 0, root: [0, 0], anchor: { joint: 'anN', at: [110, 220] }, trunk: 24, neck: 26, legN: [204, 204, 95], legF: [204, 204, 95], armN: ik(219, 98, -1, 0), armF: ik(219, 102, -1, 0) },
      { t: 0.45, root: [0, 0], anchor: { joint: 'anN', at: [110, 220] }, trunk: 33, neck: 35, legN: [213, 213, 95], legF: [213, 213, 95], armN: ik(219, 98, -1, 0), armF: ik(219, 102, -1, 0) },
      { t: 0.55, root: [0, 0], anchor: { joint: 'anN', at: [110, 220] }, trunk: 33, neck: 35, legN: [213, 213, 95], legF: [213, 213, 95], armN: ik(219, 98, -1, 0), armF: ik(219, 102, -1, 0) },
    ], equip: [{ type: 'wall', x: 222 }], highlight: ['upperArmN', 'foreArmN'], angles: ['elN'], contacts: [{ joint: 'wrN', x: 219 }, { joint: 'anN', y: 220, x: 110 }] } },
  { id: 'half-squat', name: 'Yarım squat (sandalye destekli)', cat: 'strength', audience: ['YHC'], focus: 'legs', muscles: ['on_bacak', 'kalca'], loads: { diz: 1, kalca: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 8, rest: 45, spr: 4 }, limits: { reps: [6, 15], sets: [1, 3] },
    setup: 'Arkanda bir sandalye olsun; ayaklar kalça genişliğinde.', steps: ['Kalçayı geriye iterek sandalyeye oturur gibi in.', 'Sandalyeye hafifçe değ ya da yarı yolda dur.', 'Topuklardan iterek kalk.'], breath: 'İnerken al, kalkarken ver.', mistakes: ['Dizlerin içe kapanması', 'Topukların kalkması', 'Hızla düşerek oturmak'], safety: ['Diz ağrısı artarsa derinliği azalt.'], easier: [], harder: ['squat'], notFor: ['Akut diz ağrısı'],
    anim: squatAnim({ root: [126, 160], trunk: 30, neck: 25, armN: [110, 108, 108], armF: [108, 106, 106] }) },
  { id: 'lateral-raise', name: 'Hafif yana açış', cat: 'strength', audience: ['YHC', 'YC'], focus: 'push', muscles: ['omuz', 'trapez'], loads: { omuz: 1, boyun: 1 }, equipment: ['dumbbell'], level: 1, intensity: 1, phases: ['main'], weighted: true,
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 45, spr: 3 }, limits: { reps: [8, 15], sets: [1, 3] }, alt: ['band-row'],
    setup: 'Ayakta dur, her elde hafif bir dumbbell, kollar yanlarda, dirsekler hafif bükük.', steps: ['Kolları yanlara omuz hizasına kadar kaldır.', 'Omuzları kulağa kaldırma.', 'Yavaşça indir.'], breath: 'Kaldırırken ver, indirirken al.', mistakes: ['Omuz silkmek', 'Gövdeyle sallanmak', 'Omuz hizasının üstüne çıkmak'], safety: ['Çok hafif ağırlıkla başla (1–2 kg).', 'Boyun/omuz ağrısı artarsa bırak.'], easier: [], harder: [], notFor: ['Omuz sıkışma ağrısı'],
    anim: { view: 'front', dur: 3, verified: true, kf: [
      { ...FRONT, t: 0, armN: [192, 186, 186], armF: [168, 174, 174] }, { ...FRONT, t: 0.42, armN: [266, 262, 262], armF: [94, 98, 98] }, { ...FRONT, t: 0.55, armN: [266, 262, 262], armF: [94, 98, 98] },
    ], equip: [{ type: 'dumbbell', at: 'haN' }, { type: 'dumbbell', at: 'haF' }], highlight: ['upperArmN', 'upperArmF'], angles: ['shN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'glute-bridge', name: 'Köprü (glute bridge)', cat: 'pilates', audience: ['YHC', 'YC'], focus: 'legs', muscles: ['kalca', 'arka_bacak', 'core'], loads: { bel: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 45, spr: 4 }, limits: { reps: [8, 15], sets: [1, 3] },
    setup: 'Sırt üstü uzan, dizler bükülü, ayaklar kalça genişliğinde yerde, kollar yanlarda.', steps: ['Karnı hafifçe sıkılaştır.', 'Topuklardan iterek kalçayı omuz-diz çizgisine kadar kaldır.', '1–2 sn tut, omurgayı yavaşça yere bırak.'], breath: 'Kaldırırken ver, inerken al.', mistakes: ['Beli aşırı çukurlaştırmak', 'Boyna yük vermek', 'Dizleri dışa açmak'], safety: ['Boynu çevirme; başı nötr tut.', 'Bel ağrısı artarsa yüksekliği azalt.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 3.6, verified: true, kf: [
      { ...SUPINE, ...HOOK_LEGS, t: 0 }, { ...SUPINE, ...HOOK_LEGS, t: 0.38, trunk: -118 }, { ...SUPINE, ...HOOK_LEGS, t: 0.6, trunk: -118 },
    ], highlight: ['hip', 'thighN'], trace: ['hip'], angles: ['hip'], contacts: [{ joint: 'neck', y: 212 }, { joint: 'anN', y: 218 }] } },
  { id: 'dead-bug', name: 'Dead bug', cat: 'pilates', audience: ['YHC', 'YC'], focus: 'core', muscles: ['core'], loads: { bel: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 6, rest: 40, spr: 5 }, limits: { reps: [4, 12], sets: [1, 3] }, perSide: true,
    setup: 'Sırt üstü; kollar tavana, dizler kalça üstünde 90° (masa pozisyonu).', steps: ['Belini yere yakın tut, karnı hafif sık.', 'Bir kolu başın üstüne, karşı bacağı öne doğru yavaşça uzat.', 'Başlangıca dön, diğer taraf.'], breath: 'Uzatırken ver, dönerken al.', mistakes: ['Belin yerden kalkması', 'Hızlı yapmak', 'Nefesi tutmak'], safety: ['Bel kalkıyorsa bacağı daha az uzat.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 4.4, verified: true, kf: [
      { ...SUPINE, t: 0, armN: [0, 0, 0], armF: [0, 0, 0], legN: [0, 90, 0], legF: [0, 90, 0] },
      { ...SUPINE, t: 0.4, armN: [0, 0, 0], armF: [-82, -82, -82], legN: [80, 80, 60], legF: [0, 90, 0] },
      { ...SUPINE, t: 0.55, armN: [0, 0, 0], armF: [-82, -82, -82], legN: [80, 80, 60], legF: [0, 90, 0] },
    ], highlight: ['trunk'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'bird-dog', name: 'Kuş-köpek (bird dog)', cat: 'pilates', audience: ['YHC', 'YC'], focus: 'core', muscles: ['core', 'bel', 'kalca'], loads: { bilek: 1, diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 6, rest: 40, spr: 6 }, limits: { reps: [4, 10], sets: [1, 3] }, perSide: true,
    setup: 'Dört ayak pozisyonu: eller omuz, dizler kalça altında, sırt düz.', steps: ['Bir kolu öne, karşı bacağı geriye yere paralel uzat.', 'Kalçayı yana döndürme, gövde sabit.', '2 sn tut, yavaşça dön; taraf değiştir.'], breath: 'Uzatırken ver.', mistakes: ['Beli çukurlaştırmak', 'Bacağı kalça hizasının üstüne kaldırmak', 'Başı kaldırmak'], safety: ['Önce yalnızca bacak ya da yalnızca kol ile başlayabilirsin.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 5, verified: true, kf: [
      { ...QUAD, t: 0 }, { ...QUAD, t: 0.3, armN: [82, 82, 82], legF: [-90, -90, 180] }, { ...QUAD, t: 0.62, armN: [82, 82, 82], legF: [-90, -90, 180] }, { ...QUAD, t: 0.85 },
    ], highlight: ['upperArmN', 'thighF', 'trunk'], contacts: [{ joint: 'knN', y: 218 }, { joint: 'wrF', y: 220 }] } },
  { id: 'single-leg', name: 'Tek ayak denge', cat: 'balance', audience: ['YHC', 'YC'], focus: 'balance', muscles: ['kalca', 'baldir', 'core'], loads: { ayak_bilegi: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'],
    mode: 'time', dose: { sets: 2, dur: 20, rest: 20 }, limits: { dur: [10, 45], sets: [1, 3] }, perSide: true,
    setup: 'Bir duvarın ya da sandalyenin yanında dur; eller belde.', steps: ['Ağırlığı bir ayağa ver, diğer dizini kalça hizasına doğru kaldır.', 'Gövdeyi dik tut, bakış sabit bir noktada.', 'Süre bitince indir, taraf değiştir.'], breath: 'Sakin ve düzenli.', mistakes: ['Kalçayı yana kaçırmak', 'Destek bacağının dizini kilitlemek'], safety: ['Baş dönmesi varsa yapma; düşme riskine karşı destek yakında olsun.'], easier: [], harder: [], notFor: ['Baş dönmesi', 'Denge bozukluğu (destek olmadan)'],
    anim: { view: 'side', dur: 5, verified: true, kf: [
      { ...STAND, t: 0, armN: ik(156, 130, -1, 150), armF: ik(154, 130, -1, 150) },
      { ...STAND, t: 0.2, armN: ik(156, 130, -1, 150), armF: ik(154, 130, -1, 150), legN: { ik: [180, 186], bend: 1, end: 125 } },
      { ...STAND, t: 0.8, armN: ik(156, 130, -1, 150), armF: ik(154, 130, -1, 150), legN: { ik: [180, 186], bend: 1, end: 125 } },
    ], highlight: ['thighF', 'hip'], contacts: [{ joint: 'anF', y: 220 }] } },
  { id: 'pilates-ball-squeeze', name: 'Pilates topu ile iç bacak sıkıştırma', cat: 'pilates', audience: ['YHC'], focus: 'core', muscles: ['kalca', 'core'], loads: {}, equipment: ['pilatesBall'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 30, spr: 4 }, limits: { reps: [8, 15], sets: [1, 3] }, alt: ['glute-bridge'],
    setup: 'Sırt üstü, dizler bükülü; topu dizlerin arasına yerleştir.', steps: ['Topu dizlerle hafifçe sık, 3 sn tut.', 'Yavaşça gevşet.'], breath: 'Sıkarken ver.', mistakes: ['Beli kaldırmak', 'Nefesi tutmak'], safety: ['Kasık ağrısında bırak.'], easier: [], harder: [], notFor: [],
    anim: null, animNote: 'Bu hareket yan görünümde dizler arasında top olarak doğru gösterilemediği için yazılı anlatımla sunulur.' },

  { id: 'biceps-curl', name: 'Dumbbell biceps curl', cat: 'strength', audience: ['YHC', 'YC'], focus: 'arms', muscles: ['biceps', 'onkol'], loads: { dirsek: 1, bilek: 1 }, equipment: ['dumbbell'], level: 1, intensity: 1, phases: ['main'], weighted: true,
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 45, spr: 3.5 }, limits: { reps: [8, 15], sets: [2, 4] }, alt: ['grip'],
    setup: 'Ayakta, ayaklar kalça genişliğinde; her elde hafif dumbbell, kollar yanlarda, avuç içleri öne bakıyor.', steps: ['Dirsekleri gövdenin yanında sabit tut.', 'Dumbbell\'ları omuza doğru kontrollü kaldır (2 sn).', 'Üstte kısa dur, 2–3 sn\'de yavaşça indir; kol neredeyse düzleşsin.'], breath: 'Kaldırırken ver, indirirken al.', mistakes: ['Gövdeyi sallayarak kaldırmak', 'Dirsekleri öne kaçırmak', 'Omuzları kaldırmak', 'Hızla bırakmak'], safety: ['Hafif başla (1–2 kg); 10 tekrarı rahat yapınca ağırlık önerilir.', 'Dirsek ağrısında aralığı küçült veya bırak.'], easier: [], harder: [], notFor: ['Akut dirsek ağrısı (epikondilit atağı)'],
    anim: CURL },
  { id: 'calf-raise', name: 'Topuk yükseltme', cat: 'strength', audience: ['YHC', 'YC'], focus: 'legs', muscles: ['baldir'], loads: { ayak_bilegi: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'],
    mode: 'reps', dose: { sets: 3, reps: 15, rest: 30, spr: 2.5 }, limits: { reps: [12, 25], sets: [2, 4] },
    setup: 'Bir duvar ya da sandalyeye hafifçe tutunarak dik dur, ayaklar kalça genişliğinde.', steps: ['Ağırlığı ayak parmaklarının köküne vererek topukları kaldır.', 'Üstte 1 sn dur, dizler düz ama kilitli değil.', 'Topukları yavaşça yere indir.'], breath: 'Kalkarken ver, inerken al.', mistakes: ['Hızlı zıplar gibi yapmak', 'Ağırlığı dış kenara kaydırmak', 'Öne eğilmek'], safety: ['Denge için destek al; baş dönmesinde yapma.'], easier: [], harder: [], notFor: ['Akut aşil tendonu ağrısı'],
    anim: { view: 'side', dur: 2.8, verified: true, kf: [
      { ...STAND, t: 0 }, { ...STAND, t: 0.35, root: [154, 127], legN: { ik: [157.3, 211], bend: 1, end: 150 }, legF: { ik: [153.3, 211], bend: 1, end: 150 } },
      { ...STAND, t: 0.5, root: [154, 127], legN: { ik: [157.3, 211], bend: 1, end: 150 }, legF: { ik: [153.3, 211], bend: 1, end: 150 } },
    ], highlight: ['shinN', 'shinF'], trace: ['hip'], contacts: [{ joint: 'toN', y: 223.3, tol: 1.6 }] } },
  { id: 'side-leg-raise', name: 'Ayakta yana bacak açma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'legs', muscles: ['kalca'], loads: { kalca: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'], perSide: true,
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 30, spr: 3 }, limits: { reps: [8, 15], sets: [2, 3] },
    setup: 'Dik dur, gerekirse bir sandalyeye tutun; eller belde.', steps: ['Ağırlığı destek bacağına ver.', 'Diğer bacağı ayak ucu öne bakarak yana doğru ~25–30° kaldır.', 'Gövdeyi yana eğmeden yavaşça indir; taraf değiştir.'], breath: 'Kaldırırken ver.', mistakes: ['Gövdeyi yana yatırmak', 'Ayak ucunu yukarı çevirmek', 'Bacağı sallamak'], safety: ['Kalça ağrısında yüksekliği azalt.'], easier: [], harder: [], notFor: [],
    anim: { view: 'front', dur: 3, verified: true, kf: [
      { ...FRONT, t: 0, armN: ik(140, 134, -1, 120), armF: ik(160, 134, 1, 240) }, { ...FRONT, t: 0.38, armN: ik(140, 134, -1, 120), armF: ik(160, 134, 1, 240), legF: { ik: [195, 213], bend: 1, end: 130 } },
      { ...FRONT, t: 0.5, armN: ik(140, 134, -1, 120), armF: ik(160, 134, 1, 240), legF: { ik: [195, 213], bend: 1, end: 130 } },
    ], highlight: ['thighF', 'hip'], angles: [], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'scap-squeeze', name: 'Kürek kemiği sıkıştırma', cat: 'posture', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['romboid', 'trapez'], loads: { ust_sirt: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'],
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 30, spr: 4 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Dik dur veya otur; dirsekler 90° bükülü, kollar gövdenin yanında, çene hafif içeride.', steps: ['Omuzları aşağı indir.', 'Kürek kemiklerini birbirine ve aşağı doğru yaklaştır; dirsekler hafifçe geri gider.', '3 sn tut, yavaşça bırak.'], breath: 'Sıkarken ver, bırakırken al.', mistakes: ['Omuzları kulağa kaldırmak', 'Beli çukurlaştırıp göğsü öne itmek', 'Boynu öne uzatmak'], safety: ['Boyun gerginliği artarsa sıkışma gücünü azalt.'], easier: [], harder: ['face-pull'], notFor: [],
    anim: { view: 'side', dur: 4, verified: true, kf: [
      { ...STAND, t: 0, neck: 4, armN: [178, 90, 90], armF: [176, 88, 88] }, { ...STAND, t: 0.3, trunk: -2, neck: 0, armN: [202, 92, 92], armF: [200, 90, 90] },
      { ...STAND, t: 0.65, trunk: -2, neck: 0, armN: [202, 92, 92], armF: [200, 90, 90] },
    ], highlight: ['trunk', 'upperArmN'], trace: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'face-pull', name: 'Bantla yüze çekiş (face pull)', cat: 'posture', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['romboid', 'omuz', 'trapez'], loads: { omuz: 1, ust_sirt: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 12, rest: 40, spr: 3.5 }, limits: { reps: [10, 15], sets: [2, 3] }, alt: ['scap-squeeze'],
    setup: 'Bandı yüz hizasında sabit bir noktaya bağla; iki elle tut, kollar önde uzanmış, bir adım geride dur.', steps: ['Kürek kemiklerini geri-aşağı topla.', 'Dirsekleri yukarıda ve dışarıda tutarak eller yüzün iki yanına gelecek şekilde çek.', 'Kontrollü şekilde kolları uzat.'], breath: 'Çekerken ver.', mistakes: ['Omuzları kaldırmak', 'Belden geriye yaslanmak', 'Dirsekleri düşürmek'], safety: ['Hafif bantla başla; omuz önünde batma olursa bırak.'], easier: ['scap-squeeze'], harder: [], notFor: ['Omuz sıkışma ağrısı atağı'],
    anim: { view: 'side', dur: 3.2, verified: true, kf: [
      { ...STAND, t: 0, armN: ik(196, 78, 1, 80), armF: ik(194, 80, 1, 80) }, { ...STAND, t: 0.4, armN: ik(166, 66, 1, 60), armF: ik(164, 68, 1, 60) }, { ...STAND, t: 0.55, armN: ik(166, 66, 1, 60), armF: ik(164, 68, 1, 60) },
    ], equip: [{ type: 'band', from: [314, 72], to: 'haN' }, { type: 'anchor', at: [314, 72] }], highlight: ['upperArmN', 'trunk'], trace: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },

  { id: 'dead-hang', name: 'Barfiks demirinde asılı kalma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'pull', muscles: ['onkol', 'sirt', 'omuz'], loads: { omuz: 1, bilek: 1 }, equipment: ['bar'], level: 1, intensity: 2, phases: ['main'],
    mode: 'time', dose: { sets: 3, dur: 15, rest: 45 }, limits: { dur: [10, 60], sets: [2, 4] }, alt: ['grip', 'band-w-pull'],
    setup: 'Barı omuz genişliğinde, avuçlar öne bakacak şekilde kavra. Bir sandalyeden kontrollü şekilde asıl; inerken de sandalyeyi kullan.', steps: ['Kollar düz, vücut gevşek asılı kalsın.', 'Omuzları kulaklara gömme: kürek kemiklerini hafifçe aşağı çekerek "aktif" asıl.', 'Süre bitince ayaklarını sandalyeye koyarak yavaşça in.'], breath: 'Sakin ve düzenli; nefesi tutma.', mistakes: ['Bardan atlayarak inmek', 'Omuzları tamamen gevşetip kulaklara gömmek', 'Bacaklarla sallanmak'], safety: ['Önce ayakların yere/sandalyeye hafif değdiği yarı asılı versiyonla başla.', 'Omuz veya boyunda batma, kola yayılan ağrı ya da uyuşmada hemen in.', 'Barın sağlam takıldığını kontrol et.'], easier: ['grip'], harder: ['negative-pullup'], notFor: ['Omuz çıkığı öyküsü', 'Kola yayılan boyun ağrısı'],
    anim: { view: 'side', dur: 4, verified: true, noFloor: true, kf: [pullKf(0, false), { ...pullKf(0.5, false), root: [156, 139], trunk: -6 }], equip: [{ type: 'bar', at: [152, 32] }], highlight: ['foreArmN', 'upperArmN'], contacts: [{ joint: 'wrN', x: 152, y: 32, tol: 1 }] } },
  { id: 'band-w-pull', name: 'Bantla W çekiş', cat: 'posture', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['sirt', 'romboid', 'trapez'], loads: { omuz: 1, ust_sirt: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 40, spr: 4 }, limits: { reps: [8, 15], sets: [2, 4] }, alt: ['wall-slide'],
    setup: 'Bandı iki elle omuz genişliğinden geniş tut, kollar başın üstünde "Y" şeklinde; bant hafif gergin.', steps: ['Bandı iki yana açarak gerginliği koru.', 'Dirsekleri aşağı ve geriye doğru indirip kürek kemiklerini sıkıştır; kollar "W" şeklini alır.', '1–2 sn tut, kontrollü şekilde yukarı dön.'], breath: 'İndirirken ver, kaldırırken al.', mistakes: ['Omuzları kaldırmak', 'Belden geriye yaslanmak', 'Başı öne uzatmak'], safety: ['Omuzda sıkışma/batma olursa kolları daha az kaldır.'], easier: ['wall-slide'], harder: [], notFor: ['Omuz sıkışma ağrısı atağı'],
    anim: W_ANIM(true) },
  { id: 'wall-slide', name: 'Duvarda kol kaydırma', cat: 'posture', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['romboid', 'trapez', 'omuz'], loads: { omuz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup', 'cooldown'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 30, spr: 4 }, limits: { reps: [8, 15], sets: [2, 4] },
    setup: 'Sırtını duvara yasla: kalça, sırt ve mümkünse başın arkası duvarda; dirsekler 90° bükülü, kollar "W" şeklinde duvarda.', steps: ['Kolları duvarla teması koruyarak yukarı "Y" şekline kaydır.', 'Belin duvardan kalkmasına izin verme.', 'Yavaşça "W" pozisyonuna dön, kürek kemiklerini aşağı sıkıştır.'], breath: 'Kaldırırken al, indirirken ver.', mistakes: ['Beli çukurlaştırmak', 'Omuzları kulağa kaldırmak', 'Ağrılı aralığa zorlamak'], safety: ['Kolların duvardan ayrıldığı noktada dur; zorlamak gerekmez.'], easier: ['scap-squeeze'], harder: ['band-w-pull'], notFor: [],
    anim: { ...W_ANIM(false), kf: [W_ANIM(false).kf[1], { ...W_ANIM(false).kf[0], t: 0.42 }, { ...W_ANIM(false).kf[0], t: 0.55 }].map((k, i) => ({ ...k, t: [0, 0.42, 0.55][i] })) } },
  { id: 'prone-raise', name: 'Yüzüstü göğüs-kol kaldırma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'posture', muscles: ['bel', 'sirt', 'trapez'], loads: { bel: 1, boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 8, rest: 40, spr: 5 }, limits: { reps: [6, 15], sets: [2, 4] },
    setup: 'Yüzüstü uzan, kollar başın önünde uzanmış, alın yerde ya da küçük bir havlu üstünde.', steps: ['Karnı hafifçe sık, kalçayı sık.', 'Kolları ve göğsü yerden birkaç santim kaldır; bakış yerde, boyun uzun.', '2 sn tut, yavaşça bırak.'], breath: 'Kaldırırken ver, inerken al.', mistakes: ['Başı geriye atmak', 'Yüksek kaldırmaya çalışmak', 'Bacakları savurmak'], safety: ['Küçük hareket yeterli; bel veya boyunda ağrı artarsa yüksekliği azalt.'], easier: ['bird-dog'], harder: [], notFor: ['Akut bel ağrısı'],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...PRONE, t: 0 }, { ...PRONE, t: 0.38, trunk: 84, neck: 82, armN: [80, 80, 80], armF: [80, 80, 80] }, { ...PRONE, t: 0.6, trunk: 84, neck: 82, armN: [80, 80, 80], armF: [80, 80, 80] }],
      highlight: ['trunk'], trace: ['wrN'], contacts: [{ joint: 'hip', y: 212 }, { joint: 'anN', y: 212 }] } },
  { id: 'band-chest-press', name: 'Bantla göğüs itiş', cat: 'strength', audience: ['YHC', 'YC'], focus: 'push', muscles: ['gogus', 'triceps', 'omuz'], loads: { omuz: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 45, spr: 3 }, limits: { reps: [8, 15], sets: [2, 4] }, alt: ['wall-pushup'],
    setup: 'Bandı göğüs hizasında arkandaki sabit bir noktaya bağla; uçları tutarak bir adım öne çık, eller göğsün yanında.', steps: ['Karnı sık, gövde dik.', 'Elleri öne doğru, göğüs hizasında itip kolları neredeyse düzleştir.', 'Kontrollü şekilde göğse geri getir.'], breath: 'İterken ver, geri gelirken al.', mistakes: ['Omuzları kaldırmak', 'Belden öne eğilmek', 'Dirsekleri kilitlemek'], safety: ['Omuz önünde ağrı olursa hareket aralığını küçült.'], easier: ['wall-pushup'], harder: ['knee-pushup'], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [
      { ...STAND, t: 0, root: [150, 138], armN: ik(160, 112, -1, 90), armF: ik(158, 114, -1, 90) }, { ...STAND, t: 0.4, root: [150, 138], armN: ik(198, 106, -1, 90), armF: ik(196, 108, -1, 90) }, { ...STAND, t: 0.5, root: [150, 138], armN: ik(198, 106, -1, 90), armF: ik(196, 108, -1, 90) },
    ], equip: [{ type: 'band', from: [6, 104], to: 'haN' }, { type: 'anchor', at: [6, 104] }], highlight: ['upperArmN', 'foreArmN'], angles: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'band-curl', name: 'Bantla biceps curl', cat: 'strength', audience: ['YHC', 'YC'], focus: 'arms', muscles: ['biceps', 'onkol'], loads: { dirsek: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 40, spr: 3.5 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Bandın ortasına iki ayakla bas, uçlarını tut; kollar yanlarda, avuçlar öne.', steps: ['Dirsekleri gövdenin yanında sabit tut.', 'Elleri omuza doğru kaldır.', 'Bandın çekişine karşı yavaşça indir.'], breath: 'Kaldırırken ver.', mistakes: ['Gövdeyi sallamak', 'Dirsekleri öne almak'], safety: ['Bandın ayağın altından kaymayacağından emin ol.'], easier: [], harder: ['biceps-curl'], notFor: [],
    anim: { ...CURL, equip: [{ type: 'band', from: [154, 222], to: 'haN' }] } },

  // ---- Kulunç / boyun gevşetme ----
  { id: 'upper-trap-stretch', name: 'Üst trapez (kulunç) esnetme', cat: 'stretch', audience: ['YHC', 'YC'], focus: 'release', muscles: ['trapez', 'boyun'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'cooldown'], perSide: true,
    mode: 'time', dose: { sets: 2, dur: 30, rest: 10 }, limits: { dur: [20, 45], sets: [2, 3] },
    setup: 'Dik otur; esneyecek taraftaki eli sandalyenin altından tut ya da kalçanın yanına sabitle.', steps: ['Başını yavaşça karşı omza doğru eğ.', 'İstersen diğer elini başının üstüne koy, yalnızca elin ağırlığı kadar destek ver (çekme).', 'Omuzdan boyuna uzanan hattaki hafif gerilmede 30 sn bekle; diğer taraf.'], breath: 'Uzun ve yavaş nefes ver; her nefes verişte omzu biraz daha aşağı bırak.', mistakes: ['Başı elle çekmek', 'Omzu yukarı kaldırmak', 'Ağrı noktasına kadar zorlamak'], safety: ['Yalnızca hafif gerilme; uyuşma, karıncalanma veya kola yayılan ağrıda dur.'], easier: ['neck-tilt'], harder: [], notFor: ['Kola yayılan boyun ağrısı'],
    anim: { view: 'front', dur: 8, verified: true, kf: [{ ...FRONT, t: 0 }, { ...FRONT, t: 0.25, neck: -32, armF: [166, 178, 178] }, { ...FRONT, t: 0.85, neck: -32, armF: [166, 178, 178] }], highlight: ['neckSeg'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'neck-flexion-stretch', name: 'Boyun arkası esnetme (çene göğse)', cat: 'stretch', audience: ['YHC', 'YC'], focus: 'release', muscles: ['boyun', 'trapez'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'cooldown'],
    mode: 'time', dose: { sets: 2, dur: 30, rest: 10 }, limits: { dur: [20, 45], sets: [1, 3] },
    setup: 'Dik otur veya ayakta dur, omuzlar gevşek ve aşağıda.', steps: ['Çeneni yavaşça göğsüne doğru indir.', 'Ensede ve kürek kemikleri arasında hafif gerilme hissedince bekle.', 'Yavaşça başını dik konuma getir.'], breath: 'Yavaş, derin nefes; her verişte omuzları bırak.', mistakes: ['Sırtı kamburlaştırmak', 'Başı elle bastırmak'], safety: ['Baş dönmesi veya kola yayılan ağrıda dur.'], easier: ['chin-tuck'], harder: [], notFor: ['Kola yayılan boyun ağrısı'],
    anim: { view: 'side', dur: 7, verified: true, kf: [{ ...STAND, t: 0 }, { ...STAND, t: 0.25, neck: 38, pitch: 14 }, { ...STAND, t: 0.85, neck: 38, pitch: 14 }], highlight: ['neckSeg', 'trunk'], contacts: [{ joint: 'anN', y: 220 }] } },
  // ---- Diz ödemi ve diz çevresi ----
  { id: 'ankle-pumps', name: 'Ayak bileği pompası (bacak yüksekte)', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['baldir'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main', 'cooldown'],
    mode: 'reps', dose: { sets: 3, reps: 25, rest: 15, spr: 1.5 }, limits: { reps: [20, 40], sets: [2, 4] },
    setup: 'Sırt üstü uzan, baldırlarının altına yastık koyarak bacaklarını kalp seviyesinin biraz üstüne kaldır.', steps: ['Ayak uçlarını kendine doğru çek.', 'Sonra ayak uçlarını ileri doğru uzat (pompa hareketi).', 'Ritmik ve tam hareket açıklığında devam et.'], breath: 'Doğal ve rahat.', mistakes: ['Yalnızca parmakları oynatmak', 'Çok hızlı yapmak'], safety: ['Baldırda ani, tek taraflı şişlik ve ağrı varsa egzersizi bırak ve hekime başvur.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 2.2, verified: true, kf: [{ ...SUPINE, t: 0, legN: [84, 84, -10], legF: [84, 84, -10] }, { ...SUPINE, t: 0.5, legN: [84, 84, 120], legF: [84, 84, 120] }], highlight: ['shinN'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'heel-slides', name: 'Topuk kaydırma', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['on_bacak', 'arka_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'], perSide: true,
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 20, spr: 4 }, limits: { reps: [8, 15], sets: [2, 4] },
    setup: 'Sırt üstü uzan, bacaklar düz. Topuğun kolay kayması için altına havlu koyabilirsin.', steps: ['Topuğunu yerde kaydırarak kalçana doğru çek, dizin bükülsün.', 'Rahat bükülebildiğin noktada 2 sn bekle.', 'Yavaşça bacağını düzleştir; diğer taraf.'], breath: 'Çekerken ver, uzatırken al.', mistakes: ['Ağrılı noktaya zorlamak', 'Beli kaldırmak'], safety: ['Dizde batma veya şişlikte belirgin artış olursa aralığı küçült.'], easier: ['ankle-pumps'], harder: ['straight-leg-raise'], notFor: ['Diz ameliyatı sonrası, hekim izni olmadan'],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...SUPINE, t: 0, legN: { ik: [206, 214], bend: 1, end: 0 }, legF: [90, 90, 0] }, { ...SUPINE, t: 0.4, legN: { ik: [160, 216], bend: 1, end: 80 }, legF: [90, 90, 0] }, { ...SUPINE, t: 0.55, legN: { ik: [160, 216], bend: 1, end: 80 }, legF: [90, 90, 0] }], highlight: ['thighN', 'shinN'], angles: ['knN'], trace: ['anN'], contacts: [{ joint: 'anN', y: 215, tol: 2 }] } },
  { id: 'straight-leg-raise', name: 'Düz bacak kaldırma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['on_bacak', 'core'], loads: { bel: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'], perSide: true,
    mode: 'reps', dose: { sets: 2, reps: 8, rest: 30, spr: 4 }, limits: { reps: [6, 15], sets: [2, 3] },
    setup: 'Sırt üstü; bir diz bükülü ayak yerde, diğer bacak düz.', steps: ['Düz bacağın ön uyluk kasını sık, dizini kilitle.', 'Bacağı diğer dizin hizasına kadar yavaşça kaldır.', '2 sn tut, yavaşça indir; diğer taraf.'], breath: 'Kaldırırken ver.', mistakes: ['Dizi bükmek', 'Beli yerden kaldırmak', 'Bacağı düşürür gibi indirmek'], safety: ['Bel ağrısında bükülü bacak tarafını değiştirme, hareketi küçült.'], easier: ['heel-slides'], harder: ['half-squat'], notFor: [],
    anim: { view: 'side', dur: 3.6, verified: true, kf: [{ ...SUPINE, t: 0, legN: [90, 90, 0], legF: { ik: [161, 218], bend: 1, end: 100 } }, { ...SUPINE, t: 0.4, legN: [62, 62, 0], legF: { ik: [161, 218], bend: 1, end: 100 } }, { ...SUPINE, t: 0.55, legN: [62, 62, 0], legF: { ik: [161, 218], bend: 1, end: 100 } }], highlight: ['thighN'], trace: ['anN'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'legs-up', name: 'Bacakları yükseltme (duvara uzatma)', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['baldir', 'arka_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['cooldown', 'main'],
    mode: 'time', dose: { sets: 1, dur: 120, rest: 0 }, limits: { dur: [60, 300], sets: [1, 1] },
    setup: 'Kalçanı duvara yaklaştırıp sırt üstü uzan, bacaklarını duvara uzat (ya da baldırlarını bir sandalyenin üstüne koy).', steps: ['Bacaklar kalp seviyesinin üstünde, dizler hafif bükülü ve rahat.', 'Arada ayak bileklerini yavaşça pompala.', 'Süre bitince bacakları yana çevirerek yavaşça kalk.'], breath: 'Yavaş, derin nefes.', mistakes: ['Dizleri kilitlemek', 'Hızlı kalkmak'], safety: ['Kalkarken baş dönmesi olabilir; önce yan dön, sonra otur.', 'Nefes darlığı olursa bırak.'], easier: [], harder: [], notFor: ['Kalp yetmezliği, glokom veya hekimin baş aşağı pozisyonu yasakladığı durumlar'],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...SUPINE, t: 0, legN: [14, 14, 0], legF: [14, 14, 0] }, { ...SUPINE, t: 0.5, legN: [14, 14, -45], legF: [14, 14, -45] }], equip: [{ type: 'wall', x: 146 }], highlight: ['shinN'], contacts: [{ joint: 'neck', y: 212 }] } },

  // ---- Çeşitlilik: sandalye, menteşe, kol, kalça ----
  { id: 'seated-knee-ext', name: 'Sandalyede diz uzatma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['on_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'], perSide: true,
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 30, spr: 4 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Sandalyeye dik otur, sırt dayalı, ayaklar yerde; elleri oturağın kenarına koy.', steps: ['Bir dizini yavaşça düzleştirerek ayağını öne-yukarı kaldır, ayak ucu sana dönük.', 'Ön uyluğu sıkarak 2 sn tut.', 'Yavaşça indir; diğer taraf.'], breath: 'Kaldırırken ver.', mistakes: ['Hızla sallamak', 'Geriye yaslanıp kalçayı kaydırmak'], safety: ['Dizde batma olursa hareketi yarıda tut.'], easier: ['heel-slides'], harder: ['straight-leg-raise'], notFor: [],
    anim: { view: 'side', dur: 3.4, verified: true, kf: [{ ...SEAT, t: 0 }, { ...SEAT, t: 0.38, legN: [90, 95, 0] }, { ...SEAT, t: 0.55, legN: [90, 95, 0] }], equip: [CHAIR], highlight: ['thighN'], angles: ['knN'], trace: ['anN'], contacts: [{ joint: 'anF', y: 218 }] } },
  { id: 'chair-thoracic-ext', name: 'Sandalyede göğüs açma', cat: 'stretch', audience: ['YHC', 'YC'], focus: 'release', muscles: ['sirt', 'gogus', 'trapez'], loads: { ust_sirt: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'cooldown', 'warmup'],
    mode: 'reps', dose: { sets: 2, reps: 8, rest: 20, spr: 5 }, limits: { reps: [6, 12], sets: [1, 3] },
    setup: 'Sırtı alçak bir sandalyeye otur; ellerini başının arkasında birleştir, dirsekler önde.', steps: ['Dirsekleri yanlara açarak göğsü tavana doğru kaldır; üst sırt sandalye sırtının üzerinden hafifçe geriye esner.', 'Bel yerine kürek kemikleri hizasından açıl.', 'Yavaşça başlangıca dön.'], breath: 'Açılırken al, dönerken ver.', mistakes: ['Belden geriye kırılmak', 'Başı elle çekmek', 'Boynu geriye atmak'], safety: ['Baş dönmesi veya boyunda ağrıda hareketi küçült.'], easier: ['cat-cow'], harder: [], notFor: [],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...SEAT, t: 0, armN: ik(140, 96, -1, -30), armF: ik(138, 96, -1, -30) }, { ...SEAT, t: 0.4, trunk: -12, neck: -18, armN: ik(116, 92, -1, -40), armF: ik(114, 92, -1, -40) }, { ...SEAT, t: 0.6, trunk: -12, neck: -18, armN: ik(116, 92, -1, -40), armF: ik(114, 92, -1, -40) }], equip: [CHAIR], highlight: ['trunk'], trace: ['head'], contacts: [{ joint: 'hip', y: 176 }] } },
  { id: 'good-morning', name: 'Kalçadan menteşe (good morning)', cat: 'strength', audience: ['YHC', 'YC'], focus: 'legs', muscles: ['arka_bacak', 'kalca', 'bel'], loads: { bel: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 40, spr: 4 }, limits: { reps: [8, 15], sets: [2, 3] },
    setup: 'Ayaklar kalça genişliğinde, dizler hafif bükülü, kollar göğüste çapraz.', steps: ['Sırtı düz tutarak kalçayı geriye it; gövde öne eğilir.', 'Arka bacakta gerilme hissedince (gövde ~45–60°) dur.', 'Kalçayı öne iterek dik konuma gel.'], breath: 'İnerken al, kalkarken ver.', mistakes: ['Sırtı yuvarlamak', 'Dizleri fazla bükmek (squat\'a dönmek)', 'Başı kaldırmak'], safety: ['Bel ağrısında açıyı küçült.'], easier: [], harder: ['db-row'], notFor: ['Akut bel ağrısı'],
    anim: { view: 'side', dur: 3.6, verified: true, kf: [{ ...STAND, t: 0, armN: [165, 20, 20], armF: [162, 18, 18] }, { ...STAND, t: 0.42, root: [128, 140], trunk: 55, neck: 62, armN: [220, 75, 75], armF: [217, 73, 73] }, { ...STAND, t: 0.55, root: [128, 140], trunk: 55, neck: 62, armN: [220, 75, 75], armF: [217, 73, 73] }], highlight: ['thighN', 'hip'], angles: ['hip'], trace: ['neck'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'hammer-curl', name: 'Çekiç curl (dumbbell)', cat: 'strength', audience: ['YHC', 'YC'], focus: 'arms', muscles: ['biceps', 'onkol'], loads: { dirsek: 1, bilek: 1 }, equipment: ['dumbbell'], level: 1, intensity: 1, phases: ['main'], weighted: true,
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 45, spr: 3.5 }, limits: { reps: [8, 15], sets: [2, 4] }, alt: ['band-curl'],
    setup: 'Ayakta, dumbbell\'lar yanlarda, avuç içleri birbirine bakıyor (çekiç tutuşu).', steps: ['Dirsekleri sabit tutarak dumbbell\'ı omuza doğru kaldır; tutuş çekiç gibi kalsın.', 'Üstte kısa dur.', 'Yavaşça indir.'], breath: 'Kaldırırken ver.', mistakes: ['Bileği bükmek', 'Gövdeyi sallamak'], safety: ['Ön kol/dirsek ağrısında ağırlığı azalt.'], easier: ['band-curl'], harder: [], notFor: [],
    anim: { ...CURL, equip: [{ type: 'dumbbell', at: 'wrN' }] } },
  { id: 'band-triceps', name: 'Bantla triceps itiş', cat: 'strength', audience: ['YHC', 'YC'], focus: 'arms', muscles: ['triceps'], loads: { dirsek: 1 }, equipment: ['band'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 40, spr: 3 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Bandı yüksekte (kapı üstü) sabitle; uçları tut, dirsekler gövdenin yanında ve bükülü.', steps: ['Dirsekleri sabit tutarak elleri aşağı doğru it, kollar düzleşsin.', '1 sn tut.', 'Kontrollü şekilde dirsekleri bük.'], breath: 'İterken ver.', mistakes: ['Dirsekleri öne-arkaya oynatmak', 'Omuzları kaldırmak'], safety: ['Bandın sağlam sabitlendiğinden emin ol.'], easier: ['wall-pushup'], harder: [], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [{ ...STAND, t: 0, armN: [176, 40, 40], armF: [174, 38, 38] }, { ...STAND, t: 0.4, armN: [176, 176, 176], armF: [174, 174, 174] }, { ...STAND, t: 0.5, armN: [176, 176, 176], armF: [174, 174, 174] }], equip: [{ type: 'band', from: [200, 30], to: 'haN' }, { type: 'anchor', at: [200, 30] }], highlight: ['upperArmN'], angles: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'hip-extension', name: 'Ayakta geriye bacak açma', cat: 'strength', audience: ['YHC', 'YC'], focus: 'legs', muscles: ['kalca', 'arka_bacak'], loads: { kalca: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'], perSide: true,
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 30, spr: 3 }, limits: { reps: [8, 15], sets: [2, 3] },
    setup: 'Ellerini önündeki duvara veya sandalye sırtına koy; dik dur.', steps: ['Karnı sık, beli çukurlaştırmadan bir bacağı düz şekilde geriye uzat.', 'Kalçayı sıkarak 1 sn tut.', 'Yavaşça indir; diğer taraf.'], breath: 'Uzatırken ver.', mistakes: ['Beli çukurlaştırmak', 'Gövdeyi öne düşürmek', 'Bacağı savurmak'], safety: ['Bel ağrısında bacağı daha az kaldır.'], easier: ['glute-bridge'], harder: [], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [{ ...STAND, t: 0, trunk: 6, armN: ik(206, 98, -1, 0), armF: ik(206, 100, -1, 0) }, { ...STAND, t: 0.38, trunk: 10, armN: ik(206, 98, -1, 0), armF: ik(206, 100, -1, 0), legN: { ik: [122, 214], bend: 1, end: 110 } }, { ...STAND, t: 0.52, trunk: 10, armN: ik(206, 98, -1, 0), armF: ik(206, 100, -1, 0), legN: { ik: [122, 214], bend: 1, end: 110 } }], equip: [{ type: 'wall', x: 210 }], highlight: ['thighN', 'hip'], trace: ['anN'], contacts: [{ joint: 'anF', y: 220 }, { joint: 'wrN', x: 206 }] } },

  // ---- Boyun/sırt rahatlatma (ek) ----
  { id: 'neck-rotation', name: 'Boyun sağa-sola döndürme', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'release', muscles: ['boyun', 'trapez'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main', 'cooldown'],
    mode: 'reps', dose: { sets: 2, reps: 8, rest: 15, spr: 6 }, limits: { reps: [6, 12], sets: [1, 3] },
    setup: 'Dik otur, omuzlar gevşek ve aşağıda, çene hafif içeride.', steps: ['Başını yavaşça sağa çevir, omzunun üzerinden bak; 2 sn bekle.', 'Ortaya dön, sonra sola.', 'Ağrısız aralıkta, her seferinde biraz daha rahat dönmeye çalış.'], breath: 'Dönerken ver, ortada al.', mistakes: ['Omuzları da döndürmek', 'Hızlı ve kesik yapmak', 'Başı öne eğmek'], safety: ['Baş dönmesi, uyuşma veya kola yayılan ağrıda dur.'], easier: ['neck-tilt'], harder: [], notFor: ['Kola yayılan boyun ağrısı'],
    anim: { view: 'front', dur: 6, verified: true, kf: [{ ...FRONT, t: 0 }, { ...FRONT, t: 0.2, yaw: -1 }, { ...FRONT, t: 0.35, yaw: -1 }, { ...FRONT, t: 0.5 }, { ...FRONT, t: 0.7, yaw: 1 }, { ...FRONT, t: 0.85, yaw: 1 }], highlight: ['neckSeg'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'levator-stretch', name: 'Kulunç çapraz esnetme (koltuk altına bakış)', cat: 'stretch', audience: ['YHC', 'YC'], focus: 'release', muscles: ['trapez', 'boyun'], loads: { boyun: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'cooldown'], perSide: true,
    mode: 'time', dose: { sets: 2, dur: 30, rest: 10 }, limits: { dur: [20, 45], sets: [1, 3] },
    setup: 'Dik otur; esneyecek taraftaki eli oturağın altından tut.', steps: ['Başını karşı tarafa yaklaşık 45° çevir.', 'Burnunu karşı koltuk altına doğru indir; kürek kemiğinin üst köşesinde gerilme hisset.', '30 sn bekle, yavaşça dön; diğer taraf.'], breath: 'Uzun nefes ver, omzu aşağı bırak.', mistakes: ['Başı elle çekmek', 'Omzu kaldırmak'], safety: ['Yalnızca hafif gerilme; uyuşma veya yayılan ağrıda dur.'], easier: ['upper-trap-stretch'], harder: [], notFor: ['Kola yayılan boyun ağrısı'],
    anim: { view: 'front', dur: 8, verified: true, kf: [{ ...FRONT, t: 0 }, { ...FRONT, t: 0.25, neck: -20, pitch: 0, yaw: -0.8, armF: [166, 178, 178] }, { ...FRONT, t: 0.85, neck: -20, yaw: -0.8, armF: [166, 178, 178] }], highlight: ['neckSeg'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'seated-cat-cow', name: 'Sandalyede kedi-inek', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'release', muscles: ['sirt', 'bel', 'boyun'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main', 'cooldown'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 15, spr: 5 }, limits: { reps: [8, 15], sets: [1, 3] },
    setup: 'Sandalyenin ön yarısına otur, eller dizlerde, ayaklar yerde.', steps: ['Nefes alırken göğsü öne aç, kürek kemiklerini geri al, bakışı hafif yukarı al.', 'Nefes verirken sırtını yuvarla, çeneni göğse yaklaştır.', 'Gün içinde masa başında da yapabilirsin.'], breath: 'Açılırken al, yuvarlanırken ver.', mistakes: ['Hareketi yalnızca boyundan yapmak', 'Hızlı yapmak'], safety: ['Ağrısız aralıkta kal.'], easier: [], harder: ['cat-cow'], notFor: [],
    anim: { view: 'side', dur: 6, verified: true, kf: [{ ...SEAT, t: 0, armN: ik(152, 170, -1, 90), armF: ik(150, 170, -1, 90) }, { ...SEAT, t: 0.3, trunk: 4, spine: -4, neck: -8, armN: ik(152, 170, -1, 90), armF: ik(150, 170, -1, 90) }, { ...SEAT, t: 0.45, trunk: 4, spine: -4, neck: -8, armN: ik(152, 170, -1, 90), armF: ik(150, 170, -1, 90) }, { ...SEAT, t: 0.75, trunk: 14, spine: 8, neck: 60, armN: ik(152, 170, -1, 90), armF: ik(150, 170, -1, 90) }, { ...SEAT, t: 0.9, trunk: 14, spine: 8, neck: 60, armN: ik(152, 170, -1, 90), armF: ik(150, 170, -1, 90) }], equip: [CHAIR], highlight: ['trunk'], contacts: [{ joint: 'hip', y: 176 }] } },
  { id: 'knee-to-chest', name: 'Dizleri göğse çekme', cat: 'stretch', audience: ['YHC', 'YC'], focus: 'release', muscles: ['bel', 'kalca'], loads: { diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['cooldown', 'main', 'warmup'],
    mode: 'time', dose: { sets: 2, dur: 30, rest: 10 }, limits: { dur: [20, 60], sets: [1, 3] },
    setup: 'Sırt üstü uzan, dizler bükülü, ayaklar yerde.', steps: ['İki dizini göğsüne doğru çek, ellerinle dizlerinin altından tut.', 'Belin yere yayılsın, omuzlar gevşek; hafifçe sağa-sola sallanabilirsin.', '30 sn bekle, ayakları tek tek yere bırak.'], breath: 'Uzun ve yavaş nefes ver.', mistakes: ['Başı kaldırmak', 'Dizlere bastırarak zorlamak'], safety: ['Diz bükmek dizini rahatsız ederse uyluğun arkasından tut ya da tek bacakla yap.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 6, verified: true, kf: [{ ...SUPINE, ...HOOK_LEGS, t: 0 }, { ...SUPINE, t: 0.3, legN: { ik: [128, 178], bend: 1, end: 60 }, legF: { ik: [124, 178], bend: 1, end: 60 }, armN: ik(96, 186, 1, 40), armF: ik(94, 186, 1, 40) }, { ...SUPINE, t: 0.8, legN: { ik: [128, 178], bend: 1, end: 60 }, legF: { ik: [124, 178], bend: 1, end: 60 }, armN: ik(96, 186, 1, 40), armF: ik(94, 186, 1, 40) }].map((k, i) => (i === 0 ? { ...k, armN: ik(118, 212, 1, 90), armF: ik(116, 212, 1, 90) } : k)), highlight: ['trunk', 'hip'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'pelvic-tilt', name: 'Pelvik tilt (beli yere bastırma)', cat: 'pilates', audience: ['YHC', 'YC'], focus: 'release', muscles: ['core', 'bel'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main', 'cooldown'],
    mode: 'reps', dose: { sets: 2, reps: 12, rest: 15, spr: 4 }, limits: { reps: [10, 20], sets: [1, 3] },
    setup: 'Sırt üstü, dizler bükülü, ayaklar yerde, kollar yanlarda.', steps: ['Karnını hafifçe sıkıp belini yere bastır; leğen kemiği hafifçe yukarı döner.', '3 sn tut.', 'Bırak, belin doğal kavsine dönsün.'], breath: 'Bastırırken ver.', mistakes: ['Kalçayı yerden kaldırmak', 'Nefesi tutmak'], safety: ['Küçük ve ağrısız bir hareket olmalı.'], easier: [], harder: ['glute-bridge'], notFor: [],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...SUPINE, ...HOOK_LEGS, t: 0, spine: -3 }, { ...SUPINE, ...HOOK_LEGS, t: 0.35, spine: 2.5, trunk: -92 }, { ...SUPINE, ...HOOK_LEGS, t: 0.6, spine: 2.5, trunk: -92 }], highlight: ['trunk', 'hip'], contacts: [{ joint: 'neck', y: 212 }] } },
  // ---- Diz ödemi / diz çevresi (ek) ----
  { id: 'seated-ankle-pumps', name: 'Oturarak ayak bileği pompası', cat: 'mobility', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['baldir'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main', 'cooldown'],
    mode: 'reps', dose: { sets: 3, reps: 25, rest: 10, spr: 1.5 }, limits: { reps: [20, 40], sets: [2, 4] },
    setup: 'Sandalyede otur, bir bacağını önündeki tabureye veya ikinci sandalyeye uzat; mümkünse diz kalça hizasında.', steps: ['Ayak ucunu kendine çek, sonra ileri uzat.', 'Ritmik ve tam açıklıkta devam et; iki ayak birlikte de olabilir.', 'Gün içinde uzun oturmalarda saatte bir tekrarla.'], breath: 'Doğal.', mistakes: ['Yalnızca parmakları oynatmak'], safety: ['Baldırda ani, tek taraflı ağrılı şişlikte bırak ve hekime başvur.'], easier: [], harder: ['ankle-pumps'], notFor: [],
    anim: { view: 'side', dur: 1.8, verified: true, kf: [{ ...SEAT, t: 0, legN: [90, 100, -20] }, { ...SEAT, t: 0.5, legN: [90, 100, 120] }], equip: [CHAIR], highlight: ['shinN'], contacts: [{ joint: 'anF', y: 218 }] } },
  { id: 'quad-sets', name: 'Uyluk sıkma (dizin arkasını yere bastırma)', cat: 'strength', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['on_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main', 'warmup'], perSide: true,
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 15, spr: 6 }, limits: { reps: [8, 15], sets: [2, 4] },
    setup: 'Sırt üstü ya da sırt destekli otur; bacak düz, dizin altına küçük katlanmış havlu koy.', steps: ['Ön uyluğu sıkarak dizin arkasıyla havluyu yere bastır; ayak ucu sana dönük.', '5 sn tut.', 'Gevşet; diğer bacak.'], breath: 'Sıkarken nefes ver, nefesi tutma.', mistakes: ['Kalçayı kaldırmak', 'Nefesi tutmak'], safety: ['Diz ağrısında sıkma gücünü azalt.'], easier: [], harder: ['straight-leg-raise'], notFor: [],
    anim: { view: 'side', dur: 6, verified: true, kf: [{ ...SUPINE, t: 0, legN: [88, 94, 10], legF: { ik: [161, 218], bend: 1, end: 100 } }, { ...SUPINE, t: 0.2, legN: [90, 90, -10], legF: { ik: [161, 218], bend: 1, end: 100 } }, { ...SUPINE, t: 0.8, legN: [90, 90, -10], legF: { ik: [161, 218], bend: 1, end: 100 } }], highlight: ['thighN'], angles: ['knN'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'short-arc-quad', name: 'Rulo üstünde diz düzleştirme', cat: 'strength', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['on_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'], perSide: true,
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 20, spr: 4 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Sırt üstü uzan; dizinin altına rulo yapılmış havlu ya da yastık koy (diz hafif bükülü).', steps: ['Dizin ruloda kalırken topuğunu kaldırarak bacağını düzleştir.', 'Uyluğu sıkarak 3 sn tut.', 'Yavaşça indir; diğer taraf.'], breath: 'Kaldırırken ver.', mistakes: ['Dizi ruludan kaldırmak', 'Hızlı indirmek'], safety: ['Dizde batma olursa rulo yüksekliğini azalt.'], easier: ['quad-sets'], harder: ['straight-leg-raise'], notFor: [],
    anim: { view: 'side', dur: 4, verified: true, kf: [{ ...SUPINE, t: 0, legN: { ik: [200, 214], bend: 1, end: 20 }, legF: [90, 90, 0] }, { ...SUPINE, t: 0.35, legN: { ik: [206, 203], bend: 1, end: -5 }, legF: [90, 90, 0] }, { ...SUPINE, t: 0.6, legN: { ik: [206, 203], bend: 1, end: -5 }, legF: [90, 90, 0] }], equip: [{ type: 'roll', at: [164, 210] }], highlight: ['thighN'], angles: ['knN'], contacts: [{ joint: 'neck', y: 212 }] } },
  { id: 'standing-ham-curl', name: 'Ayakta diz bükme', cat: 'strength', audience: ['YHC', 'YC'], focus: 'knee', muscles: ['arka_bacak'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'], perSide: true,
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 20, spr: 3 }, limits: { reps: [10, 20], sets: [2, 4] },
    setup: 'Ellerini önündeki duvara ya da sandalye sırtına koy, dik dur.', steps: ['Dizlerin yan yana kalsın; bir topuğunu kalçana doğru kaldır.', '1 sn tut.', 'Yavaşça indir; diğer taraf.'], breath: 'Kaldırırken ver.', mistakes: ['Dizi öne kaçırmak', 'Beli çukurlaştırmak'], safety: ['Dizde ağrıda aralığı küçült.'], easier: ['heel-slides'], harder: [], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [{ ...STAND, t: 0, trunk: 4, armN: ik(206, 100, -1, 0), armF: ik(206, 102, -1, 0) }, { ...STAND, t: 0.38, trunk: 4, armN: ik(206, 100, -1, 0), armF: ik(206, 102, -1, 0), legN: { ik: [120, 174], bend: 1, end: 200 } }, { ...STAND, t: 0.5, trunk: 4, armN: ik(206, 100, -1, 0), armF: ik(206, 102, -1, 0), legN: { ik: [120, 174], bend: 1, end: 200 } }], equip: [{ type: 'wall', x: 210 }], highlight: ['thighN'], angles: ['knN'], trace: ['anN'], contacts: [{ joint: 'anF', y: 220 }] } },

  // ================= YC: kuvvet ve core =================
  { id: 'squat', name: 'Squat (vücut ağırlığı)', cat: 'strength', audience: ['YC'], focus: 'legs', muscles: ['on_bacak', 'kalca', 'arka_bacak'], loads: { diz: 2, kalca: 1 }, equipment: ['bodyweight'], level: 1, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 60, spr: 3.4 }, limits: { reps: [8, 20], sets: [2, 4] },
    setup: 'Ayaklar omuz genişliğinde, ayak uçları hafif dışa.', steps: ['Kalçayı geri iterek otur; dizler ayak uçları yönünde.', 'Uyluk yere paralel olana kadar in, gövde dik ve nötr.', 'Topuklardan iterek kalk.'], breath: 'İnerken al, kalkarken ver.', mistakes: ['Topukları kaldırmak', 'Dizlerin içe çökmesi', 'Belin yuvarlanması'], safety: ['Diz ağrısında derinliği azalt.'], easier: ['half-squat'], harder: [], notFor: ['Akut diz yaralanması'],
    anim: squatAnim({ root: [110, 176], trunk: 45, neck: 35, armN: [95, 95, 95], armF: [93, 93, 93] }) },
  { id: 'pushup', name: 'Şınav', cat: 'strength', audience: ['YC'], focus: 'push', muscles: ['gogus', 'triceps', 'omuz', 'core'], loads: { omuz: 2, bilek: 2, dirsek: 1 }, equipment: ['bodyweight'], level: 2, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 8, rest: 75, spr: 3 }, limits: { reps: [5, 25], sets: [2, 5] },
    setup: 'Eller omuz genişliğinden biraz geniş, vücut baştan topuğa düz çizgi.', steps: ['Karnı ve kalçayı sık.', 'Dirsekler gövdeye ~45° açıyla bükülerek göğsü yere yaklaştır.', 'Gövde düz kalarak it ve kollar düzleşsin.'], breath: 'İnerken al, iterken ver.', mistakes: ['Kalçanın düşmesi veya kalkması', 'Dirsekleri 90° yana açmak', 'Başı öne düşürmek'], safety: ['Bilek ağrısında yumruk üstünde ya da şınav tutacağıyla yap.'], easier: ['knee-pushup'], harder: [], notFor: ['Akut omuz veya bilek yaralanması'],
    anim: pushAnim },
  { id: 'knee-pushup', name: 'Diz üstü şınav', cat: 'strength', audience: ['YC', 'YHC'], focus: 'push', muscles: ['gogus', 'triceps', 'omuz'], loads: { omuz: 1, bilek: 2 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 8, rest: 60, spr: 3 }, limits: { reps: [5, 20], sets: [2, 4] },
    setup: 'Dizler yerde, eller omuz altında; diz-kalça-omuz düz çizgi.', steps: ['Gövde düz, göğsü yere yaklaştır.', 'İterek kalk.'], breath: 'İnerken al, iterken ver.', mistakes: ['Kalçayı kırmak', 'Başı düşürmek'], safety: ['Dizin altına minder koy.'], easier: ['wall-pushup'], harder: ['pushup'], notFor: [],
    anim: { view: 'side', dur: 3, verified: true, kf: [
      { t: 0, root: [0, 0], anchor: { joint: 'knN', at: [95, 218] }, trunk: 56.8, neck: 60, legN: [236.8, -80, -150], legF: [236.8, -80, -150], armN: ik(175, 220, -1, 90), armF: ik(171, 220, -1, 90) },
      { t: 0.45, root: [0, 0], anchor: { joint: 'knN', at: [95, 218] }, trunk: 74.1, neck: 77, legN: [254.1, -80, -150], legF: [254.1, -80, -150], armN: ik(175, 220, -1, 90), armF: ik(171, 220, -1, 90) },
      { t: 0.55, root: [0, 0], anchor: { joint: 'knN', at: [95, 218] }, trunk: 74.1, neck: 77, legN: [254.1, -80, -150], legF: [254.1, -80, -150], armN: ik(175, 220, -1, 90), armF: ik(171, 220, -1, 90) },
    ], highlight: ['upperArmN', 'foreArmN', 'trunk'], angles: ['elN'], contacts: [{ joint: 'wrN', y: 220 }, { joint: 'knN', y: 218, x: 95 }] } },
  { id: 'plank', name: 'Plank (ön kol)', cat: 'core', audience: ['YC', 'YHC'], focus: 'core', muscles: ['core', 'omuz', 'kalca'], loads: { omuz: 1, bel: 1 }, equipment: ['bodyweight'], level: 1, intensity: 2, phases: ['main'],
    mode: 'time', dose: { sets: 3, dur: 30, rest: 45 }, limits: { dur: [15, 120], sets: [2, 4] },
    setup: 'Dirsekler omuz altında, ön kollar yerde, ayak parmakları üzerinde.', steps: ['Vücudu baştan topuğa düz tut.', 'Karnı, kalçayı ve bacakları sık.', 'Süre boyunca bu çizgiyi koru.'], breath: 'Nefesi tutma; kısa ve düzenli nefes al.', mistakes: ['Kalçanın düşmesi', 'Kalçayı çok kaldırmak', 'Boynu yukarı bükmek'], safety: ['Bel ağrısı olursa dizler yerde yap.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 4, verified: true, kf: [
      { t: 0, root: [0, 0], anchor: { joint: 'anN', at: [60, 210] }, trunk: 82, neck: 84, legN: [-98, -98, 160], legF: [-98, -98, 160], armN: [180, 90, 90], armF: [180, 90, 90] },
      { t: 0.5, root: [0, 0], anchor: { joint: 'anN', at: [60, 210] }, trunk: 81.7, neck: 83.5, legN: [-98.3, -98.3, 160], legF: [-98.3, -98.3, 160], armN: [180, 90, 90], armF: [180, 90, 90] },
    ], highlight: ['trunk'], contacts: [{ joint: 'elN', y: 220, tol: 1.2 }, ...toes] } },
  { id: 'pullup', name: 'Barfiks', cat: 'strength', audience: ['YC'], focus: 'pull', muscles: ['sirt', 'biceps', 'onkol'], loads: { omuz: 2, dirsek: 1 }, equipment: ['bar'], level: 3, intensity: 3, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 3, rest: 90, spr: 4 }, limits: { reps: [1, 15], sets: [2, 5] }, alt: ['db-row', 'band-row'],
    setup: 'Barı omuz genişliğinden biraz geniş, avuçlar öne bakacak şekilde kavra; kollar düz asıl.', steps: ['Kürek kemiklerini aşağı çek.', 'Dirsekleri aşağı-yana sürerek çeneni barın üstüne getir.', 'Kontrollü olarak tam asılı pozisyona in.'], breath: 'Çekerken ver, inerken al.', mistakes: ['Bacaklarla sallanmak (kipping)', 'Yarım tekrar', 'Düşer gibi inmek'], safety: ['Barın sağlam takıldığını her seferinde kontrol et.', 'Dirsek/omuz ağrısında bırak.'], easier: ['negative-pullup'], harder: [], notFor: ['Omuz çıkığı öyküsü'],
    anim: { view: 'side', dur: 3.6, verified: true, noFloor: true, kf: [pullKf(0, false), pullKf(0.4, true), pullKf(0.52, true)], equip: [{ type: 'bar', at: [152, 32] }], highlight: ['upperArmN', 'trunk'], angles: ['elN'], trace: ['head'], contacts: [{ joint: 'wrN', x: 152, y: 32, tol: 1 }] } },
  { id: 'negative-pullup', name: 'Negatif barfiks', cat: 'strength', audience: ['YC', 'YHC'], focus: 'pull', muscles: ['sirt', 'biceps', 'onkol'], loads: { omuz: 2, dirsek: 1 }, equipment: ['bar'], level: 2, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 4, rest: 90, spr: 7 }, limits: { reps: [2, 8], sets: [2, 4] }, alt: ['db-row', 'band-row'],
    setup: 'Bir sandalye yardımıyla ya da sıçrayarak çene barın üstündeyken başla.', steps: ['Üst pozisyonda kısa tut.', '3–5 saniyede kontrollü olarak in.', 'Tam asılı pozisyonda bırak, tekrar yukarı çık.'], breath: 'İnerken yavaş ver.', mistakes: ['Hızla düşmek', 'Omuzları gevşek bırakmak'], safety: ['Sandalyenin devrilmeyeceğinden emin ol.'], easier: [], harder: ['pullup'], notFor: ['Omuz çıkığı öyküsü'],
    anim: { view: 'side', dur: 6, verified: true, noFloor: true, kf: [{ ...pullKf(0, true), ease: 'linear' }, { ...pullKf(0.12, true), ease: 'linear' }, pullKf(0.78, false), pullKf(0.86, false)], equip: [{ type: 'bar', at: [152, 32] }], highlight: ['upperArmN', 'trunk'], angles: ['elN'], contacts: [{ joint: 'wrN', x: 152, y: 32, tol: 1 }] } },
  { id: 'db-row', name: 'Dumbbell eğilerek row', cat: 'strength', audience: ['YC', 'YHC'], focus: 'pull', muscles: ['sirt', 'romboid', 'biceps'], loads: { bel: 1, omuz: 1 }, equipment: ['dumbbell'], level: 2, intensity: 2, phases: ['main'], weighted: true,
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 60, spr: 3 }, limits: { reps: [8, 15], sets: [2, 4] }, alt: ['band-row'],
    setup: 'Dizler hafif bükülü, kalçadan öne eğil (gövde ~30° yerden yukarı), sırt düz; dumbbell\'lar sarkık.', steps: ['Kürek kemiklerini topla.', 'Dirsekleri geriye-yukarı çekerek dumbbell\'ları kalçaya doğru getir.', 'Kontrollü indir.'], breath: 'Çekerken ver, indirirken al.', mistakes: ['Sırtı yuvarlamak', 'Gövdeyi kaldırarak çekmek', 'Boynu yukarı bükmek'], safety: ['Bel ağrısında tek kolla, diğer elle sandalyeden destek alarak yap.'], easier: ['band-row'], harder: [], notFor: ['Akut bel ağrısı'],
    anim: { view: 'side', dur: 3, verified: true, kf: [
      { ...STAND, t: 0, root: [126, 142], trunk: 62, neck: 72, armN: ik(171, 170, -1, 180), armF: ik(169, 170, -1, 180) },
      { ...STAND, t: 0.4, root: [126, 142], trunk: 62, neck: 72, armN: ik(150, 142, -1, 180), armF: ik(148, 142, -1, 180) },
      { ...STAND, t: 0.55, root: [126, 142], trunk: 62, neck: 72, armN: ik(150, 142, -1, 180), armF: ik(148, 142, -1, 180) },
    ], equip: [{ type: 'dumbbell', at: 'wrN' }, { type: 'dumbbell', at: 'wrF' }], highlight: ['upperArmN', 'trunk'], angles: ['elN'], trace: ['elN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'grip', name: 'El bileği / kavrama sıkma', cat: 'strength', audience: ['YC', 'YHC'], focus: 'grip', muscles: ['onkol'], loads: { bilek: 1, dirsek: 1 }, equipment: ['gripper'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 12, rest: 30, spr: 2 }, limits: { reps: [8, 25], sets: [1, 3] }, perSide: true,
    setup: 'Aleti avucuna yerleştir, kol rahat ve dirsek hafif bükük.', steps: ['Aleti tamamen kapanana kadar sık.', '1 sn tut.', 'Yavaşça aç.'], breath: 'Sıkarken ver.', mistakes: ['Bileği bükmek', 'Hızlı ve kontrolsüz açmak'], safety: ['Dirsek iç/dış kısmında ağrı (epikondilit) olursa bırak.'], easier: [], harder: [], notFor: ['Tenisçi / golfçü dirseği atağı'],
    anim: null, animNote: 'Parmak hareketi iskelet ölçeğinde doğru gösterilemediği için yazılı anlatım kullanılır.' },

  // ================= YC: Boks =================
  { id: 'guard', name: 'Duruş ve guard', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'guard', muscles: ['omuz', 'core', 'baldir'], loads: {}, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main'],
    mode: 'time', dose: { sets: 1, dur: 60, rest: 20 }, limits: { dur: [30, 120], sets: [1, 2] },
    setup: 'Ortodoks: sol ayak önde, ayaklar omuz genişliğinde ve çapraz; sağ topuk hafif kalkık.', steps: ['Dizler hafif bükülü, ağırlık iki ayak arasında.', 'Sağ eldiven çenede, sol el yüz hizasında biraz önde.', 'Dirsekler kaburgaları korur, çene içeri, bakış rakipte.', 'Küçük ritim adımlarıyla dengede kal.'], breath: 'Burundan, rahat.', mistakes: ['Çeneyi kaldırmak', 'Dirsekleri açmak', 'Ayakları aynı çizgiye koymak'], safety: ['Teknik detayları boks hocanın tarifine göre düzelt.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 2, verified: true, kf: [{ ...GUARD, t: 0 }, { ...GUARD, t: 0.5, root: [146, 146] }], highlight: ['upperArmN', 'upperArmF'], contacts: [{ joint: 'anN', y: 220 }, { joint: 'anF', y: 220 }] } },
  { id: 'footwork', name: 'Ayak hareketi: ileri-geri adım', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'footwork', muscles: ['baldir', 'on_bacak', 'kalca'], loads: { ayak_bilegi: 1, diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['warmup', 'main'],
    mode: 'time', dose: { sets: 3, dur: 45, rest: 30 }, limits: { dur: [30, 120], sets: [2, 4] },
    setup: 'Guard pozisyonu, ağırlık ayak tabanlarının ön kısmında.', steps: ['İleri: önce ön ayak küçük bir adım atar, arka ayak aynı mesafede takip eder.', 'Geri: önce arka ayak geri gider, ön ayak takip eder.', 'Ayaklar asla çaprazlanmaz ve birbirine yaklaşmaz; stance genişliği korunur.', 'Eller guard\'da, baş sabit yükseklikte.'], breath: 'Doğal, ritmik.', mistakes: ['Ayakları birleştirmek', 'Zıplayarak yükselip alçalmak', 'Adımda guard\'ı düşürmek'], safety: ['Kaymayan zemin kullan.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 3.2, verified: true, kf: [
      { ...GUARD, t: 0 },
      { ...gs(4, 1), t: 0.15, legN: { ik: [186, 214], bend: 1, end: 95 } },
      { ...gs(7, 2), t: 0.3, legN: { ik: [190, 220], bend: 1, end: 95 } },
      { ...gs(14, 0), t: 0.45, legN: { ik: [190, 220], bend: 1, end: 95 }, legF: { ik: [128, 220], bend: 1, end: 110 } },
      { ...gs(10, 1), t: 0.6, legN: { ik: [190, 220], bend: 1, end: 95 }, legF: { ik: [118, 214], bend: 1, end: 110 } },
      { ...gs(7, 2), t: 0.7, legN: { ik: [190, 220], bend: 1, end: 95 } },
    ], highlight: ['shinN', 'shinF'], trace: ['anN', 'anF'] } },
  { id: 'jab', name: 'Jab', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'jab', muscles: ['omuz', 'triceps', 'core'], loads: { omuz: 1, dirsek: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 15, rest: 40, spr: 1.5 }, limits: { reps: [10, 30], sets: [2, 4] },
    setup: 'Guard pozisyonu.', steps: ['Ön eli düz bir çizgide hedefe gönder, yumruk sonunda avuç aşağı döner.', 'Ön omuz çeneyi korur, arka el çenede kalır.', 'Aynı çizgiden hızla guard\'a geri çek.'], breath: 'Her yumrukta kısa "tıss" nefes ver.', mistakes: ['Dirseği yana açmak (kanat)', 'Geri çekerken eli düşürmek', 'Dirseği kilitleyecek kadar sert uzatmak'], safety: ['Gölge boksunda dirseği tam kilitleme.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 1.6, verified: true, kf: [{ ...GUARD, t: 0, ease: 'out' }, { ...jab(0.16), ease: 'inOut' }, { ...GUARD, t: 0.38 }], highlight: ['upperArmN', 'foreArmN'], angles: ['elN'], trace: ['wrN'], contacts: [{ joint: 'anN', y: 220 }, { joint: 'anF', y: 220 }] } },
  { id: 'cross', name: 'Cross (düz arka el)', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'cross', muscles: ['omuz', 'triceps', 'core', 'kalca'], loads: { omuz: 1, dirsek: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 12, rest: 40, spr: 1.8 }, limits: { reps: [8, 25], sets: [2, 4] },
    setup: 'Guard pozisyonu.', steps: ['Arka ayak topuğunu döndürerek kalçayı ve gövdeyi çevir.', 'Arka eli çeneden düz çizgide hedefe gönder.', 'Ön el yüzü korur; hızla guard\'a dön.'], breath: 'Yumrukla birlikte kısa nefes ver.', mistakes: ['Yalnızca kolla vurmak', 'Ön eli düşürmek', 'Öne fazla eğilmek'], safety: ['Diz dönüşü ayakla birlikte olmalı; dizi tek başına çevirme.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 1.8, verified: true, kf: [{ ...GUARD, t: 0, ease: 'out' }, cross(0.18), { ...GUARD, t: 0.42 }], highlight: ['upperArmF', 'foreArmF', 'hip'], trace: ['wrF'], contacts: [{ joint: 'anN', y: 220 }, ...[{ joint: 'toF', y: F, tol: 1.6 }]] } },
  { id: 'one-two', name: '1-2 kombinasyonu', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'combo', muscles: ['omuz', 'triceps', 'core'], loads: { omuz: 1, dirsek: 1 }, equipment: ['bodyweight'], level: 1, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 45, spr: 2.6 }, limits: { reps: [8, 25], sets: [2, 4] },
    setup: 'Guard pozisyonu.', steps: ['Jab at, guard\'a dönerken arka eli hazırla.', 'Arka ayak dönüşüyle cross at.', 'İki el de guard\'a döner, ayaklar dengede.'], breath: 'Her yumrukta kısa nefes ver.', mistakes: ['Jab dönmeden cross atmak', 'Kombinasyon sonunda çeneyi açık bırakmak'], safety: [], easier: ['jab'], harder: [], notFor: [],
    anim: { view: 'side', dur: 2.6, verified: true, kf: [{ ...GUARD, t: 0, ease: 'out' }, jab(0.1), { ...GUARD, t: 0.22, ease: 'out' }, cross(0.34), { ...GUARD, t: 0.52 }], highlight: ['upperArmN', 'upperArmF'], trace: ['wrN', 'wrF'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'uppercut', name: 'Arka el uppercut (aperkat)', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'uppercut', muscles: ['omuz', 'biceps', 'core', 'on_bacak'], loads: { omuz: 1, bel: 1 }, equipment: ['bodyweight'], level: 2, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 40, spr: 2 }, limits: { reps: [8, 20], sets: [2, 4] },
    setup: 'Guard pozisyonu.', steps: ['Dizleri hafifçe bükerek ağırlığı arka bacağa al, arka el göğüs hizasına iner.', 'Bacak ve kalçadan güç alarak yumruğu aşağıdan yukarı çıkar; avuç içi sana bakar, dirsek ~90°.', 'Yumruk çene hizasında biter, hızla guard\'a dön.'], breath: 'Yukarı çıkarken nefes ver.', mistakes: ['Eli fazla aşağı indirip niyet belli etmek', 'Kolu açarak geniş vurmak', 'Ön eli düşürmek'], safety: ['Bel ağrısında hareketi küçük tut.'], easier: [], harder: [], notFor: [],
    anim: { view: 'side', dur: 2, verified: true, kf: [
      { ...GUARD, t: 0 }, { ...GUARD, t: 0.22, root: [148, 150], trunk: 12, armF: ik(172, 108, -1, 70) },
      { ...GUARD, t: 0.38, root: [150, 142], trunk: 6, armF: ik(184, 76, -1, 10), legF: { ik: [116, 213], bend: 1, end: 140 } }, { ...GUARD, t: 0.6 },
    ], highlight: ['upperArmF', 'foreArmF', 'thighN'], trace: ['wrF'], angles: ['elF'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'slip', name: 'Slip (kafa kaçırma)', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'slip', muscles: ['core', 'on_bacak'], loads: { bel: 1, diz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 40, spr: 2.2 }, limits: { reps: [8, 20], sets: [2, 4] },
    setup: 'Guard pozisyonu (ön görünüm).', steps: ['Dizleri hafif bükerek gövdeyi kalçadan küçük bir açıyla yana kaydır.', 'Baş merkez çizgisinin dışına çıkar; eller guard\'da kalır.', 'Merkeze dön, diğer tarafa tekrarla.'], breath: 'Kaçarken kısa nefes ver.', mistakes: ['Sadece boyundan eğilmek', 'Gözü rakipten ayırmak', 'Çok geniş açılmak'], safety: ['Boyun ağrısında hareketi bacak ve kalçadan yap.'], easier: [], harder: [], notFor: [],
    anim: { view: 'front', dur: 2.4, verified: true, kf: [
      { ...FGUARD, t: 0 },
      { ...FGUARD, t: 0.18, root: [144, 148], trunk: -14, pelvis: -4, neck: -16, armN: ik(120, 84, -1, 20), armF: ik(135, 82, 1, -20) },
      { ...FGUARD, t: 0.4 },
      { ...FGUARD, t: 0.58, root: [156, 148], trunk: 14, pelvis: 4, neck: 16, armN: ik(165, 82, -1, 20), armF: ik(180, 84, 1, -20) },
      { ...FGUARD, t: 0.8 },
    ], trace: ['head'], contacts: [{ joint: 'anN', y: 220 }, { joint: 'anF', y: 220 }] } },
  { id: 'roll', name: 'Roll (U çizerek eğilme)', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'roll', muscles: ['on_bacak', 'kalca', 'core'], loads: { diz: 1, bel: 1 }, equipment: ['bodyweight'], level: 2, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 8, rest: 45, spr: 2.8 }, limits: { reps: [6, 16], sets: [2, 4] },
    setup: 'Guard pozisyonu (ön görünüm).', steps: ['Dizleri bükerek başı bir taraftan aşağı indir.', 'Baş "U" çizerek alttan diğer tarafa geçer.', 'Diğer tarafta yükselerek guard\'a dön; bel yerine dizlerden eğil.'], breath: 'Aşağı inerken nefes ver.', mistakes: ['Belden öne eğilip rakibe bakmamak', 'Elleri indirmek'], safety: ['Diz ağrısında derinliği azalt.'], easier: ['slip'], harder: [], notFor: [],
    anim: { view: 'front', dur: 2.6, verified: true, kf: [
      { ...FGUARD, t: 0 },
      { ...FGUARD, t: 0.2, root: [144, 150], trunk: -12, neck: -10, armN: ik(124, 86, -1, 20), armF: ik(138, 84, 1, -20) },
      { ...FGUARD, t: 0.45, root: [150, 164], trunk: 0, armN: ik(143, 98, -1, 20), armF: ik(157, 98, 1, -20) },
      { ...FGUARD, t: 0.7, root: [156, 150], trunk: 12, neck: 10, armN: ik(162, 84, -1, 20), armF: ik(176, 86, 1, -20) },
      { ...FGUARD, t: 0.88 },
    ], trace: ['head'], contacts: [{ joint: 'anN', y: 220 }, { joint: 'anF', y: 220 }] } },
  { id: 'hook', name: 'Ön el hook', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'hook', muscles: ['omuz', 'core', 'kalca'], loads: { omuz: 1, dirsek: 1 }, equipment: ['bodyweight'], level: 2, intensity: 2, phases: ['main'],
    mode: 'reps', dose: { sets: 3, reps: 10, rest: 40, spr: 2 }, limits: { reps: [8, 20], sets: [2, 4] },
    setup: 'Guard pozisyonu.', steps: ['Ön ayak ucunda dönerek kalçayı ve gövdeyi çevir.', 'Ön kol dirsek ~90° bükülü, omuz hizasında yatay bir yayla gelir.', 'Yumruk hedefte, arka el çenede; aynı yoldan guard\'a dön.'], breath: 'Dönüşle birlikte nefes ver.', mistakes: ['Kolu geriye çekip niyet belli etmek', 'Dirseği düşürmek', 'Ayağı döndürmemek'], safety: ['Dönüşü dizden değil ayak ve kalçadan yap.'], easier: [], harder: [], notFor: [],
    anim: null, animNote: 'Hook yatay düzlemde dönen bir hareket; yan/ön görünümlü iskelette doğru gösterilemediği için şimdilik yazılı anlatımla sunulur. Tekniği hocanla kontrol et.' },
  { id: 'pivot', name: 'Pivot (ön ayak üzerinde dönüş)', cat: 'boxing', audience: ['YC'], focus: 'boxing', tech: 'pivot', muscles: ['baldir', 'kalca'], loads: { diz: 1, ayak_bilegi: 1 }, equipment: ['bodyweight'], level: 2, intensity: 1, phases: ['main'],
    mode: 'reps', dose: { sets: 2, reps: 10, rest: 30, spr: 2 }, limits: { reps: [6, 20], sets: [1, 3] },
    setup: 'Guard pozisyonu.', steps: ['Ağırlığı ön ayağın ucuna ver.', 'Arka ayağı yay çizerek ~45–90° çevir; gövde birlikte döner.', 'Guard\'ı bozmadan yeni açıda dur.'], breath: 'Doğal.', mistakes: ['Topuk üzerinde dönmek', 'Dizi bükerek zorlamak'], safety: ['Kaygan zemin kullanma.'], easier: [], harder: [], notFor: [],
    anim: null, animNote: 'Pivot üstten görünümle anlaşılır; bu motor yan/ön görünüm çizdiği için yazılı anlatım kullanılır.' },
  { id: 'headball', name: 'Kafa topu jab ritmi', cat: 'coordination', audience: ['YC'], focus: 'boxing', tech: 'jab', muscles: ['omuz', 'core'], loads: { boyun: 1 }, equipment: ['headball'], level: 1, intensity: 2, phases: ['main'],
    mode: 'time', dose: { sets: 3, dur: 45, rest: 30 }, limits: { dur: [30, 120], sets: [2, 5] },
    setup: 'Kafa bandını alnına tak, topun lastiği gergin değil; guard pozisyonu.', steps: ['Topa hafif jab at.', 'Geri gelen topu gözünle takip et, ritmi yakalayınca yeniden vur.', 'Ritmi oturtunca jab-jab veya 1-2 dene.'], breath: 'Her vuruşta kısa nefes ver.', mistakes: ['Çok sert vurmak', 'Gözü kapatmak / başı geri atmak'], safety: ['Boyun ağrısında bırak; top yüze çarpabilir, hafif başla.'], easier: [], harder: [], notFor: ['Boyun ağrısı'],
    anim: { view: 'side', dur: 1.4, verified: true, kf: [
      { ...GUARD, t: 0, props: { ball: [204, 70] }, ease: 'out' },
      { ...jab(0.14, 199, 76), props: { ball: [212, 72] } },
      { ...GUARD, t: 0.4, props: { ball: [240, 56] } },
      { ...GUARD, t: 0.75, props: { ball: [214, 66] } },
    ], equip: [{ type: 'headball', prop: 'ball' }], trace: ['wrN'], contacts: [{ joint: 'anN', y: 220 }] } },
  { id: 'shadow', name: 'Shadow boxing roundu', cat: 'conditioning', audience: ['YC'], focus: 'conditioning', tech: 'shadow', muscles: ['tum', 'omuz', 'core'], loads: { omuz: 1 }, equipment: ['bodyweight'], level: 1, intensity: 3, phases: ['main'],
    mode: 'time', dose: { sets: 3, dur: 120, rest: 60 }, limits: { dur: [60, 180], sets: [2, 6] },
    setup: 'Guard pozisyonu, önünde boş bir alan.', steps: ['Ayak hareketleriyle (ileri, geri, yan) sürekli hareket et.', 'Bildiğin kombinasyonları rahat bir tempoda at.', 'Her kombinasyondan sonra guard\'a ve dengeye dön.'], breath: 'Her yumrukta kısa nefes; aralarda düzenli nefes.', mistakes: ['Ayakları sabitlemek', 'Ellerin düşmesi', 'Tempoyu ilk dakikada tüketmek'], safety: ['Kurs günlerinde düşük tempoda tut.'], easier: ['one-two'], harder: [], notFor: [],
    anim: null, animRef: 'one-two' },
];

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
export function animOf(ex) { return ex.anim || (ex.animRef ? EXERCISE_BY_ID[ex.animRef]?.anim : null) || null; }
