// Посилання #artist=Ім’я (зі шпалер Melodix Wallpaper): квіз із пісень цього виконавця. Збережений плейлист гравця не змінюється.
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  let songs = [];
  const pool = getPoolByMode;
  getPoolByMode = (mode) => (mode === "artist" ? songs : pool(mode));

  async function start() {
    if (!location.hash.startsWith("#artist=")) return;
    let names = "";
    try { names = decodeURIComponent(location.hash.slice(8)); } catch (_) {}
    names = names.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 3).join(", ").slice(0, 120);
    history.replaceState(null, "", location.pathname + location.search);
    if (!names) return;
    document.querySelector(".home")?.setAttribute("hidden", "");
    openGame(`🎤 ${names}`);
    const me = game, status = mk("p", L("Збираю пісні...", "Collecting songs..."));
    box.append(status);
    const found = await window.songsByArtist(names);
    if (me !== game) return;
    const seen = new Set();
    songs = found.filter((x) => { const key = x.title.toLowerCase(); return !seen.has(key) && seen.add(key); });
    if (songs.length < 4) return (status.textContent = L("Замало пісень цього виконавця. Обери інший плейлист у меню.", "Too few songs by this artist. Pick another playlist in the menu."));
    ["uk", "en"].forEach((l) => { const keep = uiLang; uiLang = l; t().modes.artist = `🎤 ${names}`; uiLang = keep; });
    window.playlistDetails("artist");
  }
  window.addEventListener("hashchange", start);
  setTimeout(start, 600);
})();
