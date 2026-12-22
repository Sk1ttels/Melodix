
// Studio v9: automatic online catalog expansion via iTunes Search API (no manual track editing)
(() => {
  const CACHE_KEY = "mx_online_pack_v9";
  const CACHE_TTL = 1000 * 60 * 60 * 24 * 3; // 3 days
  const QUERIES = [
    { q: "ukraine pop rock", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "okean elzy boombox", cat: "ua", lang: "Українська", flag: "🇺🇦" },
    { q: "top hits 2025 2026", cat: "global", lang: "Англійська", flag: "🌍" },
    { q: "indie rock alternative", cat: "global", lang: "Англійська", flag: "🇬🇧" },
    { q: "kpop hits", cat: "asia", lang: "Корейська", flag: "🇰🇷" },
    { q: "anime jpop hits", cat: "asia", lang: "Японська", flag: "🇯🇵" },
    { q: "reggaeton latin hits", cat: "latin", lang: "Іспанська", flag: "🇪🇸" },
    { q: "french italian german hits", cat: "world", lang: "Європа", flag: "🌐" }
  ];

  function getCatalog() {
    if (Array.isArray(window.tracksCatalog)) return window.tracksCatalog;
    try { return tracksCatalog; } catch (_) { return null; }
  }

  function mergeTracks(items) {
    const target = getCatalog();
    if (!Array.isArray(target) || !Array.isArray(items) || !items.length) return 0;
    const seen = new Set(target.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
    let added = 0;
    for (const tr of items) {
      if (!tr || !tr.title || !tr.artist) continue;
      const key = `${String(tr.artist).toLowerCase()}::${String(tr.title).toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      target.push(tr);
      added++;
    }
    if (typeof baseCatalog !== "undefined" && Array.isArray(baseCatalog)) {
      const bSeen = new Set(baseCatalog.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
      for (const tr of items) {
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
      const timer = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, 7000);
      function cleanup() { clearTimeout(timer); delete window[cb]; s.remove(); }
      window[cb] = (data) => { cleanup(); resolve(data); };
      s.src = `${url}&callback=${cb}`;
      s.onerror = () => { cleanup(); reject(new Error("jsonp")); };
      document.body.append(s);
    });
  }

  async function queryItunes(entry) {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(entry.q)}&entity=song&limit=25`;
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

    updateBadge("🌐 Завантажую треки з мережі...");
    const picked = shuffle ? shuffle(QUERIES).slice(0, 5) : QUERIES.slice(0, 5);
    const results = await Promise.all(picked.map(queryItunes));
    const flat = results.flat();
    if (!flat.length) {
      const total = getCatalog()?.length || 0;
      updateBadge(`🎵 Офлайн-каталог: ${total} треків`);
      return;
    }
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: now, tracks: flat })); } catch (_) {}
    const added = mergeTracks(flat);
    const total = getCatalog()?.length || 0;
    updateBadge(`🌐 Онлайн-каталог: ${total} треків (+${added} нових)`);
  }

  // Add a 1-click refresh button inside .rail-note
  const railNote = document.querySelector(".rail-note");
  if (railNote && !document.getElementById("mx-sync-btn")) {
    const btn = document.createElement("button");
    btn.id = "mx-sync-btn";
    btn.type = "button";
    btn.className = "rail-mini-btn";
    btn.style.cssText = "width:100%;margin-top:8px;";
    btn.textContent = "🌐 Оновити треки онлайн";
    btn.onclick = () => syncOnline(true);
    railNote.append(btn);
  }

  setTimeout(() => syncOnline(false), 400);
})();
