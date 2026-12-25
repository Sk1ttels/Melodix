(() => {
  // sound settings are tucked into one expandable block
  const controls = document.querySelector(".player-controls");
  const sound = Object.assign(document.createElement("details"), { className: "sound", open: true });
  sound.append(mk("summary", "⚙️ Звук"));
  sound.append(...[...controls.children].filter((el) => el.matches('.mode-btn, input[type="range"]')));
  controls.append(sound);

  const help = () => {
    openGame("Як грати");
    ["1. Натисни ▶ і послухай уривок.", "2. Напиши назву треку та вибери його з підказок.", "3. Не впізнав? Тисни «Пропустити», щоб почути довше.", "Є 6 спроб. Що раніше вгадаєш, то більше очок.", "На комп’ютері: пробіл вмикає трек, Enter відповідає."].forEach((line) => box.append(mk("p", line)));
    box.append(mk("button", "▶ Зрозуміло, граємо", "btn primary full-width mid", () => dlg.close()));
  };
  document.querySelector(".header-right").prepend(mk("button", "❓", "stats", help));
  if (!store("seenHelp") && !dlg.open) { help(); store("seenHelp", true); }

  // picking a suggestion answers right away
  autocompleteEl.addEventListener("click", (e) => {
    if (e.target.closest(".autocomplete-item")) setTimeout(() => submitBtn.click(), 0);
  });
})();
