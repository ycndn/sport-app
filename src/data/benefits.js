// "Ne kazanırım?" bilgileri, hedef yol haritaları ve bilgi kartları (yalnızca veri).
// Süre tahminleri genel deneyime dayalı aralıklardır; kişiye göre değişir, garanti değildir.

// Kulunç (boyun-omuz-kürek kemiği arası gerginlik) açıcı / rahatlatıcı hareketler
export const KULUNC = new Set(['neck-rotation', 'levator-stretch', 'seated-cat-cow', 'chair-thoracic-ext', 'neck-tilt', 'chin-tuck', 'cat-cow', 'child-pose', 'wall-slide', 'scap-squeeze', 'face-pull', 'band-w-pull', 'band-row', 'prone-raise', 'upper-trap-stretch', 'neck-flexion-stretch', 'dead-hang']);
export const KNEE = new Set(['seated-ankle-pumps', 'quad-sets', 'short-arc-quad', 'standing-ham-curl', 'seated-knee-ext', 'ankle-pumps', 'heel-slides', 'straight-leg-raise', 'legs-up', 'glute-bridge', 'calf-raise']);

export const BENEFITS = {
  'upper-trap-stretch': 'Kulunç bölgesindeki (boyun-omuz hattı) gerginliği azaltır; boyun hareketini rahatlatır.',
  'neck-flexion-stretch': 'Ense ve kürek kemikleri arasındaki kasları esnetir; masa başı sonrası sertliği azaltır.',
  'neck-tilt': 'Boynun yan hareket açıklığını korur, kulunç gerginliğini hafifletir.',
  'chin-tuck': 'Öne kaymış baş duruşunu düzeltmeye yardım eder; boyun derin kaslarını güçlendirir.',
  'scap-squeeze': 'Kürek kemiklerini toparlayan kasları çalıştırır; omuzların öne düşmesini ve kulunç yükünü azaltır.',
  'face-pull': 'Omuz arkası ve üst sırtı güçlendirir; duruşu dikleştirir, boyuna binen yükü azaltır.',
  'band-w-pull': 'Sırt ve kürek kemiği kaslarını güçlendirir; kulunç bölgesini rahatlatan duruşu destekler.',
  'band-row': 'Sırt kaslarını güçlendirir; kambur duruşa ve kulunç gerginliğine karşı çalışır.',
  'wall-slide': 'Omuz hareket açıklığını artırır, göğsü açar; kulunç ve omuz sertliğini azaltır.',
  'prone-raise': 'Sırt ve bel kaslarını güçlendirir; dik duruşu kolaylaştırır.',
  'dead-hang': 'Kavrama ve omuz kuşağını güçlendirir, omurgayı nazikçe gerer; barfiks yolunun ilk adımıdır.',
  'negative-pullup': 'Barfiks için gereken sırt ve kol kuvvetini inerek (en güçlü olduğun fazda) geliştirir.',
  'band-chest-press': 'Göğüs ve kol arkası kuvveti; günlük itme işlerini kolaylaştırır.',
  'biceps-curl': 'Kol ön kası kuvveti; taşıma ve kaldırma işlerini kolaylaştırır.',
  'band-curl': 'Eklemleri zorlamadan kol kuvveti kazandırır.',
  'wall-pushup': 'Göğüs, omuz ve kol kuvveti için güvenli başlangıç; şınava giden yol.',
  'knee-pushup': 'Şınava geçiş için göğüs-kol kuvveti.',
  'half-squat': 'Bacak ve kalça kuvveti; oturup kalkma, merdiven çıkma kolaylaşır, dizi destekler.',
  'glute-bridge': 'Kalça ve arka bacak kuvveti; beli ve dizleri destekler.',
  'side-leg-raise': 'Kalça yan kaslarını güçlendirir; yürürken dizin içe kaçmasını ve denge kaybını azaltır.',
  'calf-raise': 'Baldır kası "kas pompası" gibi çalışarak bacaklardaki dolaşıma yardım eder; denge ve ayak bileği gücü.',
  'single-leg': 'Denge ve kalça stabilitesi; düşme riskini azaltır.',
  'dead-bug': 'Derin karın kaslarını güçlendirir; beli korur.',
  'bird-dog': 'Gövde stabilitesi ve sırt kasları; bel ağrısına karşı koruyucu.',
  plank: 'Tüm gövde dayanıklılığı; duruşu destekler.',
  'cat-cow': 'Omurga hareketliliği; sırt ve boyun sertliğini azaltır.',
  'child-pose': 'Sırtı ve omuzları gevşetir, sinir sistemini sakinleştirir.',
  'ankle-pumps': 'Baldır kaslarının pompalamasıyla bacaklardaki sıvının geri dönüşüne yardım eder; ödem ve ağırlık hissini azaltmaya destek olur.',
  'heel-slides': 'Dizin bükülme açıklığını korur, eklemi zorlamadan hareket ettirir; sertliği azaltır.',
  'straight-leg-raise': 'Dizi bükmeden ön uyluk kasını güçlendirir; dizi destekleyen kası çalıştırır.',
  'legs-up': 'Bacakları kalp seviyesinin üstüne alarak sıvının geri dönüşünü kolaylaştırır; şişlik ve yorgunluk hissini azaltmaya yardım eder.',
  'seated-knee-ext': 'Dizi yük altına sokmadan ön uyluk kasını güçlendirir; dizi destekleyen kas güçlenince eklem rahatlar.',
  'chair-thoracic-ext': 'Kambur üst sırtı açar; kulunç ve boyun yükünü azaltır, dik duruşu kolaylaştırır.',
  'good-morning': 'Arka bacak ve kalçayı güçlendirir, beli korumayı öğretir; eğilip kalkmayı kolaylaştırır.',
  'hammer-curl': 'Kol ve ön kol gücü; kavrama ve taşıma işlerini kolaylaştırır.',
  'band-triceps': 'Kol arkası gücü; itme ve kalkarken destek alma hareketlerini kolaylaştırır.',
  'hip-extension': 'Kalça kaslarını güçlendirir; yürüyüşü ve beli destekler.',
  'neck-rotation': 'Boynun dönme açıklığını korur; omuz üzerinden bakmayı, araba kullanmayı kolaylaştırır ve sertliği azaltır.',
  'levator-stretch': 'Kürek kemiğinin üst köşesinden boyna uzanan, kulunçta en sık gerilen kası esnetir.',
  'seated-cat-cow': 'Masa başında bile yapılabilen sırt ve boyun gevşetmesi; uzun oturmanın sertliğini azaltır.',
  'knee-to-chest': 'Bel ve sırt kaslarını gevşetir; sabah ve akşam bel sertliğini azaltır.',
  'pelvic-tilt': 'Derin karın kaslarını uyandırır, beli rahatlatır; sırt ağrısında güvenli başlangıç.',
  'seated-ankle-pumps': 'Uzun oturmalarda bacaklardaki sıvı birikmesini azaltmaya yardım eder; gün içinde sık tekrarlanabilir.',
  'quad-sets': 'Dizi hiç bükmeden ön uyluk kasını çalıştırır; şişlik varken bile güvenle yapılabilen temel diz egzersizi.',
  'short-arc-quad': 'Dizin son açısında ön uyluk kasını güçlendirir; dizin "boşalmasını" azaltır.',
  'standing-ham-curl': 'Arka bacak kaslarını güçlendirir; diz eklemini ön ve arkadan dengeli destekler.',
  'lateral-raise': 'Omuz kuvveti; kolları yukarı kaldırmayı kolaylaştırır.',
  'db-row': 'Sırt kuvveti; duruş ve barfiks için temel.',
  grip: 'Kavrama gücü; asılı kalma ve günlük taşıma işlerini kolaylaştırır.',
  marching: 'Vücudu ısıtır, dolaşımı hızlandırır.',
  squat: 'Bacak ve kalça kuvveti; boksta güçlü duruş.',
  pushup: 'Üst vücut itme kuvveti ve gövde dayanıklılığı.',
  pullup: 'Sırt ve kol kuvveti.',
};

