
// Studio v10: country blocklist that filters tracksCatalog, baseCatalog, pools, autocomplete & games
(() => {
  const BLOCK_KEY = "mx_blocked_countries_v10";
  const COUNTRY_OPTIONS = [
    { key: "ru", label: "🇷🇺 Росія", match: ["росія", "russia", "ru", "🇷🇺"] },
    { key: "by", label: "🇧🇾 Білорусь", match: ["білорусь", "belarus", "by", "🇧🇾"] },
    { key: "us", label: "🇺🇸 США", match: ["сша", "usa", "united states", "us", "🇺🇸"] },
    { key: "gb", label: "🇬🇧 Велика Британія", match: ["велика британія", "uk", "britain", "🇬🇧"] },
    { key: "ua", label: "🇺🇦 Україна", match: ["україна", "ukraine", "ua", "🇺🇦"] },
    { key: "kr", label: "🇰🇷 Корея", match: ["корейська", "korea", "kr", "🇰🇷"] },
    { key: "jp", label: "🇯🇵 Японія", match: ["японська", "japan", "jp", "🇯🇵"] },
    { key: "es", label: "🇪🇸 Іспанія", match: ["іспанська", "spain", "es", "🇪🇸"] },
    { key: "fr", label: "🇫🇷 Франція", match: ["французька", "france", "fr", "🇫🇷"] },
    { key: "de", label: "🇩🇪 Німеччина", match: ["німецька", "germany", "de", "🇩🇪"] },
    { key: "it", label: "🇮🇹 Італія", match: ["італійська", "italy", "it", "🇮🇹"] },
    { key: "br", label: "🇧🇷 Бразилія", match: ["португальська", "brazil", "br", "🇧🇷"] },
    { key: "pl", label: "🇵🇱 Польща", match: ["польська", "poland", "pl", "🇵🇱"] },
    { key: "tr", label: "🇹🇷 Туреччина", match: ["турецька", "turkey", "tr", "🇹🇷"] },
    { key: "se", label: "🇸🇪 Швеція", match: ["швеція", "sweden", "se", "🇸🇪"] },
    { key: "nl", label: "🇳🇱 Нідерланди", match: ["нідерланди", "netherlands", "nl", "🇳🇱"] },
    { key: "be", label: "🇧🇪 Бельгія", match: ["бельгія", "belgium", "be", "🇧🇪"] },
    { key: "fi", label: "🇫🇮 Фінляндія", match: ["фінляндія", "finland", "fi", "🇫🇮"] },
    { key: "mx", label: "🇲🇽 Мексика", match: ["мексика", "mexico", "mx", "🇲🇽"] },
    { key: "ar", label: "🇦🇷 Аргентина", match: ["аргентина", "argentina", "ar", "🇦🇷"] },
    { key: "co", label: "🇨🇴 Колумбія", match: ["колумбія", "colombia", "co", "🇨🇴"] },
    { key: "kz", label: "🇰🇿 Казахстан", match: ["казахстан", "kazakhstan", "kz", "🇰🇿"] }
  ];

  function loadBlocked() {
    try {
      const saved = JSON.parse(localStorage.getItem(BLOCK_KEY) || "null");
      if (Array.isArray(saved)) return new Set(saved);
    } catch (_) {}
    return new Set(["ru", "by"]); // default blocklist: RU & BY
  }

  let blocked = loadBlocked();
  window.mxBlockedCountries = blocked;

  function saveBlocked() {
    try { localStorage.setItem(BLOCK_KEY, JSON.stringify([...blocked])); } catch (_) {}
  }

  function isTrackBlocked(tr) {
    if (!tr || !blocked.size) return false;
    const hay = [
      tr.country,
      tr.language,
      tr.flag,
      ...(Array.isArray(tr.categories) ? tr.categories : [])
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    for (const opt of COUNTRY_OPTIONS) {
      if (!blocked.has(opt.key)) continue;
      if (opt.match.some((m) => hay.includes(m))) return true;
    }
    return false;
  }

  window.mxIsTrackBlocked = isTrackBlocked;

  // Snapshot original arrays once so unblocking can restore tracks
  let snapMain = null;
  let snapBase = null;
  let snapExtra = null;

  function captureSnapshots() {
    if (!snapMain && Array.isArray(window.tracksCatalog)) snapMain = [...window.tracksCatalog];
    if (!snapBase && typeof baseCatalog !== "undefined" && Array.isArray(baseCatalog)) snapBase = [...baseCatalog];
    if (!snapExtra && Array.isArray(window.MELODIX_EXTRA_TRACKS)) snapExtra = [...window.MELODIX_EXTRA_TRACKS];
  }

  function applyFilterToArrays() {
    captureSnapshots();
    if (snapMain && Array.isArray(window.tracksCatalog)) {
      const filtered = snapMain.filter((t) => !isTrackBlocked(t));
      window.tracksCatalog.length = 0;
      window.tracksCatalog.push(...filtered);
    }
    if (snapBase && typeof baseCatalog !== "undefined" && Array.isArray(baseCatalog)) {
      const filtered = snapBase.filter((t) => !isTrackBlocked(t));
      baseCatalog.length = 0;
      baseCatalog.push(...filtered);
    }
  }

  // Wrap getPoolByMode so every game mode respects blocked countries
  if (typeof getPoolByMode === "function") {
    const origPool = getPoolByMode;
    getPoolByMode = (mode) => {
      const pool = origPool(mode) || [];
      return pool.filter((t) => !isTrackBlocked(t));
    };
  }

  // Wrap resolvePreview to skip blocked tracks if a preview object is passed
  if (typeof resolvePreview === "function") {
    const origResolve = resolvePreview;
    resolvePreview = async (tr) => {
      if (isTrackBlocked(tr)) return null;
      return origResolve(tr);
    };
  }

  function updateStatusBadge() {
    const railNote = document.querySelector(".rail-note");
    if (!railNote) return;
    let badge = document.getElementById("mx-blocked-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "mx-blocked-badge";
      badge.style.cssText = "margin-top:6px;font-size:11px;font-weight:700;color:var(--coral);";
      railNote.append(badge);
    }
    badge.textContent = blocked.size
      ? `🚫 Заблоковано країн: ${blocked.size}`
      : "✅ Блокування країн вимкнено";
  }

  function openBlockModal() {
    const customList = new Set(
      [...blocked].filter((k) => !COUNTRY_OPTIONS.some((o) => o.key === k))
    );

    const renderBody = () => {
      if (typeof openGame === "function") {
        openGame("Блокування країн");
      }
      const boxEl = document.querySelector("dialog > div");
      if (!boxEl) return;

      const desc = document.createElement("p");
      desc.style.cssText = "font-size:13px;color:var(--mute);margin-bottom:10px;";
      desc.textContent = "Треки вибраних країн не потраплятимуть у раунди, автодоповнення, бліц та дуелі.";
      boxEl.append(desc);

      const grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;";

      COUNTRY_OPTIONS.forEach((opt) => {
        const active = blocked.has(opt.key);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = active ? "btn primary" : "lang-btn";
        btn.style.cssText = "min-height:42px;padding:8px 10px;font-size:13px;margin:0;";
        btn.textContent = (active ? "🚫 " : "") + opt.label;
        btn.onclick = () => {
          if (blocked.has(opt.key)) blocked.delete(opt.key);
          else blocked.add(opt.key);
          saveBlocked();
          renderBody();
        };
        grid.append(btn);
      });
      boxEl.append(grid);

      const customWrap = document.createElement("div");
      customWrap.style.cssText = "display:flex;gap:8px;margin-bottom:10px;";
      const input = document.createElement("input");
      input.className = "field";
      input.style.margin = "0";
      input.placeholder = "Свій тег/країна (напр. сербія)";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn secondary";
      addBtn.style.cssText = "flex:0 0 auto;min-height:48px;margin:0;";
      addBtn.textContent = "+";
      addBtn.onclick = () => {
        const v = input.value.trim().toLowerCase();
        if (!v) return;
        blocked.add(v);
        customList.add(v);
        saveBlocked();
        renderBody();
      };
      customWrap.append(input, addBtn);
      boxEl.append(customWrap);

      if (customList.size) {
        const chips = document.createElement("div");
        chips.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;";
        customList.forEach((tag) => {
          const ch = document.createElement("button");
          ch.type = "button";
          ch.className = "hint-chip";
          ch.style.border = "0";
          ch.textContent = `✕ ${tag}`;
          ch.onclick = () => {
            blocked.delete(tag);
            customList.delete(tag);
            saveBlocked();
            renderBody();
          };
          chips.append(ch);
        });
        boxEl.append(chips);
      }

      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "btn primary full-width";
      applyBtn.textContent = "Застосувати та оновити раунд";
      applyBtn.onclick = () => {
        applyFilterToArrays();
        updateStatusBadge();
        const dlgEl = document.querySelector("dialog");
        if (dlgEl?.open) dlgEl.close();
        if (typeof loadNewRound === "function") loadNewRound();
      };
      boxEl.append(applyBtn);
    };

    renderBody();
  }

  // Add button to left rail
  const railNote = document.querySelector(".rail-note");
  if (railNote && !document.getElementById("mx-block-countries-btn")) {
    const btn = document.createElement("button");
    btn.id = "mx-block-countries-btn";
    btn.type = "button";
    btn.className = "rail-mini-btn";
    btn.style.cssText = "width:100%;margin-top:8px;border-color:color-mix(in srgb, var(--coral) 55%, var(--line));";
    btn.textContent = "🚫 Блок країн";
    btn.onclick = openBlockModal;
    railNote.append(btn);
  }

  // Apply filter after initial catalog & online_catalog merge
  setTimeout(() => {
    applyFilterToArrays();
    updateStatusBadge();
  }, 900);
})();
