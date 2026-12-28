// «Невгадані»: пісні, які гравець не впізнав, чекають на другу спробу. Вгадав — пісня зникає зі списку
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const MAX = 200;
  const all = () => store("missed") || [];
  const key = (x) => `${x.artist}|${x.title}`.toLowerCase();
  const pool = getPoolByMode;
  getPoolByMode = (mode) => (mode === "missed" ? all() : pool(mode));

  const names = () => {
    const lang = uiLang;
    ["uk", "en"].forEach((l) => { uiLang = l; t().modes.missed = L("🔁 Невгадані", "🔁 Missed songs"); });
    uiLang = lang;
  };
  names();

  window.missed = {
    count: () => all().length,
    note(tr, won) {
      if (!tr?.title) return;
      const list = all(), rest = list.filter((x) => key(x) !== key(tr));
      if (won && rest.length === list.length) return;
      if (!won) {
        const { artist, title, cover, year, genre, language, flag, categories } = tr;
        // посилання Deezer швидко застарівають, тому їх не зберігаємо: пісню знайде resolvePreview
        const previewUrl = /apple\.com/.test(tr.previewUrl || "") ? tr.previewUrl : "";
        rest.unshift({ id: "ms_" + key(tr), artist, title, previewUrl, cover, year, genre, language, flag, categories: categories || ["world"], query: `${artist} ${title}` });
      }
      try { store("missed", rest.slice(0, MAX)); } catch (_) {}
    },
    open() {
      if (all().length) {
        window.playlistDetails("missed");
        return box.append(mk("p", L("Вгадаєш пісню, і вона зникне з цього списку.", "Guess a song and it leaves this list.")),
          mk("button", L("Очистити список", "Clear the list"), "btn danger full-width", () => {
            if (!confirm(L("Очистити список невгаданих?", "Clear the missed songs?"))) return;
            store("missed", []);
            window.missed.open();
          }));
      }
      openGame(t().modes.missed);
      box.append(mk("p", L("Тут поки порожньо. Коли не впізнаєш пісню, вона з’явиться тут, і ти зможеш спробувати ще раз.", "Nothing here yet. Songs you miss will show up here for another try."), "mid"));
    },
  };

  const finish = finishRound;
  finishRound = (won) => {
    const fresh = !roundFinished, tr = currentTrack;
    finish(won);
    // у «Вгадай мову» помилка в мові не означає, що пісню не впізнали
    if (fresh && currentMode !== "guess_lang") window.missed.note(tr, won);
  };
})();