// Yol haritaları: adımlar, programdaki hareket + hedef değer üzerinden tahmini haftaya çevrilir (progress.projectWeeks)
export const ROADMAPS = [
  { id: 'barfiks', title: 'İlk barfikse giden yol', for: ['YHC', 'YC'],
    steps: [{ exId: 'dead-hang', param: 'dur', target: 30, text: '30 sn aktif asılı kalma' }, { exId: 'dead-hang', param: 'dur', target: 45, text: '45 sn asılı kalma' },
      { exId: 'negative-pullup', text: '3 × 3 negatif barfiks (3–5 sn iniş)' }, { exId: 'pullup', text: 'İlk tam barfiks' }],
    typical: 'Haftada 3 düzenli çalışmada başlangıç seviyesinde ilk barfiks çoğu kişide 8–16 hafta sürer. Asılı kalma tek başına yetmez; negatif barfiks ve sırt kuvveti gerekir.',
    caution: { YHC: 'Profilinde omuz kısıtı olduğu için negatif barfiks aşamasına fizyoterapist/hekim onayıyla geç (Profil → kısıtlardan omuzu kaldır).' } },
  { id: 'sinav', title: 'Şınava giden yol', for: ['YHC'],
    steps: [{ exId: 'wall-pushup', param: 'reps', target: 15, text: '15 duvar şınavı' }, { exId: 'knee-pushup', text: 'Diz üstü şınav 3 × 8' }, { exId: 'pushup', text: 'İlk tam şınav' }],
    typical: 'Düzenli çalışmada duvar şınavından tam şınava çoğu kişide 6–12 hafta.' },
  { id: 'kulunc', title: 'Kulunç ve boyun rahatlığı', for: ['YHC'],
    steps: [{ exId: 'scap-squeeze', param: 'reps', target: 15, text: 'Kürek sıkıştırma 15 tekrar rahat' }, { exId: 'face-pull', param: 'reps', target: 15, text: 'Face pull 15 tekrar' }],
    typical: 'Esneme ve duruş çalışmalarıyla gerginlikte azalma çoğu kişide 2–4 haftada hissedilir; kalıcı fark için duruş kaslarının güçlenmesi 6–8 hafta sürer.' },
  { id: 'diz', title: 'Diz çevresi güç ve şişlik', for: ['YHC'],
    steps: [{ exId: 'straight-leg-raise', param: 'reps', target: 15, text: 'Düz bacak kaldırma 15 tekrar' }, { exId: 'half-squat', param: 'reps', target: 15, text: 'Yarım squat 15 tekrar' }],
    typical: 'Ön uyluk ve kalça kası güçlendikçe dize binen yük azalır; belirgin güç artışı genelde 4–8 haftada. Ödemin azalması nedenine bağlıdır.' },
  { id: 'plank', title: 'Gövde dayanıklılığı', for: ['YC', 'YHC'],
    steps: [{ exId: 'plank', param: 'dur', target: 60, text: '60 sn plank' }], typical: 'Düzenli çalışmada 30 sn → 60 sn çoğu kişide 4–6 hafta.' },
];

