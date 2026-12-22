// Studio v13: green artist-match highlight when guessing the right artist but wrong track
(() => {
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
      .replace(/\b(feat\.?|ft\.?|vs\.?|with|and|х|и)\b/gi, ",")
      .replace(/[^\p{L}\p{N},]+/gu, " ")
      .trim();

  function splitArtists(raw) {
    return norm(raw)
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x.length >= 2);
  }

  function extractArtistPart(attemptText) {
    const clean = String(attemptText || "").replace(/^[✖❌✓✔⏭]+\s*/u, "").trim();
    const parts = clean.split(/\s+[—–-]\s+/);
    return parts.length > 1 ? parts[0] : clean;
  }

  function isArtistMatch(attemptText, track) {
    if (!track || !track.artist) return false;
    const targetArtists = splitArtists(track.artist);
    if (!targetArtists.length) return false;

    const guessArtist = extractArtistPart(attemptText);
    const guessArtists = splitArtists(guessArtist);
    const pool = guessArtists.length ? guessArtists : [norm(guessArtist)].filter(Boolean);

    return targetArtists.some((ta) =>
      pool.some((ga) => ga === ta || (ta.length >= 4 && ga.includes(ta)) || (ga.length >= 4 && ta.includes(ga)))
    );
  }

  function showArtistToast(artistName) {
    const existing = document.querySelector(".mx-artist-toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "toast mx-artist-toast";
    toast.style.background = "var(--mint)";
    toast.style.color = "#07100a";
    toast.textContent = `🎤 Виконавець вгаданий: ${artistName}! Тепер шукай трек.`;
    document.body.append(toast);
    setTimeout(() => toast.remove(), 2600);
  }

  let lastNotifiedKey = "";

  function scanAttempts() {
    const track = typeof currentTrack !== "undefined" ? currentTrack : null;
    const list = document.getElementById("attempts-list");
    if (!track || !list) return;

    const items = [...list.querySelectorAll(".attempt-item")];
    let matchedAny = false;

    items.forEach((el, idx) => {
      const txt = (el.textContent || "").trim();
      if (!txt) return;
      const isWin = el.classList.contains("win") || txt.startsWith("✓") || txt.startsWith("✔");
      if (isWin) {
        el.classList.remove("artist-hit");
        delete el.dataset.artistBadge;
        return;
      }
      if (isArtistMatch(txt, track)) {
        matchedAny = true;
        el.classList.remove("wrong");
        el.classList.add("artist-hit");
        el.dataset.artistBadge = "🎤 Виконавець";
        const key = `${track.id || track.title}::${idx}::${txt}`;
        if (key !== lastNotifiedKey) {
          lastNotifiedKey = key;
          showArtistToast(track.artist);
        }
      }
    });

    const status = document.getElementById("status-text");
    if (matchedAny && status && typeof roundFinished !== "undefined" && !roundFinished) {
      if (!/виконавець/i.test(status.textContent || "")) {
        status.innerHTML = `🎤 <b style="color:var(--mint)">Виконавець вгаданий!</b> Спробуй інший трек цього виконавця.`;
      }
    }
  }

  // Also highlight matching artists inside autocomplete dropdown
  function highlightAutocomplete() {
    const track = typeof currentTrack !== "undefined" ? currentTrack : null;
    const ac = document.getElementById("autocomplete");
    if (!track || !ac || !ac.classList.contains("show")) return;
    ac.querySelectorAll(".autocomplete-item").forEach((item) => {
      const txt = item.textContent || "";
      const hit = isArtistMatch(txt, track);
      item.classList.toggle("artist-hint", hit);
    });
  }

  const list = document.getElementById("attempts-list");
  if (list) {
    new MutationObserver(() => {
      setTimeout(scanAttempts, 20);
    }).observe(list, { childList: true, subtree: true, characterData: true });
  }

  const ac = document.getElementById("autocomplete");
  if (ac) {
    new MutationObserver(() => {
      setTimeout(highlightAutocomplete, 10);
    }).observe(ac, { childList: true, attributes: true });
  }

  setInterval(scanAttempts, 300);
})();
