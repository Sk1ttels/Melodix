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

  strip.append(modePill, segPill, muteBtn, quickNext);
  header.insertBefore(strip, right);

  const sync = () => {
    const modeLbl = document.getElementById("current-mode-label")?.textContent?.trim();
    const attLbl = document.getElementById("attempt-label")?.textContent?.trim();
    if (modeLbl) modePill.textContent = `🎧 ${modeLbl}`;
    if (attLbl) segPill.textContent = `🎯 ${attLbl}`;

    const marks = [...document.querySelectorAll(".timeline-marks span")];
    const activeMark = marks.find((m) => m.classList.contains("now")) || marks[0];
    if (activeMark) segPill.textContent = `⏱ ${activeMark.textContent}`;

    document.querySelectorAll("#attempts-list .slot, #attempts-list .attempt-item").forEach((el, i) => {
      if (!el.dataset.slot) el.dataset.slot = `Спроба ${i + 1}`;
    });
  };

  sync();
  setInterval(sync, 400);
})();
