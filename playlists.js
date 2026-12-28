(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const LISTS = ["chart", "new", "tiktok", "lite", "classic", "pop", "rock", "rap", "ua", "asia", "latin", "world"];
  const FORMATS = [
    ["type", "⌨️ Класика", "⌨️ Classic", "Впиши назву треку", "Type the title"],
    ["pick", "✨ Лайт", "✨ Lite", "Обери з чотирьох варіантів", "Pick one of four"],
    ["reverse", "⏪ Реверс", "⏪ Reverse", "Трек грає задом наперед", "The track plays backwards"],
    ["battle", "⚔️ Битва", "⚔️ Battle", "2–4 гравці за одним екраном", "2–4 players on one screen"],
  ];
  const section = mk("section", "", "shelf");
  document.querySelector(".card").before(section);
  const render = () => {
    const tiles = mk("div", "", "tiles-row");
    LISTS.forEach((id) => {
      const card = mk("button", "", "tile", () => details(id));
      const live = window.live?.ids.includes(id), n = mk("span", live ? window.live.count(id) : trackCount(listPool(id).length));
      if (live) n.dataset.live = id;
      card.append(mk("b", t().modes[id]), n);
      card.dataset.id = id;
      tiles.append(card);
    });
    section.replaceChildren(mk("h2", L("Плейлисти", "Playlists")), tiles);
  };
  render();
  setInterval(render, 15000);
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", render));

  window.playlistDetails = (id) => details(id);
  function details(id) {
    if (window.live?.pending(id)) return window.live.wait(id, () => details(id));
    openGame(t().modes[id]);
    let count = 10;
    const counts = mk("div", "", "lists");
    [5, 10, 25].forEach((n) => counts.append(mk("button", `${n}`, "chip" + (n === count ? " on" : ""), (e) => {
      count = n;
      counts.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === e.target));
    })));
    box.append(mk("p", L("Кількість треків і формат гри:", "Number of tracks and game format:")), counts);
    box.append(window.linkTools.buttons(() => listPool(id)));
    FORMATS.forEach(([key, uk, en, duk, den]) => {
      const row = mk("button", "", "lang-btn full-width format", () => (key === "battle" ? battle(id) : key === "pick" ? window.liteGame(id, count) : run(id, key, count)));
      row.append(mk("b", L(uk, en)), mk("small", L(duk, den)));
      box.append(row);
    });
  }

  // battle reuses the party mode, limited to the chosen playlist
  function battle(id) {
    const all = tracksCatalog;
    tracksCatalog = listPool(id);
    const restore = () => { tracksCatalog = all; dlg.removeEventListener("close", restore); };
    dlg.addEventListener("close", restore);
    [...document.querySelectorAll("nav.games button")][0].click();
  }

  let ctx = null, source = null;
  const silence = () => { player.pause(); try { source?.stop(); } catch (_) {} source = null; };
  dlg.addEventListener("close", silence);

  async function reversed(url) {
    ctx ||= new AudioContext();
    await ctx.resume();
    const buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
    for (let c = 0; c < buffer.numberOfChannels; c++) buffer.getChannelData(c).reverse();
    return () => {
      silence();
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
    };
  }

  function run(id, format, count) {
    silence();
    openGame(t().modes[id]);
    const me = game, queue = shuffle(listPool(id)), total = Math.min(count, queue.length), info = mk("p"), area = mk("div");
    let replay = () => {}, n = 0, points = 0;
    box.append(info, mk("button", L("▶ Грати ще раз", "▶ Play again"), "btn secondary full-width", () => replay()), area);
    async function next() {
      silence();
      area.replaceChildren(mk("p", L("Завантаження...", "Loading...")));
      let tr = null;
      while (!tr && queue.length && n < count) {
        const found = await resolvePreview(queue.shift());
        if (me !== game) return;
        if (!found) continue;
        try {
          replay = format === "reverse" ? await reversed(found.previewUrl) : () => { player.currentTime = 0; player.play().catch(() => {}); };
          tr = found;
        } catch (_) {}
        if (me !== game) return;
      }
      if (!tr) {
        area.replaceChildren();
        return (info.textContent = n ? L(`Гра закінчена. Очки: ${points}`, `Game over. Points: ${points}`) : L("Не вдалося завантажити треки", "Could not load tracks"));
      }
      n++;
      info.textContent = L(`Трек ${n} з ${total}, очки: ${points}`, `Track ${n} of ${total}, points: ${points}`);
      if (format !== "reverse") player.src = tr.previewUrl;
      replay();
      area.replaceChildren();
      const start = Date.now();
      const answer = (value) => {
        const ok = value === label(tr);
        window.missed?.note(tr, ok);
        if (ok) points += Math.max(20, 100 - Math.floor((Date.now() - start) / 1000) * 3);
        silence();
        area.replaceChildren(mk("p", (ok ? "✅ " : "❌ ") + label(tr)), mk("button", L("Далі →", "Next →"), "btn primary full-width", next));
      };
      if (format === "type") {
        const field = Object.assign(mk("input", "", "field"), { placeholder: L("Назва або виконавець", "Title or artist") });
        const hints = mk("div");
        field.oninput = () => {
          const q = field.value.trim().toLowerCase();
          const match = q.length < 2 ? [] : [...new Set([label(tr), ...listPool(id).map(label), ...tracksCatalog.map(label)])].filter((x) => x.toLowerCase().includes(q)).sort().slice(0, 6);
          hints.replaceChildren(...match.map((x) => mk("button", x, "lang-btn full-width", () => answer(x))));
        };
        area.append(field, hints, mk("button", L("Здаюся", "Give up"), "btn secondary full-width", () => answer("")));
      } else {
        const others = shuffle([...new Set(tracksCatalog.map(label))].filter((x) => x !== label(tr))).slice(0, 3);
        shuffle([label(tr), ...others]).forEach((o) => area.append(mk("button", o, "lang-btn full-width", () => answer(o))));
      }
    }
    next();
  }
})();
