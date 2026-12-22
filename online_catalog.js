// Studio v11: large online catalog expansion via iTunes Search API + blocklist awareness
(() => {
  const CACHE_KEY = "mx_online_pack_v11";
  const CACHE_TTL = 1000 * 60 * 60 * 24 * 14; // 14 days
  const QUERIES = [
    { q: "ukraine pop rock hits", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "okean elzy boombox hardkiss", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "kalush go_a kazka jerry heil", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "ukrainian indie hip hop", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "billboard hot 100 hits", cat: "global", lang: "Англійська", flag: "🇺🇸" },
    { q: "uk top 40 pop hits", cat: "global", lang: "Англійська", flag: "🇬🇧" },
    { q: "indie rock alternative classics", cat: "global", lang: "Англійська", flag: "🇬🇧" },
    { q: "electronic house edm anthems", cat: "global", lang: "Англійська", flag: "🌍" },
    { q: "hip hop rap classics", cat: "global", lang: "Англійська", flag: "🇺🇸" },
    { q: "80s 90s 2000s throwbacks", cat: "global", lang: "Англійська", flag: "💿" },
    { q: "kpop hits bts blackpink twice", cat: "asia", lang: "Корейська", flag: "🇰🇷" },
    { q: "anime jpop yoasobi lisa ado", cat: "asia", lang: "Японська", flag: "🇯🇵" },
    { q: "reggaeton latin pop bad bunny", cat: "latin", lang: "Іспанська", flag: "🇪🇸" },
    { q: "french chanson electro hits", cat: "world", lang: "Французька", flag: "🇫🇷" },
    { q: "italian pop rock hits", cat: "world", lang: "Італійська", flag: "🇮🇹" },
    { q: "german rock pop hits", cat: "world", lang: "Німецька", flag: "🇩🇪" },
    { q: "polish indie pop hits", cat: "world", lang: "Польська", flag: "🇵🇱" },
    { q: "brazilian funk pop hits", cat: "world", lang: "Португальська", flag: "🇧🇷" },
    { q: "turkish pop hits", cat: "world", lang: "Турецька", flag: "🇹🇷" },
    { q: "eurovision winners classics", cat: "world", lang: "Європа", flag: "🌐" }
  ];

  function getCatalog() {
    if (Array.isArray(window.tracksCatalog)) return window.tracksCatalog;
    try { return tracksCatalog; } catch (_) { return null; }
  }

  function mergeTracks(items) {
    const target = getCatalog();
    if (!Array.isArray(target) || !Array.isArray(items) || !items.length) return 0;
    const isBlocked = typeof window.mxIsTrackBlocked === "function" ? window.mxIsTrackBlocked : () => false;
    const seen = new Set(target.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
    let added = 0;
    for (const tr of items) {
      if (!tr || !tr.title || !tr.artist || isBlocked(tr)) continue;
      const key = `${String(tr.artist).toLowerCase()}::${String(tr.title).toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      target.push(tr);
      added++;
    }
    if (typeof baseCatalog !== "undefined" && Array.isArray(baseCatalog)) {
      const bSeen = new Set(baseCatalog.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
      for (const tr of items) {
        if (isBlocked(tr)) continue;
        const key = `${String(tr.artist).toLowerCase()}::${String(tr.title).toLowerCase()}`;
        if (!bSeen.has(key)) {
          bSeen.add(key);
          baseCatalog.push(tr);
        }
      }
    }
    return added;
  }

  function updateBadge(text) {
    const railNote = document.querySelector(".rail-note");
    if (!railNote) return;
    let info = document.getElementById("mx-catalog-count");
    if (!info) {
      info = document.createElement("div");
      info.id = "mx-catalog-count";
      info.style.cssText = "margin-top:8px;font-size:11px;font-weight:700;color:var(--mint);";
      railNote.append(info);
    }
    info.textContent = text;
  }

  function fetchJsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = "mx_cb_" + Math.random().toString(36).slice(2);
      const s = document.createElement("script");
      const timer = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, 8000);
      function cleanup() { clearTimeout(timer); delete window[cb]; s.remove(); }
      window[cb] = (data) => { cleanup(); resolve(data); };
      s.src = `${url}&callback=${cb}`;
      s.onerror = () => { cleanup(); reject(new Error("jsonp")); };
      document.body.append(s);
    });
  }

  async function queryItunes(entry) {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(entry.q)}&entity=song&limit=50`;
    let data = null;
    try {
      const res = await fetch(url);
      if (res.ok) data = await res.json();
    } catch (_) {}
    if (!data) {
      try { data = await fetchJsonp(url); } catch (_) {}
    }
    const rows = Array.isArray(data?.results) ? data.results : [];
    return rows
      .filter((r) => r.trackName && r.artistName && r.previewUrl)
      .map((r) => ({
        id: "on_" + r.trackId,
        title: r.trackName,
        artist: r.artistName,
        previewUrl: r.previewUrl,
        cover: (r.artworkUrl100 || "").replace("100x100", "400x400"),
        year: Number((r.releaseDate || "").slice(0, 4)) || 2022,
        genre: r.primaryGenreName || "Pop",
        language: entry.lang,
        country: entry.lang,
        flag: entry.flag,
        categories: entry.cat === "world" ? ["world"] : ["world", entry.cat],
        query: `${r.artistName} ${r.trackName}`
      }));
  }

  async function syncOnline(force = false) {
    const now = Date.now();
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (_) {}

    if (!force && cached && Array.isArray(cached.tracks) && now - cached.ts < CACHE_TTL) {
      const added = mergeTracks(cached.tracks);
      const total = getCatalog()?.length || 0;
      updateBadge(`🌐 Онлайн-каталог: ${total} треків (кеш +${added})`);
      return;
    }

    updateBadge("🌐 Завантажую великий каталог з мережі...");
    const picked = shuffle ? shuffle(QUERIES).slice(0, 12) : QUERIES.slice(0, 12);
    const results = await Promise.all(picked.map(queryItunes));
    const flat = results.flat();
    if (!flat.length) {
      const total = getCatalog()?.length || 0;
      updateBadge(`🎵 Каталог: ${total} треків`);
      return;
    }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: now, tracks: flat })); } catch (_) {}
    const added = mergeTracks(flat);
    const total = getCatalog()?.length || 0;
    updateBadge(`🌐 Онлайн-каталог: ${total} треків (+${added} нових)`);
  }

  window.mxSyncOnlineCatalog = syncOnline;

  const railNote = document.querySelector(".rail-note");
  if (railNote && !document.getElementById("mx-sync-btn")) {
    const btn = document.createElement("button");
    btn.id = "mx-sync-btn";
    btn.type = "button";
    btn.className = "rail-mini-btn";
    btn.style.cssText = "width:100%;margin-top:8px;";
    btn.textContent = "🌐 Завантажити ще треки (500+)";
    btn.onclick = () => syncOnline(true);
    railNote.append(btn);
  }

  setTimeout(() => syncOnline(false), 500);
})();
