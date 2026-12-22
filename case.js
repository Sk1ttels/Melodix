// Studio v12: working Cassette/Case gacha modal, rewards & HUD sync
(() => {
  const STATE_KEY = "mx_cassette_state_v12";
  const CASE_COST_COINS = 100;

  const CASE_POOL = [
    { id: "coins_250", label: "+250 очок", rarity: "common", weight: 38, apply: (s) => { s.bonusScore += 250; } },
    { id: "skip_token", label: "+1 Skip-жетон", rarity: "common", weight: 28, apply: (s) => { s.skips += 1; } },
    { id: "cassette_1", label: "+1 Касета", rarity: "rare", weight: 15, apply: (s) => { s.cassettes += 1; } },
    { id: "badge_vinyl", label: "Значок «Вініл»", rarity: "rare", weight: 10, apply: (s) => { if (!s.badges.includes("vinyl")) s.badges.push("vinyl"); } },
    { id: "skin_tape", label: "Скін «Tape»", rarity: "epic", weight: 6, apply: (s) => { if (!s.skins.includes("tape")) s.skins.push("tape"); } },
    { id: "pack_world", label: "Бонус +500 очок", rarity: "legendary", weight: 3, apply: (s) => { s.bonusScore += 500; } }
  ];

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          cassettes: Number.isFinite(raw.cassettes) ? raw.cassettes : 1,
          skips: Number.isFinite(raw.skips) ? raw.skips : 0,
          bonusScore: Number.isFinite(raw.bonusScore) ? raw.bonusScore : 0,
          badges: Array.isArray(raw.badges) ? raw.badges : [],
          skins: Array.isArray(raw.skins) ? raw.skins : [],
          rolling: false
        };
      }
    } catch (_) {}
    return { cassettes: 1, skips: 0, bonusScore: 0, badges: [], skins: [], rolling: false };
  }

  const state = loadState();
  window.mxCassetteState = state;

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify({
        cassettes: state.cassettes,
        skips: state.skips,
        bonusScore: state.bonusScore,
        badges: state.badges,
        skins: state.skins
      }));
    } catch (_) {}
  }

  function pickWeighted(pool) {
    const total = pool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return pool[0];
  }

  function getScore() {
    const el = document.getElementById("score");
    if (el) {
      const n = Number(String(el.textContent || "").replace(/[^\d-]/g, ""));
      if (Number.isFinite(n)) return n;
    }
    return Number(localStorage.getItem("melodix_score") || 0);
  }

  function setScore(val) {
    const safe = Math.max(0, Math.round(val));
    try { localStorage.setItem("melodix_score", String(safe)); } catch (_) {}
    const el = document.getElementById("score");
    if (el) el.textContent = String(safe);
    if (typeof updateStatsUI === "function") {
      try { updateStatsUI(); } catch (_) {}
    }
  }

  function syncHud() {
    const countEl = document.getElementById("mx-case-count");
    if (countEl) countEl.textContent = String(state.cassettes);
    const openBtn = document.getElementById("mx-open-case-btn");
    if (openBtn) {
      const canPay = state.cassettes > 0 || getScore() >= CASE_COST_COINS;
      openBtn.disabled = state.rolling || !canPay;
      openBtn.textContent = state.cassettes > 0
        ? `Відкрити за 1 касету (залишилось: ${state.cassettes})`
        : `Відкрити за ${CASE_COST_COINS} очок`;
    }
    const skipBtn = document.getElementById("skip-btn");
    if (skipBtn && state.skips > 0 && !skipBtn.dataset.mxSkipLabel) {
      skipBtn.dataset.mxSkipLabel = "1";
    }
  }

  function ensureModal() {
    let modal = document.getElementById("mx-case-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "mx-case-modal";
    modal.className = "mx-modal hidden";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="mx-modal-card">
        <div class="mx-modal-head">
          <h3>📼 Касета MELODIX</h3>
          <button id="mx-close-case" type="button" class="mx-icon-btn" aria-label="Закрити">✕</button>
        </div>
        <p class="mx-modal-sub">Крути стрічку та вибивай очки, skip-жетони, касети або скіни.</p>
        <div class="mx-reel-viewport">
          <div class="mx-reel-marker" aria-hidden="true"></div>
          <div id="mx-case-reel" class="mx-reel-track"></div>
        </div>
        <div class="mx-modal-actions">
          <button id="mx-open-case-btn" type="button" class="btn primary full-width">Відкрити</button>
          <div id="mx-case-result" class="mx-case-result" aria-live="polite"></div>
        </div>
      </div>
    `;
    document.body.append(modal);

    const close = () => {
      if (state.rolling) return;
      modal.classList.add("hidden");
    };
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
    modal.querySelector("#mx-close-case").addEventListener("click", close);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) close();
    });

    modal.querySelector("#mx-open-case-btn").addEventListener("click", () => {
      if (state.rolling) return;
      if (state.cassettes > 0) {
        state.cassettes -= 1;
      } else {
        const cur = getScore();
        if (cur < CASE_COST_COINS) return;
        setScore(cur - CASE_COST_COINS);
      }
      state.rolling = true;
      saveState();
      syncHud();

      const reel = modal.querySelector("#mx-case-reel");
      const resultEl = modal.querySelector("#mx-case-result");
      resultEl.textContent = "Крутимо касету...";

      const winItem = pickWeighted(CASE_POOL);
      const items = Array.from({ length: 30 }, (_, i) => (i === 24 ? winItem : pickWeighted(CASE_POOL)));

      reel.style.transition = "none";
      reel.style.transform = "translateX(0px)";
      reel.innerHTML = items
        .map((it) => `<div class="mx-reel-item rarity-${it.rarity}">${it.label}</div>`)
        .join("");

      requestAnimationFrame(() => {
        const cardWidth = 148;
        const viewportW = reel.parentElement?.clientWidth || 420;
        const targetX = -(24 * cardWidth - viewportW / 2 + 68);
        reel.style.transition = "transform 2.6s cubic-bezier(0.12, 0.85, 0.2, 1)";
        reel.style.transform = `translateX(${targetX}px)`;
      });

      setTimeout(() => {
        winItem.apply(state);
        if (winItem.id === "coins_250") setScore(getScore() + 250);
        if (winItem.id === "pack_world") setScore(getScore() + 500);
        if (winItem.id === "skin_tape") {
          document.documentElement.setAttribute("data-skin", "tape");
        }
        if (winItem.id === "badge_vinyl" && typeof unlock === "function") {
          try { unlock("fast"); } catch (_) {}
        }
        state.rolling = false;
        saveState();
        syncHud();
        resultEl.textContent = `🎉 Випало: ${winItem.label}`;
      }, 2700);
    });

    return modal;
  }

  function openCaseModal() {
    const modal = ensureModal();
    const reel = modal.querySelector("#mx-case-reel");
    if (reel && !reel.children.length) {
      reel.innerHTML = CASE_POOL
        .map((it) => `<div class="mx-reel-item rarity-${it.rarity}">${it.label}</div>`)
        .join("");
    }
    const res = modal.querySelector("#mx-case-result");
    if (res) res.textContent = "";
    syncHud();
    modal.classList.remove("hidden");
  }

  window.mxOpenCaseModal = openCaseModal;

  function wireHeaderCassetteButton() {
    const headerRight = document.querySelector(".header-right");
    if (!headerRight || document.getElementById("mx-case-btn")) return;

    // Bind any existing element whose text mentions "Касета"
    const existing = [...headerRight.querySelectorAll("button, a")].find((el) =>
      /касета|cassette/i.test(el.textContent || "")
    );
    if (existing) {
      existing.id = "mx-case-btn";
      existing.addEventListener("click", (e) => {
        e.preventDefault();
        openCaseModal();
      });
      return;
    }

    const btn = document.createElement("button");
    btn.id = "mx-case-btn";
    btn.type = "button";
    btn.className = "stats mx-case-btn";
    btn.innerHTML = `📼 Касета <b id="mx-case-count">${state.cassettes}</b>`;
    btn.addEventListener("click", openCaseModal);
    headerRight.prepend(btn);
  }

  // Wrap skip button to consume a skip token if available without advancing attempt
  const skipBtn = document.getElementById("skip-btn");
  if (skipBtn && !skipBtn.dataset.mxSkipHooked) {
    skipBtn.dataset.mxSkipHooked = "1";
    skipBtn.addEventListener(
      "click",
      (e) => {
        if (state.skips > 0 && typeof roundFinished !== "undefined" && !roundFinished) {
          e.stopImmediatePropagation();
          e.preventDefault();
          state.skips -= 1;
          saveState();
          syncHud();
          const status = document.getElementById("status-text");
          if (status) status.textContent = `🎟️ Використано Skip-жетон (залишилось: ${state.skips})`;
        }
      },
      true
    );
  }

  wireHeaderCassetteButton();
  syncHud();
  setInterval(syncHud, 600);
})();
