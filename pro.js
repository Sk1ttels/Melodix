(() => {
  const q = (s) => document.querySelector(s);
  const el = (cls, ...kids) => { const d = mk("div", "", cls); d.append(...kids); return d; };
  document.querySelectorAll(".ad").forEach((a) => a.remove());
  q(".sound").open = false;
  const originals = [...document.querySelectorAll("nav.games button")].map((b) => [b.textContent, b]);
  const game_ = (word) => () => originals.find(([name]) => name.includes(word))?.[1].click();

  // top bar
  const mode = mk("span", "", "chip on"), secs = mk("span", "", "chip"), combo = mk("span", "", "chip combo");
  const mute = mk("button", "🔊 Звук", "chip", () => { audio.muted = player.muted = !audio.muted; mute.textContent = audio.muted ? "🔇 Вимк." : "🔊 Звук"; });
  q(".logo").after(el("chips", mode, secs, mute, mk("button", "↻ Новий", "chip", () => loadNewRound()), mk("button", "⌨️ Keys", "chip", () => q('.header-right [title], .header-right button') && [...document.querySelectorAll(".header-right button")].find((b) => b.textContent === "❓").click()), combo));

  // sidebar
  const select = document.createElement("select");
  const modes = [...document.querySelectorAll("#modes .mode-btn")];
  select.onchange = () => modes.find((b) => b.dataset.mode === select.value).click();
  const games = mk("button", "🎮 Ігри", "wide", () => {
    openGame("Ігри");
    box.append(el("tiles", ...[...document.querySelectorAll("nav.games button")].map((b) => mk("button", b.textContent, "lang-btn", () => b.click()))));
  });
  const tip = mk("p", "Порада: спочатку слухай 0.5s–2s, а підказки бери лише коли впевнений у вайбі.");
  const quick = el("quick", ...[["⚡ Бліц", "Бліц"], ["📆 Рік", "Рік"], ["⚔️ Дуель", "Дуель"], ["🏅 Значки", "Досягнення"]].map(([t_, w]) => mk("button", t_, "", game_(w))));
  const progress = mk("p"), meter = document.createElement("progress"), catalog = mk("p", "", "catalog");
  meter.max = 6;
  const pulse = el("panel pulse", mk("span", "Stage Pulse: синхронізація з плеєром"), mk("b", "•••••"));
  const promo = el("panel promo", mk("button", "×", "x", () => promo.remove()), mk("em", "PROMO"), mk("h3", "Melodix Wallpaper"), mk("p", "Текст пісні зі Spotify просто на робочому столі."), mk("button", "Подивитися шпалери", "wide", () => window.open("wallpaper.html", "_blank", "noopener")));
  q(".header").after(el("side", q(".play-types"), select, games, el("panel", tip, quick, progress, meter, catalog), pulse, promo));

  // status badge in the round header
  const ready = mk("span", "", "badge");
  q(".round-info").append(ready);

  // four paid hints
  const hint = [...document.querySelectorAll(".card > button")].find((b) => b.textContent.startsWith("💡"));
  const out = hint.nextElementSibling;
  let used = 0;
  const names = ["Рік і жанр", "Перша літера назви", "Виконавець", "Довжина назви"];
  const label_ = () => { hint.textContent = currentMode === "guess_lang" ? "💡 Прибрати мову (−50)" : `💡 ${names[Math.min(used, 3)]} (−50) [${Math.min(used + 1, 4)}/4]`; };
  hint.onclick = () => {
    if (!currentTrack || roundFinished) return;
    if (score < 50) return (out.textContent = "Потрібно 50 очок");
    if (currentMode === "guess_lang") {
      const wrong = [...langOptions.children].filter((b, i) => !b.disabled && LANGUAGES_LIST[i] !== currentTrack.language);
      if (wrong.length < 2) return (out.textContent = "Більше прибирати нічого");
      wrong[0].disabled = true;
    } else {
      const text = [`Рік: ${currentTrack.year || "—"}, жанр: ${currentTrack.genre || "—"}`, `Назва починається на «${currentTrack.title[0]}»`, `Виконавець: ${currentTrack.artist}`, `У назві ${currentTrack.title.length} символів`][used];
      out.append(el("", text));
      used++;
      hint.disabled = used >= 4;
    }
    score -= 50; localStorage.setItem("melodix_score", score); updateStatsUI(); label_(); sync();
  };
  const load = loadNewRound;
  loadNewRound = () => { used = 0; const r = load(); label_(); return r; };

  function sync() {
    const label = t().modes[currentMode];
    mode.textContent = "🎧 " + label;
    secs.textContent = `⏱ ${ATTEMPT_DURATIONS[attemptIndex]}s`;
    combo.textContent = `🔥 Combo x${streak}`;
    ready.textContent = roundFinished ? "DONE" : playBtn.disabled ? "LOAD" : `● READY ${ATTEMPT_DURATIONS[attemptIndex]}s`;
    select.replaceChildren(...modes.map((b) => new Option(b.textContent, b.dataset.mode)));
    select.value = currentMode;
    progress.textContent = `Прогрес раунду: ${attemptIndex + 1} / 6`;
    meter.value = attemptIndex + 1;
    catalog.textContent = `🌐 Каталог: ${tracksCatalog.length} треків`;
  }
  label_(); sync();
  // refresh after every click and whenever a track finishes loading
  document.addEventListener("click", () => setTimeout(sync, 0));
  audio.addEventListener("loadstart", () => setTimeout(sync, 0));
  setInterval(() => { if (document.activeElement !== select) sync(); }, 1000);
})();
