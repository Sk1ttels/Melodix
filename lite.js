(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  let tick = null;
  const stop = () => { clearInterval(tick); player.pause(); };
  dlg.addEventListener("close", () => { stop(); dlg.classList.remove("lite"); });

  window.liteGame = function (id, count) {
    stop();
    openGame(t().modes[id]);
    dlg.classList.add("lite");
    const me = game, pool = listPool(id), queue = shuffle(pool);
    const total = Math.min(count, pool.length);
    let n = 0, points = 0;
    const info = mk("div", "", "lite-top"), area = mk("div");
    box.append(info, area);

    async function next() {
      stop();
      area.replaceChildren(mk("p", L("Завантаження...", "Loading...")));
      let tr = null;
      while (!tr && queue.length && n < count) {
        tr = await resolvePreview(queue.shift());
        if (me !== game) return;
      }
      if (!tr) {
        if (n) window.hit?.("lite");
        area.replaceChildren(mk("h2", n ? L(`Гра закінчена: ${points} з ${n * 3}`, `Game over: ${points} of ${n * 3}`) : L("Не вдалося завантажити треки", "Could not load tracks")),
          mk("button", L("Грати ще", "Play again"), "btn primary full-width", () => window.liteGame(id, count)));
        if (n) area.append(window.linkTools.result(L(`Melodix Лайт: ${points} з ${n * 3}`, `Melodix Lite: ${points} of ${n * 3}`)));
        return;
      }
      // three wrong cards, with their covers
      const wrong = [];
      // у короткому списку бракує варіантів: добираємо з каталогу
      for (const other of [...shuffle(pool), ...shuffle(tracksCatalog).slice(0, 20)]) {
        if (wrong.length === 3) break;
        if (label(other) === label(tr) || wrong.some((w) => label(w) === label(other))) continue;
        wrong.push((await resolvePreview(other)) || other);
        if (me !== game) return;
      }
      n++;
      info.replaceChildren(mk("span", `${L("Трек", "Track")} ${n} / ${total}`), mk("b", `${points} ${L("очок", "points")}`));

      const clock = mk("div", "", "lite-clock"), meter = Object.assign(document.createElement("progress"), { max: 20, value: 20 });
      const cards = mk("div", "", "cards");
      const play = mk("button", "▶", "lite-play", () => (player.paused ? player.play().catch(() => {}) : player.pause()));
      const seek = Object.assign(document.createElement("progress"), { max: 15, value: 0 }), time = mk("span", "0:00 / 0:15");
      const bar = mk("div", "", "lite-bar");
      bar.append(play, seek, time);
      let left = 20, done = false;
      const worth = () => (left > 13 ? 3 : left > 6 ? 2 : 1);
      const draw = () => {
        clock.replaceChildren(mk("b", `${Math.ceil(left)} ${L("сек", "sec")}`), mk("span", `+${worth()}`));
        meter.value = left;
      };
      const answer = (chosen, card) => {
        if (done) return;
        done = true;
        stop();
        const ok = chosen === label(tr);
        const gain = ok ? worth() : 0;
        points += gain;
        window.missed?.note(tr, ok);
        window.tgStars(gain);
        cards.querySelectorAll("button").forEach((b) => {
          b.disabled = true;
          if (b.dataset.answer === label(tr)) b.classList.add("right");
        });
        card?.classList.add(ok ? "right" : "bad");
        info.lastChild.textContent = `${points} ${L("очок", "points")}`;
        area.append(mk("p", `${ok ? "✅ +" + gain : "❌"}  ${label(tr)}`), mk("button", L("Далі →", "Next →"), "btn primary full-width", next), window.storeNote(tr));
        area.lastChild.previousSibling.scrollIntoView({ block: "nearest" });
      };
      shuffle([tr, ...wrong]).forEach((option) => {
        const card = mk("button", "", "song", () => answer(label(option), card));
        card.dataset.answer = label(option);
        const img = mk("i", "♪");
        if (option.cover) { img.textContent = ""; img.style.backgroundImage = `url("${option.cover}")`; }
        const text = mk("span");
        text.append(mk("b", option.title), mk("small", option.artist));
        card.append(img, text);
        cards.append(card);
      });
      area.replaceChildren(clock, meter, cards, bar);
      draw();

      player.src = tr.previewUrl;
      player.play().catch(() => {});
      tick = setInterval(() => {
        const at = Math.min(player.currentTime, 15);
        seek.value = at;
        time.textContent = `0:${String(Math.floor(at)).padStart(2, "0")} / 0:15`;
        play.textContent = player.paused ? "▶" : "❚❚";
        play.classList.toggle("on", !player.paused);
        if (player.currentTime >= 15) player.pause();
        left = Math.max(0, left - 0.1);
        draw();
        if (!left) answer("", null);
      }, 100);
    }
    next();
  };

  // playlist tiles get a cover from one of their tracks
  const paint = () => document.querySelectorAll(".shelf .tile").forEach((tile, i) => {
    const id = tile.dataset.id;
    if (window.live?.pending(id)) return;
    const withCover = listPool(id).filter((x) => x.cover);
    if (!withCover.length) return;
    tile.style.setProperty("--cover", `url("${withCover[(i * 7) % withCover.length].cover}")`);
    tile.classList.add("covered");
  });
  paint();
  new MutationObserver(paint).observe(document.querySelector(".shelf"), { childList: true });
  document.addEventListener("live", paint);
})();