// Program genelinde hedeflenen kazanımlar
export const GAINS = {
  YHC: [
    ['Kulunç ve boyun gerginliği', 'Her antrenmanda esneme + duruş kası güçlendirme. Genelde 2–4 haftada rahatlama hissi, 6–8 haftada daha kalıcı duruş farkı.'],
    ['Kol, sırt ve genel kas gücü', 'Bant, dumbbell ve asılı kalma ile kademeli yük. Kuvvet artışı genelde 4–8 haftada belirginleşir.'],
    ['Diz çevresi ve bacak dolaşımı', 'Ayak bileği pompası, bacak yükseltme ve dizi zorlamayan uyluk çalışmaları; ödemin nedenine göre değişen ölçüde rahatlama.'],
    ['Denge ve hareket kabiliyeti', 'Tek ayak, yana açış ve mobilite; günlük hareketlerde güven.'],
    ['Kilo kontrolü', 'Düzenli hareket enerji harcamasını artırır ve kası korur; kilo değişimi için beslenme belirleyicidir.'],
  ],
  YC: [
    ['Boks performansı', 'Kurs dersine uyumlu teknik tekrarı, ayak hareketi ve shadow boxing.'],
    ['Kuvvet', 'Şınav, barfiks, squat ve dumbbell ile kademeli artış; 4–8 haftada belirgin.'],
    ['Kondisyon ve dayanıklılık', 'Round çalışmaları ve core; kursta daha uzun tempo.'],
  ],
};

export const KNEE_INFO = {
  title: 'Dizlerdeki ödem hakkında',
  points: [
    'Bacakları kalp seviyesinin üstüne kaldırmak ve ayak bileği pompası gibi baldır kasını çalıştıran hareketler, sıvının geri dönüşüne yardım edebilir.',
    'Dizi zorlamayan uyluk ve kalça güçlendirmesi (düz bacak kaldırma, köprü) dize binen yükü azaltır.',
    'Uzun süre hareketsiz oturma/ayakta durma şişliği artırabilir; gün içine kısa hareket araları koymak faydalıdır.',
    'Ödemin nedeni (eklem içi sıvı, damar/dolaşım, kalp, böbrek, ilaç vb.) farklı olabilir; nedeni bir hekimin değerlendirmesi gerekir. Bu uygulama teşhis koymaz.',
  ],
  urgent: 'Tek bacakta ani başlayan, kızarık, sıcak ve ağrılı şişlik, baldırda hassasiyet veya nefes darlığı / göğüs ağrısı varsa egzersizi bırak ve ACİL sağlık kuruluşuna başvur (112).',
};
