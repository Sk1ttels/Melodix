(() => {
  const header = document.querySelector(".header");
  const right = header?.querySelector(".header-right");
  if (!header || !right) return;

  const strip = document.createElement("div");
  strip.className = "topbar-pills";

  const modePill = document.createElement("span");
  modePill.className = "topbar-pill accent";
  modePill.textContent = "🎧 Studio";

  const segPill = document.createElement("span");
  segPill.className = "topbar-pill";
  segPill.textContent = "⏱ 0.5s";

  const eq = document.createElement("span");
  eq.className = "topbar-eq";
  eq.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 4; i++) eq.append(document.createElement("i"));

  const muteBtn = document.createElement("button");
  muteBtn.type = "button";
  muteBtn.className = "topbar-pill";
  muteBtn.title = "Вимкнути / увімкнути звук";
  muteBtn.textContent = "🔊 Звук";
  muteBtn.onclick = () => {
    const aud = document.getElementById("audio");
    if (!aud) return;
    aud.muted = !aud.muted;
    muteBtn.textContent = aud.muted ? "🔇 Mute" : "🔊 Звук";
    muteBtn.classList.toggle("active-state", aud.muted);
  };

  const quickNext = document.createElement("button");
  quickNext.type = "button";
  quickNext.className = "topbar-pill";
  quickNext.title = "Новий трек";
  quickNext.textContent = "↻ Новий";
  quickNext.onclick = () => {
    const nextBtn = document.getElementById("next-btn");
    if (nextBtn && !nextBtn.closest(".hidden")) nextBtn.click();
    else if (typeof loadNewRound === "function") loadNewRound();
  };

  const helpBtn = document.createElement("button");
  helpBtn.type = "button";
  helpBtn.className = "topbar-pill";
  helpBtn.title = "Гарячі клавіші";
  helpBtn.textContent = "⌨️ Keys";
  helpBtn.onclick = () => {
    if (typeof open === "function") {
      open("Керування");
      const d = document.querySelector("dialog > div");
      if (d) {
        const p = document.createElement("p");
        p.textContent = "Space — відтворити/пауза • Enter — відповісти • ↑/↓ — вибір у списку";
        d.append(p);
      }
    }
  };

  strip.append(modePill, segPill, eq, muteBtn, quickNext, helpBtn);
  header.insertBefore(strip, right);

  // Subtle side-rail tip under picker on desktop
  const picker = document.querySelector(".picker");
  if (picker && !document.querySelector(".rail-note")) {
    const note = document.createElement("div");
    note.className = "rail-note";
    note.innerHTML = "<b>Порада:</b> спочатку слухай 0.5s–2s, а підказки бери лише коли впевнений у вайбі.";
    picker.after(note);
  }

  const sync = () => {
    const modeLbl = document.getElementById("current-mode-label")?.textContent?.trim();
    if (modeLbl) modePill.textContent = `🎧 ${modeLbl}`;

    const marks = [...document.querySelectorAll(".timeline-marks span")];
    const activeMark = marks.find((m) => m.classList.contains("now")) || marks[0];
    if (activeMark) segPill.textContent = `⏱ ${activeMark.textContent}`;

    const aud = document.getElementById("audio");
    const isPlaying = Boolean(aud && !aud.paused);
    document.body.classList.toggle("playing", isPlaying);

    document.querySelectorAll("#attempts-list .slot, #attempts-list .attempt-item").forEach((el, i) => {
      if (!el.dataset.slot) el.dataset.slot = `Спроба ${i + 1}`;
    });
  };

  sync();
  setInterval(sync, 350);
})();

