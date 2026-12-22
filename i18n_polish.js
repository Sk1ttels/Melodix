// Studio v12: UI consistency, UK/EN polish & status clarity
(() => {
  const DICT = {
    uk: {
      advice: "Порада: спочатку слухай 0.5s–2s, а підказки бери лише коли впевнений у вайбі.",
      progress: "Прогрес раунду",
      pulse: "Stage Pulse: синхронізація з плеєром",
      sound: "🔊 Звук",
      next: "↻ Новий",
      keys: "⌨️ Клавіші",
      sync: "🌐 Завантажити ще треки (500+)",
      block: "🚫 Блок країн",
      games: "🎮 Ігри"
    },
    en: {
      advice: "Tip: listen to 0.5s–2s first, and spend hints only when you feel the vibe.",
      progress: "Round progress",
      pulse: "Stage Pulse: synced with player",
      sound: "🔊 Sound",
      next: "↻ Next",
      keys: "⌨️ Keys",
      sync: "🌐 Fetch more tracks (500+)",
      block: "🚫 Country block",
      games: "🎮 Games"
    }
  };

  function getLang() {
    const active = document.querySelector(".ui-lang-btn.active");
    const lang = (active?.dataset?.lang || "uk").toLowerCase();
    return lang === "en" ? "en" : "uk";
  }

  function applyPolish() {
    const d = DICT[getLang()];
    const note = document.querySelector(".rail-note");
    if (note && note.firstChild && note.firstChild.nodeType === Node.TEXT_NODE) {
      // keep grid/meters/badges intact
    }
    const meterLbl = note?.querySelector(".rail-meter-row span");
    if (meterLbl) meterLbl.textContent = d.progress;

    const pulseTxt = document.querySelector("#mx-rail-pulse span");
    if (pulseTxt) pulseTxt.textContent = d.pulse;

    const syncBtn = document.getElementById("mx-sync-btn");
    if (syncBtn && !syncBtn.dataset.busy) syncBtn.textContent = d.sync;

    const blockBtn = document.getElementById("mx-block-countries-btn");
    if (blockBtn) blockBtn.textContent = d.block;

    // Clarify duplicate summary/sound label under vinyl if present
    document.querySelectorAll(".player-controls .sound summary").forEach((el) => {
      if (/звук|sound/i.test(el.textContent || "")) {
        el.textContent = getLang() === "en" ? "🎚 Volume" : "🎚 Гучність";
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".ui-lang-btn")) {
      setTimeout(applyPolish, 50);
    }
  });
  setTimeout(applyPolish, 400);
})();
