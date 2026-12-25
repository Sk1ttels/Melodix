// Посилання на дуель і паті в один натиск
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const base = () => location.href.split("#")[0];
  const encode = (data) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data))));
  const decode = (text) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0))));
  const pick = (pool, n) => shuffle(pool).slice(0, n).map((x) => [x.artist, x.title]);
  const duelLink = (tracks) => window.tgDuelLink(tracks) || base() + "#duel=" + encode({ t: tracks, s: null });
  const partyLink = (tracks) => base() + "#party=" + encode({ r: Math.random().toString(36).slice(2, 10), t: tracks });
  const seeds = (tracks) => tracks.map(([artist, title]) => ({ artist, title, query: `${artist} ${title}` }));

  // field with the link plus the ways to send it
  function share(link, text, result) {
    const wrap = mk("div", "", "share");
    const copied = result ? `${result}\n${link}` : link;
    const field = Object.assign(mk("input", "", "field"), { value: copied, readOnly: true, hidden: !!result, onfocus: (e) => e.target.select() });
    const copy = mk("button", L("📋 Копіювати", "📋 Copy"), "btn primary", async () => {
      try { await navigator.clipboard.writeText(copied); } catch (_) { field.hidden = false; field.select(); document.execCommand("copy"); }
      copy.textContent = L("✅ Скопійовано", "✅ Copied");
    });
    const telegram = Object.assign(mk("a", "✈️ Telegram", "btn secondary"), { target: "_blank", rel: "noopener", href: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}` });
    wrap.append(field, copy, telegram);
    return wrap;
  }

  function duel(tracks, link = duelLink(tracks)) {
    return [mk("p", L("Надішли другу: ті самі треки, хто набере більше.", "Send to a friend: same tracks, highest score wins.")),
      share(link, L("Виклик на дуель у Melodix!", "A Melodix duel challenge!")),
      mk("button", L("▶ Зіграти самому", "▶ Play it yourself"), "btn secondary full-width", () => window.playDuel(seeds(tracks)))];
  }
  function party(tracks, link = partyLink(tracks)) {
    return [mk("p", L("Кидай у чат: кожен грає зі свого телефона, таблиця оновлюється наживо.", "Drop it in a chat: everyone plays on their own phone, the table updates live.")),
      share(link, L("Заходь на паті в Melodix!", "Join my Melodix party!")),
      mk("button", L("🎉 Зайти в кімнату", "🎉 Enter the room"), "btn secondary full-width", () => join(link))];
  }

  function show(kind, pool) {
    if (pool.length < 4) return;
    openGame(kind === "duel" ? L("⚔️ Дуель", "⚔️ Duel") : L("🎉 Паті", "🎉 Party"));
    box.append(...(kind === "duel" ? duel(pick(pool, 5)) : party(pick(pool, 10))));
  }
  window.linkTools = {
    link: (link, text) => share(link, text),
    result: (text) => share(base(), text, text),
    duel: (pool) => duel(pick(pool, 5)),
    party: (pool) => party(pick(pool, 10)),
    buttons: (poolOf) => {
      const row = mk("div", "", "share");
      row.append(mk("button", L("⚔️ Посилання на дуель", "⚔️ Duel link"), "btn secondary", () => show("duel", poolOf())),
        mk("button", L("🎉 Посилання на паті", "🎉 Party link"), "btn secondary", () => show("party", poolOf())));
      return row;
    },
  };

  let channel = null, client = null;
  const leave = () => { if (channel) client.removeChannel(channel); channel = null; };
  dlg.addEventListener("close", leave);

  function join(link) {
    let data;
    try { data = decode(link.split("#party=").pop().trim()); } catch (_) { return alert(L("Посилання пошкоджене", "The link is broken")); }
    leave();
    openGame(L("🎉 Паті", "🎉 Party"));
    const name = Object.assign(mk("input", "", "field"), { placeholder: L("Твій нік", "Your nickname"), maxLength: 20, value: store("nick") || "" });
    box.append(name, mk("button", L("Зайти", "Join"), "btn primary full-width", () => {
      if (name.value.trim().length < 2) return name.focus();
      store("nick", name.value.trim());
      room(data, name.value.trim(), link);
    }), share(link, L("Заходь на паті в Melodix!", "Join my Melodix party!")));
  }

  function room({ r, t: tracks }, nick, link) {
    openGame(L("🎉 Паті", "🎉 Party"));
    const me = game, table = mk("div", "", "scoreboard"), status = mk("p"), area = mk("div");
    const state = { name: nick, score: 0, n: 0 };
    const key = Math.random().toString(36).slice(2);
    let others = {};
    const draw = () => {
      const all = { ...others, [key]: state };
      table.replaceChildren(...Object.entries(all).sort((a, b) => b[1].score - a[1].score).map(([id, p], i) =>
        mk("p", `${["🥇", "🥈", "🥉"][i] || i + 1 + "."} ${p.name}${id === key ? L(" (ти)", " (you)") : ""} — ${p.score} · ${p.n}/${tracks.length}`)));
    };
    box.append(table, status, area, share(link, L("Заходь на паті в Melodix!", "Join my Melodix party!")));
    draw();

    const offline = () => (status.textContent = L("Живої таблиці немає: не вдалося підключитись. Грати можна.", "No live table: could not connect. You can still play."));
    if (window.supabase && typeof SUPABASE_URL !== "undefined" && SUPABASE_URL) {
      client ||= window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "mx_party" } });
      channel = client.channel("party-" + r, { config: { presence: { key } } });
      const mine = channel;
      mine.on("presence", { event: "sync" }, () => {
        others = Object.fromEntries(Object.entries(mine.presenceState()).filter(([id]) => id !== key).map(([id, list]) => [id, list.at(-1)]));
        draw();
      }).subscribe((s) => {
        if (s === "SUBSCRIBED") mine.track(state);
        if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") offline();
      });
    } else offline();
    const publish = () => { draw(); channel?.track(state); };

    const queue = seeds(tracks);
    async function next() {
      player.pause(); clearInterval(clock);
      area.replaceChildren(mk("p", L("Завантаження...", "Loading...")));
      let tr = null;
      while (!tr && queue.length) {
        tr = await resolvePreview(queue.shift());
        if (me !== game) return;
        if (!tr) { state.n++; publish(); }
      }
      if (!tr) return area.replaceChildren(mk("h3", L(`Фініш! Твій результат: ${state.score}`, `Finished! Your score: ${state.score}`)), window.linkTools.result(L(`Melodix паті: ${state.score} очок`, `Melodix party: ${state.score} points`)));
      let left = 20, done = false;
      const timer = mk("h3", "20");
      const wrong = shuffle([...new Set([...tracks.map(([a, b]) => `${a} — ${b}`), ...tracksCatalog.map(label)])].filter((x) => x !== label(tr))).slice(0, 3);
      const options = shuffle([label(tr), ...wrong]).map((o) => mk("button", o, "lang-btn full-width", () => answer(o === label(tr))));
      const answer = (ok) => {
        if (done) return;
        done = true; clearInterval(clock); player.pause();
        if (ok) state.score += 100 + left * 5;
        window.tgStars(ok ? 1 : 0);
        state.n++; publish();
        options.forEach((b) => (b.disabled = true));
        area.append(mk("p", `${ok ? "✅" : "❌"} ${label(tr)}`), mk("button", L("Далі →", "Next →"), "btn primary full-width", next));
      };
      area.replaceChildren(timer, ...options, mk("button", L("🔁 Ще раз", "🔁 Replay"), "btn secondary full-width", () => { player.currentTime = 0; player.play().catch(() => {}); }));
      player.src = tr.previewUrl; player.play().catch(() => {});
      clock = setInterval(() => { left--; timer.textContent = left; if (left <= 0) answer(false); }, 1000);
    }
    area.append(mk("button", L("▶ Почати", "▶ Start"), "btn primary full-width", next));
  }

  // after a round: challenge a friend with the same song and four more
  const render = renderResult;
  renderResult = (...args) => {
    render(...args);
    resultArea.querySelector(".challenge")?.remove();
    if (!currentTrack) return;
    const button = mk("button", L("⚔️ Виклич друга на цей трек", "⚔️ Challenge a friend with this song"), "btn secondary full-width challenge", () => {
      const tracks = [[currentTrack.artist, currentTrack.title], ...pick(window.listPool(currentMode).filter((x) => x.title !== currentTrack.title), 4)];
      openGame(L("⚔️ Дуель", "⚔️ Duel"));
      box.append(...duel(tracks));
    });
    resultArea.append(button);
  };

  const opened = () => {
    if (!location.hash.startsWith("#party=")) return;
    document.querySelector(".home")?.setAttribute("hidden", "");
    join(location.hash);
  };
  window.addEventListener("hashchange", () => { opened(); if (location.hash.startsWith("#duel=")) joinDuel(location.hash); });
  setTimeout(opened, 600);
})();