// Studio v4: promo / ad slot in left rail + live session accuracy pill
(() => {
  const railNote = document.querySelector(".rail-note");
  const anchor = railNote || document.querySelector(".picker");
  if (!anchor || document.querySelector(".ad-card")) return;

  const PROMOS = [
    {
      tag: "PROMO",
      title: "SpotifyWallpaper & J.A.R.V.I.S.",
      copy: "Живі шпалери з караоке та голосовий асистент на ПК — скоро у каталозі.",
      cta: "Відкрити досягнення",
      action: () => typeof showBadges === "function" && showBadges()
    },
    {
      tag: "AD SLOT",
      title: "Місце для партнера / спонсора",
      copy: "Банер у лівій колонці (310px) без перекриття плеєра та кнопок відповіді.",
      cta: "Свій плейлист",
      action: () => typeof playlistMenu === "function" && playlistMenu()
    }
  ];

  const card = document.createElement("aside");
  card.className = "ad-card";
  card.setAttribute("aria-label", "Промо-блок");

  const idx = Math.floor(Date.now() / 60000) % PROMOS.length;
  const item = PROMOS[idx];

  const head = document.createElement("div");
  head.className = "ad-head";
  const tag = document.createElement("span");
  tag.className = "ad-tag";
  tag.textContent = item.tag;

  const close = document.createElement("button");
  close.type = "button";
  close.className = "ad-close";
  close.title = "Сховати";
  close.textContent = "✕";
  close.onclick = () => card.remove();

  head.append(tag, close);

  const title = document.createElement("div");
  title.className = "ad-title";
  title.textContent = item.title;

  const copy = document.createElement("div");
  copy.className = "ad-copy";
  copy.textContent = item.copy;

  const cta = document.createElement("button");
  cta.type = "button";
  cta.className = "ad-cta";
  cta.textContent = item.cta;
  cta.onclick = item.action;

  card.append(head, title, copy, cta);
  anchor.after(card);

  const headerStrip = document.querySelector(".topbar-pills");
  if (headerStrip && !document.getElementById("mx-vibe-pill")) {
    const vibe = document.createElement("span");
    vibe.id = "mx-vibe-pill";
    vibe.className = "topbar-pill streak-pulse";
    vibe.textContent = "✨ Live";
    headerStrip.append(vibe);
    setInterval(() => {
      const st = Number(document.getElementById("streak")?.textContent || 0);
      vibe.textContent = st >= 3 ? `🔥 Combo x${st}` : "✨ Live";
    }, 600);
  }
})();

// Studio v6: living round-info pills + compact audio pulse widget in left rail
(() => {
  const roundInfo = document.querySelector(".round-info");
  if (roundInfo && !document.getElementById("mx-round-pills")) {
    const wrap = document.createElement("div");
    wrap.id = "mx-round-pills";
    wrap.className = "round-pills";

    const live = document.createElement("span");
    live.className = "round-badge live";
    live.id = "mx-live-state";
    live.textContent = "READY";

    const seg = document.createElement("span");
    seg.className = "round-badge";
    seg.id = "mx-seg-badge";
    seg.textContent = "0.5s";

    wrap.append(live, seg);
    roundInfo.append(wrap);

    setInterval(() => {
      const aud = document.getElementById("audio");
      const playing = Boolean(aud && !aud.paused);
      live.textContent = playing ? "ON AIR" : "READY";
      const nowMark = document.querySelector(".timeline-marks span.now") || document.querySelector(".timeline-marks span");
      if (nowMark) seg.textContent = nowMark.textContent.trim();
    }, 300);
  }

  const railNote = document.querySelector(".rail-note");
  if (railNote && !document.getElementById("mx-rail-pulse")) {
    const pulse = document.createElement("div");
    pulse.id = "mx-rail-pulse";
    pulse.className = "rail-pulse";

    const txt = document.createElement("span");
    txt.innerHTML = '<b>Stage Pulse:</b> синхронізація з плеєром';

    const bars = document.createElement("span");
    bars.className = "rail-pulse-bars";
    bars.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 5; i++) bars.append(document.createElement("i"));

    pulse.append(txt, bars);
    railNote.after(pulse);
  }
})();
