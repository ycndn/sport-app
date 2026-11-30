// YC boks kursu müfredatı (hocanın 30 derslik programından özet). Profil > Boks bölümünden düzenlenebilir.
// tech: o derste eklenen/çalışılan teknikler. Ev planlayıcısı yalnızca mevcut derse kadar açılmış teknikleri kullanır.
export const COURSE = [
  { n: 1, title: 'Gard duruşu, yumruk formu, temel ileri-geri adım', tech: ['guard', 'footwork'] },
  { n: 2, title: 'Sol düz (jab) ve kroşe; pekiştirme', tech: ['jab', 'hook'] },
  { n: 3, title: 'Direk ve kroşe kontrolü, aparkat', tech: ['cross', 'uppercut'] },
  { n: 4, title: 'Yumruk ve vücut formlarının tekrarı, adımlamayla kombinasyon', tech: ['combo'] },
  { n: 5, title: 'İleri-geri adımlama ve yumruk kombinasyonları', tech: ['footwork', 'combo'] },
  { n: 6, title: 'Tüm tekniklerin pekiştirilmesi, padwork', tech: [] },
  { n: 7, title: 'Kontra atağa giriş', tech: ['counter'] },
  { n: 8, title: 'Kontra atak tekrarı', tech: ['counter'] },
  { n: 9, title: 'Kontra atak için kaçış / esneme tekniği', tech: ['slip'] },
  { n: 10, title: 'Pekiştirme, 2. seviye', tech: [] },
  { n: 11, title: 'Gölge boksu (shadow boxing)', tech: ['shadow'] },
  { n: 12, title: 'Vücut yumrukları (body punch)', tech: ['body'] },
  { n: 13, title: 'Ayak oyunlarına giriş (footwork)', tech: ['footwork'] },
  { n: 14, title: 'Ayak oyunlarına devam, pivot', tech: ['pivot'] },
  { n: 15, title: 'Tek ayak pivot tekrarı, ikinci pivot', tech: ['pivot'] },
  { n: 16, title: 'Pivot ve yumruk tekrarları, kum torbası', tech: [] },
  { n: 17, title: 'Tüm tekniklerin pekiştirilmesi', tech: [] },
  { n: 18, title: 'Kontra atak teknikleri', tech: ['counter'] },
  { n: 19, title: 'Ayak oyunu antrenmanı, 1. seviye interval', tech: ['interval'] },
  { n: 20, title: 'Overhand yumruk', tech: ['overhand'] },
  { n: 21, title: 'Overhand tekrarı', tech: ['overhand'] },
  { n: 22, title: 'Ayak oyunları, hız ve dayanıklılık (2. seviye interval)', tech: ['interval'] },
  { n: 23, title: 'Savunmaya giriş, refleks ve blok', tech: ['block'] },
  { n: 24, title: 'Savunma devam', tech: ['block'] },
  { n: 25, title: 'Savunma devam', tech: ['parry'] },
  { n: 26, title: 'Savunma devam: eğilme / roll', tech: ['roll'] },
  { n: 27, title: 'Savunma tekrarı', tech: [] },
  { n: 28, title: 'Düz ve aparkat savunmaları', tech: ['parry'] },
  { n: 29, title: 'Savunma devam', tech: [] },
  { n: 30, title: 'Savunma tamamlama, kontrollü sparring hazırlığı', tech: [] },
];
// Teknik → müfredatta ilk geçtiği ders. Müfredatta olmayan teknikler (ör. 'combo') hep açıktır.
export function unlockedTech(course, currentLesson) {
  const s = new Set(['guard']);
  for (const l of course) if (l.n <= currentLesson) l.tech.forEach((t) => s.add(t));
  return s;
}
export function techUnlocked(course, currentLesson, tech) {
  if (!tech) return true;
  const known = course.some((l) => l.tech.includes(tech));
  return !known || unlockedTech(course, currentLesson).has(tech);
}
// Pekiştirme modunda ev çalışmasında öncelik verilen temel teknikler
export const FUNDAMENTALS = ['guard', 'jab', 'cross', 'footwork', 'combo'];
