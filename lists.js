(() => {
  const has = (t, re) => re.test(t.genre || "");
  const by = (names) => { const set = new Set(names.split(";").map((n) => n.toLowerCase())); return (t) => set.has(t.artist.toLowerCase()); };
  const builtIn = (t) => !String(t.id).startsWith("bg_");
  const classic = by("Queen;Michael Jackson;ABBA;The Beatles;Nirvana;Madonna;Elton John;AC/DC;Bon Jovi;a-ha;Eurythmics;Depeche Mode;Metallica;Santana;Воплі Відоплясова;Скрябін");
  const rock = by("Queen;Nirvana;Linkin Park;Arctic Monkeys;The Killers;AC/DC;Metallica;Green Day;Red Hot Chili Peppers;Coldplay;Imagine Dragons;Океан Ельзи;Бумбокс;Скрябін;The Hardkiss;Друга Ріка;Антитіла");
  const rap = by("Eminem;Drake;Kendrick Lamar;Travis Scott;50 Cent;Post Malone;alyona alyona;Kalush;SKOFKA");
  const pop = by("Taylor Swift;Ed Sheeran;Dua Lipa;Ariana Grande;Bruno Mars;Lady Gaga;Katy Perry;Harry Styles;Olivia Rodrigo;Sabrina Carpenter;Rihanna;Adele;The Weeknd;Billie Eilish;Miley Cyrus");
  const LISTS = [
    ["lite", "🔥 Хіти", "🔥 Hits", builtIn],
    ["classic", "📻 Класика", "📻 Classics", classic],
    ["pop", "🎤 Поп", "🎤 Pop", (t) => pop(t) || has(t, /pop|поп/i)],
    ["rock", "🎸 Рок", "🎸 Rock", (t) => rock(t) || has(t, /rock|metal|alternative|рок/i)],
    ["rap", "🔊 Реп", "🔊 Rap", (t) => rap(t) || has(t, /hip.?hop|rap|реп/i)],
    ["chart", "📈 У чартах", "📈 Charts", () => false],   // ці три наповнює live.js
    ["new", "🆕 Новинки", "🆕 New", () => false],
    ["tiktok", "🎵 TikTok", "🎵 TikTok", () => false],
  ];
  // names for the app's own labels, in both languages
  const lang = uiLang;
  ["uk", "en"].forEach((l) => { uiLang = l; LISTS.forEach(([id, uk, en]) => (t().modes[id] = l === "uk" ? uk : en)); });
  uiLang = lang;

  const pool = getPoolByMode;
  getPoolByMode = (mode) => {
    const list = LISTS.find((x) => x[0] === mode);
    if (!list) return pool(mode);
    const found = tracksCatalog.filter(list[3]);
    return found.length >= 5 ? found : tracksCatalog.filter(builtIn);
  };

  const bar = mk("div", "", "lists");
  const mark = () => bar.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.list === currentMode));
  LISTS.forEach(([id]) => {
    const choose = () => {
      if (window.live?.pending(id)) return window.live.wait(id, () => { dlg.close(); choose(); });
      currentMode = id; playType = "endless"; applyUILanguage(); loadNewRound(); mark();
    };
    // a hidden mode button keeps the genre menu in step
    const hidden = mk("button", t().modes[id], "mode-btn", choose);
    hidden.dataset.mode = id;
    document.getElementById("modes").append(hidden);
    const chip = mk("button", t().modes[id], "chip", choose);
    chip.dataset.list = id;
    bar.append(chip);
  });
  const names = () => bar.querySelectorAll("button").forEach((b) => (b.textContent = t().modes[b.dataset.list]));
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", names));
  document.addEventListener("click", () => setTimeout(mark, 0));
  document.addEventListener("change", () => setTimeout(mark, 0));
  document.querySelector(".card").prepend(bar);
  mark();
})();
