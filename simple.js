(() => {
  const picker = mk("div", "", "picker");
  const select = document.createElement("select");
  select.ariaLabel = "Жанр";
  const modeButtons = [...document.querySelectorAll("#modes .mode-btn")];
  const fill = () => {
    select.replaceChildren(...modeButtons.map((b) => new Option(b.textContent, b.dataset.mode)));
    select.value = currentMode;
  };
  select.onchange = () => modeButtons.find((b) => b.dataset.mode === select.value)?.click();

  const games = mk("button", "🎮 Ігри", "", () => {
    open("Ігри");
    const tiles = mk("div", "", "tiles");
    const gameButtons = [...document.querySelectorAll("nav.games button, nav.modes:not(#modes) button")];
    gameButtons.forEach((b) => tiles.append(mk("button", b.textContent, "lang-btn", () => b.click())));
    box.append(tiles);
  });

  picker.append(select, games);
  document.querySelector(".card").before(picker);

  const timeline = updateTimelineUI;
  updateTimelineUI = () => {
    timeline();
    const extra = ATTEMPT_DURATIONS[attemptIndex + 1] - ATTEMPT_DURATIONS[attemptIndex];
    skipBtn.textContent = extra
      ? `⏭ ${uiLang === "en" ? "Skip" : "Пропустити"} (+${extra} ${t().sec})`
      : (uiLang === "en" ? "Give up" : "Здаюся");
  };

  const language = applyUILanguage;
  applyUILanguage = () => { language(); fill(); };
  applyUILanguage();

  const countdown = mk("p");
  countdown.id = "countdown";
  nextBtn.parentElement.before(countdown);
  setInterval(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.floor((midnight - now) / 1000);
    countdown.textContent =
      playType === "daily" && roundFinished
        ? `Новий трек дня через ${[s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":")}`
        : "";
  }, 1000);

  // Single unified share handler
  shareBtn.replaceWith(shareBtn.cloneNode(true));
  const cleanShareBtn = document.getElementById("share-btn");
  cleanShareBtn.addEventListener("click", () => {
    const squares = roundHistory.map((h) => (h === "win" ? "🟩" : h === "wrong" ? "🟥" : "⬜")).join("");
    const text = `Melodix 🎵 (${currentModeLabel.textContent} • ${playType.toUpperCase()})\n${squares}\n${location.href.split("#")[0]}`;
    navigator.clipboard.writeText(text).then(() => {
      cleanShareBtn.textContent = t().copied;
      setTimeout(() => (cleanShareBtn.textContent = t().share), 1500);
    });
  });
})();
