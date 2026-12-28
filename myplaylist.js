(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const saved = () => store("playlist") || [];
  // the own playlist is a separate list: it plays only when started from this screen
  const pool = getPoolByMode;
  getPoolByMode = (mode) => (mode === "mine" ? saved() : pool(mode));

  const track = (artist, title, i) => ({ id: `my_${i}_${title}`, artist, title, query: `${artist} ${title}`.trim(), categories: ["world"] });
  const clean = (s) => s.replace(/[([][^)\]]*(official|video|audio|lyric|clip|кліп|клип|prem|remaster|4k|hd)[^)\]]*[)\]]/gi, "").split("|")[0].trim();
  const fromLine = (line, i, channel = "") => {
    const text = clean(line);
    const parts = text.split(/\s+[-–—]\s+/);
    return parts.length > 1 ? track(parts[0], parts.slice(1).join(" "), i) : track(channel.replace(/\s*-\s*Topic$/i, ""), text, i);
  };

  // CSV/TSV з будь-якого експортера (TuneMyMusic, Soundiiz, Exportify)
  function fromCsv(text) {
    const first = text.split("\n")[0];
    const sep = first.includes("\t") ? "\t" : first.split(";").length > first.split(",").length ? ";" : ",";
    const rows = [[]];
    let cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === sep) { rows.at(-1).push(cell); cell = ""; }
      else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
      else cell += c;
    }
    rows.at(-1).push(cell);
    const head = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());
    const title = ["track name", "title", "track", "name", "song"].map((h) => head.indexOf(h)).find((i) => i >= 0);
    const artist = head.findIndex((h) => h.startsWith("artist"));
    if (title === undefined || artist < 0) return [];
    return rows.slice(1).filter((r) => r[title]).slice(0, 500).map((r, i) => track((r[artist] || "").split(/[;,]/)[0], r[title], i));
  }

  const fromText = (text) => text.split("\n").filter((l) => l.trim()).slice(0, 500).map((l, i) => fromLine(l, i));

  const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
  const fromItunes = (x) => ({ ...track(x.artistName, x.trackName, x.trackId), previewUrl: x.previewUrl, cover: (x.artworkUrl100 || "").replace("100x100", "400x400"), year: (x.releaseDate || "").slice(0, 4) });

  // альбом чи виконавець з Apple Music читаються напряму
  async function fromApple(id, country) {
    const data = await get(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=100&country=${/^[a-z]{2}$/.test(country) ? country : "us"}`);
    const found = (data?.results || []).filter((x) => x.kind === "song" && x.previewUrl).map(fromItunes);
    if (!found.length) throw new Error(L("Не вдалося отримати пісні за цим посиланням.", "Could not get songs from this link."));
    return found;
  }

  const SERVICES = [
    [/spotify\.|spoti\.fi/, "Spotify"],
    [/(music|itunes)\.apple\.com/, "Apple Music"],
    [/youtube\.com|youtu\.be/, "YouTube"],
    [/deezer\./, "Deezer"],
    [/soundcloud\.com/, "SoundCloud"],
    [/tidal\.com/, "Tidal"],
    [/music\.amazon\./, "Amazon Music"],
  ];

  async function fromArtists(text) {
    const found = [];
    for (const name of text.split(",").map((s) => s.trim()).filter(Boolean)) {
      const data = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=25`);
      (data?.results || []).filter((x) => x.previewUrl).forEach((x) => found.push(fromItunes(x)));
    }
    return found;
  }
  window.songsByArtist = fromArtists;

  function menu() {
    openGame(L("Свій плейлист", "Your playlist"));
    const status = mk("p", "", "import-status");
    // the message has to appear where the person is looking, not below the fold
    const say = (text) => { status.textContent = text; status.scrollIntoView({ block: "nearest" }); };
    const keep = (tracks) => {
      if (tracks.length < 4) return say(L("Потрібно щонайменше 4 пісні", "At least 4 songs are needed"));
      store("playlist", tracks);
      menu();
    };
    const run = async (job) => {
      const me = game;
      say(L("Збираю...", "Building..."));
      try { const tracks = await job(); if (tracks && me === game) keep(tracks); } catch (e) { say(e.message); }
    };
    const count = saved().length;
    if (count) {
      (t().modes.mine = L("🎧 Мій плейлист", "🎧 My playlist"));
      const remove = mk("button", L("🗑 Видалити мій плейлист", "🗑 Delete my playlist"), "btn secondary full-width", () => {
        if (!confirm(L("Видалити свій плейлист?", "Delete your playlist?"))) return;
        store("playlist", []);
        menu();
      });
      box.append(
        mk("button", L(`▶ Грати (${count} пісень)`, `▶ Play (${count} songs)`), "btn primary full-width", () => window.playlistDetails("mine")),
        remove,
        mk("p", L("Твій плейлист грає лише тоді, коли запускаєш його тут. В інших режимах звичайні пісні.", "Your playlist plays only when you start it here. Other modes use the regular songs.")));
    }
    const field = Object.assign(mk("input", "", "field"), { placeholder: L("Посилання або артисти через кому", "A link, or artists separated by commas") });
    const help = mk("div", "", "link-help");
    const lines = Object.assign(document.createElement("textarea"), { className: "field", rows: 5, placeholder: L("Або список: Артист - Назва, кожна пісня з нового рядка", "Or a list: Artist - Title, one per line") });
    const file = Object.assign(document.createElement("input"), { type: "file", accept: ".csv,.tsv,.txt", className: "field" });
    file.onchange = () => file.files[0] && run(async () => {
      const text = await file.files[0].text(), rows = fromCsv(text);
      return rows.length || !/\.txt$/i.test(file.files[0].name) ? rows : fromText(text);
    });

    // сервіс, який не віддає плейлисти сайтам: допомагаємо перенести їх файлом
    function guide(link) {
      const name = SERVICES.find(([re]) => re.test(link))?.[1] || L("Цей сервіс", "This service");
      const open_ = Object.assign(mk("a", L("📋 Скопіювати посилання й відкрити TuneMyMusic", "📋 Copy the link and open TuneMyMusic"), "btn primary full-width"), { href: "https://www.tunemymusic.com/", target: "_blank", rel: "noopener" });
      open_.onclick = () => { navigator.clipboard?.writeText(link).catch(() => {}); };
      say("");
      help.replaceChildren(
        mk("p", L(`${name} не дає нашому сайту читати плейлист напряму. Перенеси його файлом:`, `${name} does not let our site read the playlist. Move it as a file:`)),
        open_,
        mk("p", L(`1. У TuneMyMusic обери ${name} і свій плейлист.`, `1. In TuneMyMusic choose ${name} and your playlist.`)),
        mk("p", L("2. Куди перенести: «Файл», формат CSV.", "2. Destination: “File”, CSV format.")),
        mk("p", L("3. Завантаж цей файл тут, трохи нижче.", "3. Upload that file here, just below.")));
    }

    const add = () => {
      help.replaceChildren();
      const text = field.value.trim();
      if (!text) return say(L("Встав посилання або напиши артистів", "Paste a link or type artists"));
      const link = text.match(/https?:\/\/\S+/)?.[0]; // «Поділитися» часто додає назву перед посиланням
      if (!link) return run(() => fromArtists(text));
      let url;
      try { url = new URL(link); } catch (_) { return say(L("Це посилання не читається", "This link cannot be read")); }
      const id = /^(music|itunes)\.apple\.com$/.test(url.hostname) && url.pathname.match(/\/(?:album|artist|song)\/(?:[^/]+\/)?(?:id)?(\d+)/)?.[1];
      if (id) return run(() => fromApple(id, url.pathname.split("/")[1]));
      guide(link);
    };
    field.onkeydown = (e) => { if (e.key === "Enter") add(); };

    box.append(
      mk("h3", L("Додати музику", "Add music")), field,
      mk("button", L("Додати", "Add"), "btn secondary full-width", add),
      mk("p", L("Spotify, Apple Music, YouTube Music, Deezer, SoundCloud та інші. Альбоми й артисти з Apple Music додаються одразу, решта через файл.", "Spotify, Apple Music, YouTube Music, Deezer, SoundCloud and others. Apple Music albums and artists are added at once, the rest through a file."), "hint"),
      status, help,
      mk("h3", L("Файл зі списком (CSV або TXT)", "A list file (CSV or TXT)")), file,
      mk("h3", L("Свій список", "Your list")), lines,
      mk("button", L("Додати список", "Add list"), "btn secondary full-width", () => keep(fromText(lines.value))));
  }
  document.querySelectorAll("nav.games button")[4].onclick = () => menu();

})();
