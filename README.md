# YC & YHC Spor

**▶ Uygulamayı aç: https://ycndn.github.io/sport-app/**

YC ve YHC için kişisel antrenman uygulaması: günlük plan, animasyonlu hareket kütüphanesi, aktif antrenman modu, YC Boks Akademisi, YHC Mobilite & Pilates, gelişim/kilo takibi ve birlikte spor. Bu uygulama bir PWA'dır; harici servis kullanmaz. Veriler yalnızca telefonda saklanır.

- **Açmak:** `https://ycndn.github.io/sport-app/` → tarayıcı menüsü → *Ana ekrana ekle*.
- **İki telefon arası aktarım:** Profil → Dışa aktar, diğer telefonda Profil → İçe aktar (kayıtlar birleştirilir).
- **Testler:** `npm test` (motorlar), `node tools/smoke.cjs` (Playwright ile arayüz), `node tools/anim-sheet.mjs` (animasyon kontrol sayfası).

Yapı: `src/data` (egzersiz, müfredat verisi) · `src/engine` (planlayıcı, iskelet animasyon motoru, timer, ilerleme, depo) · `src/ui` (görünümler).
