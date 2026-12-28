// Щоденне оновлення: зранку кожен режим отримує пісні з сьогоднішніх чартів і нову добірку з каталогу
(() => {
  const { day, feed, deezer, dedupe } = window.live;
  const genre = (id) => () => feed(`us/rss/topsongs/limit=100/genre=${id}`);
  // російських пісень в українському чарті не беремо: лише відомі артисти або українські літери
  const UA = [...window.artistNames.ua, "KLER", "Ostap Drivko", "Alena Omargalieva", "DNK", "Анна Трінчер", "Golubenko", "Nikow", "CHEEV", "FIЇNKA", "YARMAK", "MAX BARSKIH", "Volodymyr Dantes"];
  const ukrainian = (x) => (/[іїєґ]/i.test(`${x.artist} ${x.title}`) && !/[ыэъё]/i.test(`${x.artist} ${x.title}`)) || UA.some((n) => window.sameArtist(x.artist, n));
  // «Класика» не має чарту, тому щодня беремо чотирьох інших легендарних артистів
  const LEGENDS = "Queen;Michael Jackson;ABBA;The Beatles;Nirvana;Madonna;Elton John;AC/DC;Bon Jovi;a-ha;Eurythmics;Depeche Mode;Metallica;Santana;Скрябін;The Rolling Stones;Pink Floyd;Led Zeppelin;Guns N' Roses;Aerosmith;Scorpions;Deep Purple;The Police;Phil Collins;George Michael;Wham!;Whitney Houston;Tina Turner;Cher;Prince;Stevie Wonder;David Bowie;Fleetwood Mac;Eagles;Bee Gees;Boney M.;Modern Talking;Duran Duran;Roxette;Europe;Toto;Journey;Foreigner;The Cure;Pet Shop Boys;Cyndi Lauper;U2;Воплі Відоплясова".split(";");
  const legends = () => {
    const n = Math.floor(Date.parse(day()) / 864e5) * 4;
    return [0, 1, 2, 3].map((i) => LEGENDS[(n + i) % LEGENDS.length]);
  };
  const SOURCES = {
    classic: [0, 1, 2, 3].map((i) => () => window.live.artist(legends()[i])),
    pop: [genre(14)],
    rock: [genre(21), genre(20)],
    rap: [genre(18)],
    latin: [genre(12)],
    asia: [genre(51), genre(27)],
    global: [() => feed("us/rss/topsongs/limit=50"), () => feed("gb/rss/topsongs/limit=50")],
    ua: [async () => (await deezer(1362526495)).filter(ukrainian), async () => (await feed("ua/rss/topsongs/limit=100")).filter(ukrainian)],
  };
  const LIMIT = 60; // свіжих пісень на режим
  const MODES = ["lite", "classic", "pop", "rock", "rap", "ua", "asia", "latin", "global", "world", "guess_lang"];
  const language = (x) => {
    const s = `${x.artist} ${x.title}`;
    return /[\u3040-\u30ff]/.test(s) ? "Японська" : /[\uac00-\ud7af]/.test(s) ? "Корейська" : /[іїєґ]/i.test(x.title) ? "Українська" : undefined;
  };

  let fresh = {}, loaded = "", busy = false;

  // «bg_» тримає ці пісні поза щоденними іграми, де список має бути однаковий для всіх
  function apply(data) {
    for (let i = FALLBACK_TRACKS.length - 1; i >= 0; i--) if (String(FALLBACK_TRACKS[i].id).startsWith("bg_day_")) FALLBACK_TRACKS.splice(i, 1);
    fresh = {};
    const cats = { ua: ["ua", "world"], asia: ["asia", "world"], latin: ["latin", "world"], global: ["global", "world"] };
    Object.entries(data).forEach(([mode, list]) => {
      fresh[mode] = list.map((x) => ({ ...x, id: `bg_day_${mode}_${x.id}`, categories: cats[mode] || ["world"], language: language(x) }));
    });
    FALLBACK_TRACKS.push(...dedupe(Object.values(fresh).flat()));
    fresh.lite = fresh.global;
    fresh.world = dedupe(Object.keys(SOURCES).flatMap((m) => (fresh[m] || []).slice(0, 10)));
    memo.clear();
    window.live.refresh();
  }

  // кожен режим оновлюється окремо: якщо одне джерело мовчить, решта вже має нові пісні
  async function update() {
    const today = day();
    if (busy || loaded === today) return;
    busy = true;
    try {
      const saved = store("fresh") || {}, data = saved.data || {}, days = saved.days || {};
      apply(data); // доки вантажаться нові, грають учорашні
      const need = Object.keys(SOURCES).filter((mode) => days[mode] !== today);
      const worker = async () => {
        while (need.length) {
          const mode = need.shift();
          const parts = await Promise.all(SOURCES[mode].map((f) => f().catch(() => [])));
          // по черзі з кожного джерела, щоб жодне не витіснило інше
          const list = dedupe(Array.from({ length: 100 }, (_, i) => parts.map((p) => p[i])).flat().filter(Boolean)).slice(0, LIMIT);
          if (!list.length) continue;
          data[mode] = list;
          days[mode] = today;
          try { store("fresh", { days, data }); } catch (_) {}
          apply(data);
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      // чого не вистачило, спробуємо під час наступної перевірки
      if (Object.keys(SOURCES).every((mode) => days[mode] === today)) loaded = today;
    } finally { busy = false; }
  }

  // добірка дня: свіжі пісні та частина каталогу, яка щодня інша
  const memo = new Map();
  const pool = getPoolByMode;
  getPoolByMode = (mode) => {
    const all = pool(mode);
    if (playType === "daily" || !MODES.includes(mode)) return all;
    const key = `${day()}|${all.length}`, saved = memo.get(mode);
    if (saved?.key === key) return saved.list;
    const rest = dedupe(all.filter((x) => !String(x.id).startsWith("bg_day_") || mode === "guess_lang"));
    const size = Math.min(150, Math.max(40, Math.ceil(rest.length / 2)));
    const picked = rest.map((x) => [hashString(`${day()}|${x.artist}|${x.title}`), x]).sort((a, b) => a[0] - b[0]).slice(0, size).map((x) => x[1]);
    const list = dedupe([...(fresh[mode] || []), ...picked]);
    memo.set(mode, { key, list });
    return list;
  };

  let current = day();
  const check = () => {
    if (day() !== current) { current = day(); window.live.renew(); }
    update();
  };
  setTimeout(update, 2000);
  setInterval(check, 6e5);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
