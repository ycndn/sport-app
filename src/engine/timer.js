// Timer: duvar saatine (zaman damgası) dayalı, sapmasız. Sekme arka plana alınsa ya da ekran kilitlense de
// kalan süre her okumada gerçek saatten yeniden hesaplanır; tick sıklığı doğruluğu etkilemez.
export function createTimer(clock = () => Date.now()) {
  let st = { running: false, startedAt: 0, acc: 0, duration: null };
  const T = {
    start(durationMs = null) { st = { running: true, startedAt: clock(), acc: 0, duration: durationMs }; },
    pause() { if (st.running) { st.acc += clock() - st.startedAt; st.running = false; } },
    resume() { if (!st.running) { st.startedAt = clock(); st.running = true; } },
    elapsed() { return st.acc + (st.running ? clock() - st.startedAt : 0); },
    remaining() { return st.duration == null ? null : Math.max(0, st.duration - T.elapsed()); },
    done() { return st.duration != null && T.elapsed() >= st.duration; },
    running: () => st.running,
    duration: () => st.duration,
    addTime(ms) { if (st.duration != null) st.duration = Math.max(0, st.duration + ms); },
    serialize() { return { ...st, elapsed: T.elapsed(), savedAt: clock() }; },
    // Kayıttan geri yükleme. Uzun aradan (uygulama kapandı) sonra çalışıyorsa son bilinen noktada duraklatılmış döner.
    restore(o, { maxGapMs = 10 * 60 * 1000 } = {}) {
      if (!o) return T;
      const gap = clock() - (o.savedAt || clock());
      if (o.running && gap <= maxGapMs) st = { running: true, startedAt: o.startedAt, acc: o.acc, duration: o.duration };
      else st = { running: false, startedAt: 0, acc: o.elapsed ?? o.acc, duration: o.duration };
      return T;
    },
  };
  return T;
}
