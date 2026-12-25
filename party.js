(() => {
  const KEYS = ["KeyA", "KeyL", "KeyV", "KeyP"];
  let buzz = null;
  document.addEventListener("keydown", (e) => { if (dlg.open && buzz && !e.repeat) buzz(KEYS.indexOf(e.code)); });
  dlg.addEventListener("close", () => (buzz = null));

  function menu() {
    buzz = null;
    openGame("Вечірка");
    box.append(...window.linkTools.party(tracksCatalog), mk("h3", "За одним екраном"), mk("p", "Скільки гравців? Хто перший набере 5, той переміг."));
    [2, 3, 4].forEach((n) => box.append(mk("button", `${n} гравці`, "btn secondary full-width", () => start(n))));
  }

  function start(count) {
    openGame("Вечірка");
    const me = game, score = Array(count).fill(0), queue = shuffle(tracksCatalog);
    const info = mk("p"), pads = mk("div", "", "lang-options"), area = mk("div");
    box.append(info, pads, area);
    const buttons = score.map((_, i) => mk("button", "", "lang-btn", () => buzz && buzz(i)));
    pads.append(...buttons);
    const draw = () => buttons.forEach((b, i) => (b.textContent = `Гравець ${i + 1} [${KEYS[i].slice(3)}]: ${score[i]}`));
    draw();

    async function round() {
      buzz = null; area.replaceChildren(); info.textContent = "Завантаження...";
      let tr = null;
      while (!tr && queue.length) {
        tr = await resolvePreview(queue.shift());
        if (me !== game) return;
      }
      if (!tr) return (info.textContent = "Треки закінчилися");
      const locked = new Set();
      const next = (note) => {
        buzz = null; info.textContent = note; area.replaceChildren();
        const over = score.some((s) => s >= 5);
        area.append(mk("button", over ? "Нова гра" : "Наступний трек", "btn primary full-width", over ? menu : round));
      };
      const listen = () => {
        info.textContent = "Слухайте! Тисни свою клавішу, щойно впізнаєш";
        area.replaceChildren();
        player.play().catch(() => {});
        buzz = (i) => {
          if (i < 0 || i >= count || locked.has(i)) return;
          buzz = null; player.pause();
          info.textContent = `Відповідає гравець ${i + 1}`;
          const others = shuffle([...new Set(tracksCatalog.map(label))].filter((x) => x !== label(tr))).slice(0, 3);
          shuffle([label(tr), ...others]).forEach((o) => area.append(mk("button", o, "lang-btn full-width", () => {
            if (o === label(tr)) {
              score[i]++; draw();
              return next(score[i] >= 5 ? `🏆 Переміг гравець ${i + 1}!` : `✅ Гравець ${i + 1}: ${o}`);
            }
            locked.add(i);
            if (locked.size === count) return next(`Ніхто не вгадав: ${label(tr)}`);
            listen();
          })));
        };
      };
      player.src = tr.previewUrl;
      player.onended = () => buzz && next(`Час вийшов: ${label(tr)}`);
      listen();
    }
    info.textContent = "Приготуйтесь";
    area.append(mk("button", "Почати", "btn primary full-width", round));
  }
  dlg.addEventListener("close", () => (player.onended = null));
  document.querySelector("nav.modes").prepend(mk("button", "🎉 Вечірка", "mode-btn", menu));
})();
