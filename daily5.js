(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const TIMES = [0.5, 1, 2, 4, 8, 15];
  const real = () => new Date().toLocaleDateString("sv");
  const today = () => window.dailyDate || real();
  const key = () => (today() === real() ? "five" : "five_" + today());
  let stopTimer = null;
  dlg.addEventListener("close", () => { clearTimeout(stopTimer); player.pause(); dlg.classList.remove("day"); });

  // the same five tracks for everyone on a given date
  function todays() {
    if (today() >= NO_REPEAT_FROM) {
      const order = dailyOrder(FALLBACK_TRACKS.filter((x) => !String(x.id).startsWith("bg_")), "five");
      const n = order.length, from = (dayNumber(today()) * 5) % n;
      const ring = [...order.slice(from), ...order.slice(0, from)], half = Math.floor(n / 2);
      // запасні пісні беремо з середини черги, щоб не видати завтрашні
      return [...ring.slice(0, 5), ...ring.slice(half), ...ring.slice(5, half)];
    }
    let seed = [...today()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7);
    const list = FALLBACK_TRACKS.filter((x) => !x.added && !String(x.id).startsWith("bg_"));
    for (let i = list.length - 1; i > 0; i--) {
      seed = (seed * 48271) % 2147483647;
      const j = seed % (i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  async function start() {
    openGame(L("5 треків дня", "Daily five"));
    dlg.classList.add("day");
    const slot = key();
    let s = store(slot);
    const old = store("five");
    if (!s && old?.date === today()) s = old;
    if (!s || s.date !== today()) s = { date: today(), i: 0, tries: [], results: [] };
    const me = game, list = todays();
    const head = mk("div", "", "pills"), rows = mk("ol", "", "tries"), panel = mk("div", "", "deck");
    box.append(head, rows, panel);
    const save = () => store(slot, s);
    const total = () => s.results.reduce((a, b) => a + b, 0);
    const draw = () => {
      head.replaceChildren(...[0, 1, 2, 3, 4].map((k) => mk("span", String(k + 1), k < s.results.length ? (s.results[k] ? "won" : "lost") : k === s.i ? "now" : "")), mk("b", `${total()} / 30`));
      rows.replaceChildren(...TIMES.map((_, k) => mk("li", s.tries[k] ?? "", k === s.tries.length ? "now" : "")));
    };

    // пісні дня після фінішу: обкладинка, бали та посилання, щоб дослухати
    const recap = () => {
      const list = mk("ol", "", "board recap");
      (s.songs || []).forEach((x, k) => {
        if (!x) return;
        const line = mk("li"), cover = mk("i", x.cover ? "" : "♪"), who = mk("span", "", "who");
        if (x.cover) cover.style.backgroundImage = `url("${x.cover}")`;
        who.append(mk("b", x.title), mk("small", x.artist));
        const link = Object.assign(mk("a", "▶ YouTube", "chip"), { href: "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${x.artist} ${x.title}`), target: "_blank", rel: "noopener" });
        line.append(cover, who, mk("b", s.results[k] ? `+${s.results[k]}` : "❌"), link);
        list.append(line);
      });
      return list;
    };

    async function round() {
      clearTimeout(stopTimer);
      player.pause();
      draw();
      if (s.i >= 5) {
        rows.hidden = true;
        const squares = s.results.map((p) => (p ? "🟩" : "🟥")).join("");
        return panel.replaceChildren(mk("h2", L(`Підсумок: ${total()} з 30`, `Score: ${total()} of 30`)), mk("p", squares), recap(), mk("p", s.date === real() ? L("Нові треки завтра.", "New tracks tomorrow.") : L("Обери інший день на головній.", "Pick another day on the home screen.")),
          window.linkTools.result(`Melodix ${s.date}: ${total()}/30 ${squares}`));
      }
      panel.replaceChildren(mk("p", L("Завантаження...", "Loading...")));
      let tr = null;
      for (let k = s.i; !tr && k < list.length; k += 5) {
        tr = await resolvePreview(list[k]);
        if (me !== game) return;
      }
      if (!tr) return panel.replaceChildren(mk("p", L("Не вдалося завантажити трек", "Could not load the track")));
      player.src = tr.previewUrl;
      if (s.i < 4) resolvePreview(list[s.i + 1]).catch(() => {}); // наступна пісня вже чекатиме

      const bar = mk("div", "", "segments"), time = mk("p", "", "time");
      TIMES.forEach((sec, k) => {
        const seg = mk("i", "", k <= s.tries.length ? "open" : "");
        seg.style.flexGrow = sec - (TIMES[k - 1] || 0);
        bar.append(seg);
      });
      const limit = () => TIMES[Math.min(s.tries.length, 5)];
      const update = () => {
        [...bar.children].forEach((seg, k) => seg.classList.toggle("open", k <= s.tries.length));
        time.textContent = L(`Доступно ${limit()} с`, `${limit()} s unlocked`);
      };
      const listen = () => {
        clearTimeout(stopTimer);
        player.currentTime = 0;
        player.play().then(() => (stopTimer = setTimeout(() => player.pause(), limit() * 1000))).catch(() => {});
      };
      const finish = (points) => {
        clearTimeout(stopTimer);
        window.tgStars(Math.ceil(points / 2));
        window.missed?.note(tr, points > 0);
        (s.songs ||= [])[s.i] = { artist: tr.artist, title: tr.title, cover: tr.cover || "" };
        s.results.push(points);
        s.i++;
        if (s.i === 5) window.hit?.("daily");
        s.tries = [];
        save();
        draw();
        player.currentTime = 0;
        player.play().catch(() => {});
        panel.replaceChildren(mk("p", `${points ? "✅ +" + points : "❌"}  ${label(tr)}`), mk("button", L("Далі →", "Next →"), "btn primary full-width", round));
      };
      const miss = (text) => {
        s.tries.push(text);
        if (s.tries.length >= 6) return finish(0);
        save();
        draw();
        update();
      };
      const field = Object.assign(mk("input", "", "field"), { placeholder: L("Назва треку або виконавець", "Title or artist") });
      const hints = mk("div", "", "suggest");
      field.oninput = () => {
        const q = field.value.trim().toLowerCase();
        const match = q.length < 2 ? [] : [...new Set(tracksCatalog.map(label))].filter((x) => x.toLowerCase().includes(q)).slice(0, 5);
        hints.replaceChildren(...match.map((x) => mk("button", x, "lang-btn full-width", () => {
          field.value = "";
          hints.replaceChildren();
          if (x === label(tr)) finish(6 - s.tries.length);
          else miss("❌ " + x);
        })));
      };
      panel.replaceChildren(bar, time, mk("button", "▶", "round-play", listen), field, hints,
        mk("button", L("Пропустити", "Skip"), "btn secondary full-width", () => miss(L("⏭ Пропуск", "⏭ Skipped"))));
      update();
    }
    round();
  }

  const entry = mk("button", "", "btn primary full-width five", start);
  const name = () => (entry.textContent = L("🎯 5 треків дня", "🎯 Daily five"));
  name();
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", name));
  const shelf = document.querySelector(".shelf");
  shelf.before(entry);
})();
