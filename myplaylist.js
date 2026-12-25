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

  // CSV exported from Spotify with Exportify
  function fromCsv(text) {
    const rows = [[]];
    let cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
      else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
      else cell += c;
    }
    rows.at(-1).push(cell);
    const head = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());
    const title = head.indexOf("track name"), artist = head.findIndex((h) => h.startsWith("artist name"));
    if (title < 0 || artist < 0) return [];
    return rows.slice(1).filter((r) => r[title]).map((r, i) => track((r[artist] || "").split(/[;,]/)[0], r[title], i));
  }

  async function fromYouTube(link) {
    const list = new URL(link).searchParams.get("list");
    if (!list) throw new Error(L("У посиланні немає плейлиста (list=...)", "The link has no playlist (list=...)"));
    if (typeof YOUTUBE_API_KEY === "undefined" || !YOUTUBE_API_KEY) throw new Error(L("Для YouTube треба вписати YOUTUBE_API_KEY у config.js", "Add YOUTUBE_API_KEY to config.js for YouTube"));
    const found = [];
    let page = "";
    do {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(list)}&key=${YOUTUBE_API_KEY}&pageToken=${page}`);
      if (!res.ok) throw new Error(L("YouTube не віддав плейлист. Він має бути відкритим, а ключ дійсним.", "YouTube refused. The playlist must be public and the key valid."));
      const data = await res.json();
      data.items.forEach(({ snippet: s }) => {
        if (!/^(Private|Deleted) video$/.test(s.title)) found.push(fromLine(s.title, found.length, s.videoOwnerChannelTitle || ""));
      });
      page = data.nextPageToken || "";
    } while (page && found.length < 200);
    return found;
  }

  async function fromArtists(text) {
    const found = [];
    for (const name of text.split(",").map((s) => s.trim()).filter(Boolean)) {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=25`;
      const data = await fetch(url).then((r) => r.json()).catch(() => jsonp(url)).catch(() => null);
      (data?.results || []).filter((x) => x.previewUrl).forEach((x) => found.push({ ...track(x.artistName, x.trackName, x.trackId), previewUrl: x.previewUrl, cover: (x.artworkUrl100 || "").replace("100x100", "400x400"), year: (x.releaseDate || "").slice(0, 4) }));
    }
    return found;
  }

  function menu() {
    open(L("Свій плейлист", "Your playlist"));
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
    const link = Object.assign(mk("input", "", "field"), { placeholder: L("Посилання на плейлист YouTube", "YouTube playlist link") });
    const artists = Object.assign(mk("input", "", "field"), { placeholder: L("Артисти через кому", "Artists, separated by commas") });
    const lines = Object.assign(document.createElement("textarea"), { className: "field", rows: 5, placeholder: L("Або список: Артист - Назва, кожна пісня з нового рядка", "Or a list: Artist - Title, one per line") });
    const file = Object.assign(document.createElement("input"), { type: "file", accept: ".csv", className: "field" });
    file.onchange = () => file.files[0] && run(async () => fromCsv(await file.files[0].text()));
    box.append(
      mk("h3", "YouTube"), link,
      mk("button", L("Додати з YouTube", "Import from YouTube"), "btn secondary full-width", () => run(() => {
        if (/spotify\.com/.test(link.value)) throw new Error(L("Посилання Spotify не підтримуються. Скористайся файлом CSV, артистами або своїм списком.", "Spotify links are not supported. Use a CSV file, artists or your own list."));
        if (!/youtu/.test(link.value)) throw new Error(L("Встав посилання YouTube", "Paste a YouTube link"));
        return fromYouTube(link.value.trim());
      })),
      status,
      mk("h3", L("Файл CSV", "CSV file")), mk("p", L("Плейлист, збережений у CSV (наприклад, через exportify.net).", "A playlist saved as CSV (for example with exportify.net).")), file,
      mk("h3", L("Артисти", "Artists")), artists,
      mk("button", L("Зібрати за артистами", "Build from artists"), "btn secondary full-width", () => run(() => fromArtists(artists.value))),
      mk("h3", L("Свій список", "Your list")), lines,
      mk("button", L("Додати список", "Add list"), "btn secondary full-width", () => keep(lines.value.split("\n").filter((l) => l.trim()).map((l, i) => fromLine(l, i)))),
      );
  }
  document.querySelectorAll("nav.games button")[4].onclick = () => menu();

})();
