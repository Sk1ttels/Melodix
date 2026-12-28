(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const RANKS = [["Слухач", "Listener"], ["Меломан", "Music fan"], ["Діджей", "DJ"], ["Продюсер", "Producer"], ["Маестро", "Maestro"], ["Легенда", "Legend"]];
  let xp = store("xp") || 0, combo = 0, ctx = null;
  const level = () => Math.floor(Math.sqrt(xp / 100)) + 1;
  const rank = () => L(...RANKS[Math.min(RANKS.length - 1, Math.floor((level() - 1) / 3))]);

  // short synthesized sounds, no files needed
  const beep = (notes, type = "triangle") => {
    try {
      ctx ||= new AudioContext();
      ctx.resume();
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + i * 0.09;
        o.type = type;
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.08, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
        o.connect(g).connect(ctx.destination);
        o.start(at);
        o.stop(at + 0.2);
      });
    } catch (_) {}
  };
  const pop = (text) => {
    const el = mk("div", text, "pop");
    (dlg.open ? dlg : document.body).append(el);
    setTimeout(() => el.remove(), 1400);
  };

  const hud = mk("button", "", "hud", () => menu(true));
  document.querySelector(".header").after(hud);
  const draw = () => {
    const from = (level() - 1) ** 2 * 100, to = level() ** 2 * 100;
    hud.replaceChildren(mk("b", `⭐ ${L("Рівень", "Level")} ${level()} · ${rank()}`), mk("span", `${xp - from} / ${to - from} XP`));
    hud.style.setProperty("--fill", `${((xp - from) / (to - from)) * 100}%`);
  };

  // three tasks a day and a streak of days played
  const day = (shift = 0) => new Date(Date.now() - shift * 864e5).toLocaleDateString("sv");
  const TASKS = [["wins", 5, "Вгадай 5 треків", "Guess 5 tracks"], ["combo", 3, "3 правильні поспіль", "3 correct in a row"], ["rounds", 10, "Зіграй 10 раундів", "Play 10 rounds"]];
  const quests = () => {
    const q = store("quests");
    return q?.date === day() ? q : { date: day(), wins: 0, combo: 0, rounds: 0, done: [] };
  };
  const days = () => {
    const d = store("days");
    return d && (d.last === day() || d.last === day(1)) ? d : { last: "", count: 0 };
  };
  const track = (won) => {
    const d = days();
    if (d.last !== day()) store("days", { last: day(), count: d.count + 1 });
    const q = quests();
    q.rounds++;
    if (won) q.wins++;
    q.combo = Math.max(q.combo, combo);
    TASKS.forEach(([key, goal, uk, en]) => {
      if (q[key] < goal || q.done.includes(key)) return;
      q.done.push(key);
      xp += 150;
      store("xp", xp);
      draw();
      setTimeout(() => pop(`🎁 +150 XP`), 900);
    });
    store("quests", q);
  };

  const result = (won) => {
    if (!won) { combo = 0; track(false); return beep([220, 160], "sawtooth"); }
    const before = level(), gain = 50 + Math.min(combo, 5) * 10;
    combo++;
    xp += gain;
    store("xp", xp);
    draw();
    track(true);
    if (level() > before) { beep([523, 659, 784, 1047]); return pop(L(`⬆️ Рівень ${level()}!`, `⬆️ Level ${level()}!`)); }
    beep([523, 784]);
    pop(combo > 1 ? `+${gain} XP · 🔥 x${combo}` : `+${gain} XP`);
  };
  // очки, серія й статистика в усіх режимах, крім класики (там їх рахує app.js): «✅ +3» дає 300, просто «✅» дає 100
  const earn = (text) => {
    const won = text.startsWith("✅"), stats = getStats();
    if (won) score += Math.min(6, Number(text.match(/^✅ \+(\d+)/)?.[1]) || 1) * 100;
    streak = won ? streak + 1 : 0;
    stats.played++;
    if (won) stats.won++;
    stats.best = Math.max(stats.best, streak);
    localStorage.setItem("melodix_score", score);
    localStorage.setItem("melodix_streak", streak);
    localStorage.setItem("melodix_stats", JSON.stringify(stats));
    updateStatsUI();
    if (streak >= 5) unlock("streak");
    if (score >= 5000) unlock("rich");
    window.saveScore?.();
  };
  const finish = finishRound;
  finishRound = (won) => { const fresh = !roundFinished; finish(won); if (fresh) result(won); };
  // mini-games announce answers with a tick or a cross
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => {
    const text = n.nodeType === 1 && n.tagName === "P" ? n.textContent : "";
    if (/^[✅❌]/.test(text)) { earn(text); result(text.startsWith("✅")); }
  }))).observe(dlg, { childList: true, subtree: true });

  const home = mk("div", "", "home");
  document.body.append(home);
  function menu(show) {
    home.hidden = !show;
    if (!show) return;
    stopAudio();
    const go = (fn) => () => { menu(false); beep([440]); fn?.(); };
    const games = () => document.querySelectorAll("nav.games button");
    const items = [
      [L("▶ ГРАТИ", "▶ PLAY"), "big"],
      [L("🎯 5 треків дня", "🎯 Daily five"), "", () => document.querySelector(".five").click()],
      [L("🎵 Плейлисти", "🎵 Playlists"), "", () => document.querySelector(".shelf").scrollIntoView({ behavior: "smooth" })],
      [L("⚡ Бліц", "⚡ Blitz"), "", () => games()[1].click()],
      [L("🎉 Вечірка з друзями", "🎉 Party with friends"), "", () => games()[0].click()],
    ];
    const q = quests(), list = mk("div", "", "quests");
    list.append(mk("b", `${L("Завдання дня", "Daily tasks")} · 🔥 ${days().count} ${L("дн.", "days")}`));
    TASKS.forEach(([key, goal, uk, en]) => {
      const row = mk("div", "");
      const bar = Object.assign(document.createElement("progress"), { max: goal, value: Math.min(q[key], goal) });
      row.append(mk("span", `${q.done.includes(key) ? "✅" : "🎁"} ${L(uk, en)}`), bar);
      list.append(row);
    });
    if (window.renderHub) return window.renderHub(home, { menu, list, level: level(), rank: rank() });
    home.replaceChildren(mk("h1", "MELODIX"), mk("p", `${L("Рівень", "Level")} ${level()} · ${rank()} · ${xp} XP`), ...items.map(([text, cls, fn]) => mk("button", text, cls, go(fn))),
      mk("button", uiLang === "en" ? "Українською" : "In English", "small", () => { document.querySelector(`.ui-lang-btn[data-lang="${uiLang === "en" ? "uk" : "en"}"]`).click(); menu(true); draw(); }), list);
  }
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", draw));
  // keys must not control the game hidden behind the menu
  window.addEventListener("keydown", (e) => { if (!home.hidden && !dlg.open) e.stopImmediatePropagation(); }, true);
  draw();
  menu(!location.hash.startsWith("#duel="));
})();
