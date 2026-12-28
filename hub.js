(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const IDS = ["lite", "classic", "pop", "rock", "rap", "ua", "asia", "latin", "world"];
  const NEWS = [
    ["🆕 Нові пісні щодня", "🆕 New songs every day", "Кожен режим щодня отримує пісні з сьогоднішніх чартів.", "Every mode gets songs from today’s charts."],
    ["🔁 Невгадані пісні", "🔁 Missed songs", "Не впізнав трек? Він чекатиме на другу спробу в «Соло».", "Missed a track? It waits for a second try in Solo."],
    ["🔑 Вхід через Google", "🔑 Google sign-in", "Збережи очки й потрап у таблицю лідерів.", "Keep your points and join the leaderboard."],
    ["📈 Чарти й TikTok", "📈 Charts and TikTok", "Топ iTunes, свіжі релізи та хіти TikTok.", "iTunes top songs, fresh releases and TikTok hits."],
    ["⚔️ Виклич друга", "⚔️ Challenge a friend", "Посилання на дуель і паті з будь-якого плейлиста.", "Duel and party links from any playlist."],
    ["🎄 Зимовий Melodix", "🎄 Winter Melodix", "Нова головна, сніг і таблиця рекордів.", "New home screen, snow and records."],
    ["✨ Режим Лайт", "✨ Lite mode", "20 секунд і чотири картки з обкладинками.", "20 seconds and four cover cards."],
    ["⏪ Реверс", "⏪ Reverse", "Обери плейлист і впізнай трек задом наперед.", "Pick a playlist and name the track backwards."],
    ["🎯 5 треків дня", "🎯 Daily five", "Щодня нові треки, максимум 30 очок.", "New tracks daily, 30 points max."],
  ];
  // інші мої проєкти: Арена (той самий домен, тож видно рекорд із неї) та живі шпалери
  document.head.append(mk("style", `
    .home .more{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:12px}
    .home .more .hcard{min-height:170px;align-items:center;text-align:center;text-decoration:none}
  `));
  const more = () => {
    if (window.inTelegram) return [];
    const link = (title, text, href, cover) => {
      const a = Object.assign(mk("a", "", "hcard list"), { href, target: "_blank", rel: "noopener" });
      a.style.setProperty("--cover", `url("${cover}")`);
      a.append(mk("b", title), mk("small", text));
      return a;
    };
    let best = 0;
    try { best = Math.floor(Number(localStorage.getItem("arena-best")) || 0); } catch (_) {}
    const record = `${Math.floor(best / 60)}:${String(best % 60).padStart(2, "0")}`;
    const box = mk("div", "", "more"), s = mk("section", "");
    box.append(
      link(L("⚔️ Арена", "⚔️ Arena"), best ? L(`Твій рекорд ${record}. Протримаєшся довше?`, `Your record is ${record}. Can you last longer?`) : L("3D-гра на виживання: орди ворогів і боси", "3D survival game with hordes and bosses"), "../arena-game/", "arena.jpg"),
      link(L("🖥️ Живі шпалери", "🖥️ Live wallpaper"), L("Текст пісні зі Spotify на екрані комп’ютера", "Spotify lyrics on your computer desktop"), "wallpaper.html", "wallpaper.jpg"));
    s.append(mk("h2", L("Ще від Melodix", "More from Melodix")), box);
    return [s];
  };
  let tab = "main", news = 0, clock = null;

  window.renderHub = (home, ctx) => {
    const redraw = () => window.renderHub(home, ctx);
    const leave = (fn) => () => { ctx.menu(false); fn?.(); };
    const game_ = (i) => leave(() => document.querySelectorAll("nav.games button")[i].click());
    const play = (date) => leave(() => { window.dailyDate = date; document.querySelector(".five").click(); });
    const daily = play(null);
    const card = (icon, title, text, fn, cls = "") => {
      const b = mk("button", "", "hcard " + cls, fn);
      b.append(mk("i", icon), mk("b", title), mk("small", text));
      return b;
    };
    const section = (title, ...kids) => {
      const s = mk("section", "");
      s.append(mk("h2", title), ...kids);
      return s;
    };
    const grid = (cls, ...kids) => { const g = mk("div", "", cls); g.append(...kids); return g; };

    const logo = mk("strong", "MELO");
    logo.append(mk("span", "DIX"));
    const nav = grid("hnav", logo);
    [["main", "Головна", "Home"], ["solo", "Соло", "Solo"], ["countries", "Країни", "Countries"], ["friends", "З друзями", "Friends"]].forEach(([key, uk, en]) =>
      nav.append(mk("button", L(uk, en), key === tab ? "on" : "", () => { tab = key; redraw(); })));
    // sign in / registration lives in auth.js, this button only opens it
    const account = () => [...document.querySelectorAll(".header-right button")].find((b) => b.textContent.startsWith("👤"));
    nav.append(mk("button", account()?.textContent || "👤 Увійти", "", leave(() => account().click())));
    nav.append(mk("button", uiLang === "en" ? "UK" : "EN", "", () => { document.querySelector(`.ui-lang-btn[data-lang="${uiLang === "en" ? "uk" : "en"}"]`).click(); redraw(); }));

    const body = mk("div", "", "hbody");
    if (tab === "main") {
      // daily hero with today's five results and a countdown
      const state = store("five");
      const results = state?.date === new Date().toLocaleDateString("sv") ? state.results : [];
      const hero = mk("button", "", "hero", daily);
      const left = mk("small", "");
      const boxes = grid("boxes", ...[0, 1, 2, 3, 4].map((i) => mk("span", i < results.length ? (results[i] ? "✅" : "❌") : "?")));
      hero.append(mk("b", L("Щоденний", "Daily")), left, boxes, mk("em", L("Грати →", "Play →")));
      const countdown = () => {
        const now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const s = Math.floor((end - now) / 1000);
        left.textContent = L("П’ять треків дня, залишилось ", "Five tracks of the day, time left ") + [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
      };
      countdown();
      clearInterval(clock);
      clock = setInterval(countdown, 1000);

      const [uk, en, duk, den] = NEWS[news];
      const paper = grid("news", mk("span", `${L("Новини", "News")} ${news + 1} / ${NEWS.length}`), mk("h3", L(uk, en)), mk("p", L(duk, den)),
        grid("arrows", mk("button", "←", "", () => { news = (news + NEWS.length - 1) % NEWS.length; redraw(); }), mk("button", "→", "", () => { news = (news + 1) % NEWS.length; redraw(); })));

      const lists = grid("shelfrow", ...IDS.map((id, i) => {
        const pool = listPool(id), cover = pool.filter((x) => x.cover);
        const tile = card("", t().modes[id], trackCount(pool.length), leave(() => window.playlistDetails(id)), "list");
        if (cover.length) tile.style.setProperty("--cover", `url("${cover[(i * 7) % cover.length].cover}")`);
        return tile;
      }));

      let stats = {};
      try { stats = JSON.parse(localStorage.getItem("melodix_stats")) || {}; } catch (_) {}
      const table = document.createElement("table");
      [["🏆 " + L("Очки", "Points"), score], ["🔥 " + L("Найкраща серія", "Best streak"), stats.best || 0], ["🎵 " + L("Вгадано", "Guessed"), stats.won || 0], ["⭐ " + L("Рівень", "Level"), `${ctx.level} · ${ctx.rank}`], ["🎯 " + L("Сьогодні", "Today"), `${results.reduce((a, b) => a + b, 0)} / 30`]].forEach((row) => {
        const tr = table.insertRow();
        row.forEach((v) => (tr.insertCell().textContent = v));
      });

      const past = grid("past", ...[1, 2, 3, 4, 5, 6, 7].map((back) => {
        const d = new Date();
        d.setDate(d.getDate() - back);
        const date = d.toLocaleDateString("sv"), done = store("five_" + date) || (state?.date === date ? state : null);
        const points = done?.results.reduce((a, b) => a + b, 0);
        const b = mk("button", "", done?.results.length === 5 ? "done" : "", play(date));
        b.append(mk("b", String(d.getDate())), mk("small", done ? `${points}/30` : d.toLocaleDateString(uiLang === "en" ? "en" : "uk", { month: "short" })));
        return b;
      }));
      const hot = grid("hot", ...window.live.ids.map((id) => {
        const tile = card("", t().modes[id], window.live.text(id), leave(() => window.playlistDetails(id)), "list");
        tile.dataset.live = id;
        return tile;
      }));

      body.append(grid("top", hero, paper), ...window.tgPromo(), ...more(), section(L("🔥 Зараз популярне", "🔥 Popular now"), hot), section(L("Минулі дні", "Past days"), past), section(L("Плейлисти", "Playlists"), lists),
        grid("two", section(L("Мої рекорди", "My records"), table, mk("button", L("Таблиця лідерів →", "Leaderboard →"), "wide", leave(() => [...document.querySelectorAll(".header-right button")].find((b) => b.textContent.includes("🏆")).click()))), section("", ctx.list)));
    } else if (tab === "countries") {
      window.renderCountries(body, leave);
    } else if (tab === "solo") {
      body.append(section(L("Одиночні режими", "Solo modes"), grid("cards4",
        card("🎯", L("Щоденний", "Daily five"), L("5 треків, 30 очок", "5 tracks, 30 points"), daily),
        card("⌨️", L("Класика", "Classic"), L("Впиши назву, 6 спроб", "Type the title, 6 tries"), leave(() => document.querySelector("#type-endless").click())),
        card("⚡", L("Бліц", "Blitz"), L("60 секунд на все", "60 seconds, go"), game_(1)),
        card("📆", L("Вгадай рік", "Guess the year"), L("Коли вийшов трек?", "When was it released?"), game_(2)),
        card("🗣️", L("Вгадай мову", "Guess the language"), L("П’ять варіантів", "Five options"), leave(() => document.querySelector('.mode-btn[data-mode="guess_lang"]').click())),
        card("🎧", L("Свій плейлист", "Your playlist"), L("Посилання, файл, артисти", "Link, file, artists"), game_(4)),
        card("🔁", L("Невгадані", "Missed songs"), window.missed.count() ? trackCount(window.missed.count()) : L("Друга спроба", "A second try"), leave(() => window.missed.open())),
        card("🏅", L("Досягнення", "Achievements"), L("Збери всі сім", "Collect all seven"), game_(5)))));
    } else {
      body.append(section(L("Гра з друзями", "Play with friends"), grid("cards4",
        card("🎉", L("Вечірка", "Party"), L("2–4 гравці за одним екраном", "2–4 players, one screen"), game_(0)),
        card("⚔️", L("Дуель", "Duel"), L("Надішли другу посилання з викликом", "Send a friend a challenge link"), game_(3)))));
    }
    const snow = grid("snow", ...Array.from({ length: 28 }, (_, i) => {
      const f = mk("i", "❄");
      f.style.cssText = `left:${(i * 37) % 100}%;animation-delay:-${(i * 1.7) % 12}s;animation-duration:${8 + (i % 6)}s;font-size:${8 + (i % 4) * 4}px`;
      return f;
    }));
    home.replaceChildren(snow, nav, body);
    window.live.refresh();
  };

  // a silly line after every round
  const JOKES = {
    win: [["Вуха на мільйон 👂", "Golden ears 👂"], ["Шазам нервує 😎", "Shazam is nervous 😎"], ["Діджей, це ти? 🎧", "DJ, is that you? 🎧"], ["Сусіди аплодують 👏", "The neighbours applaud 👏"]],
    lose: [["Це був не твій трек 🙃", "Not your track 🙃"], ["Кіт знав відповідь 🐈", "The cat knew it 🐈"], ["Навушники не винні 🎧", "Don’t blame the headphones 🎧"], ["Наспівай ще раз у душі 🚿", "Practise in the shower 🚿"]],
  };
  const finish = finishRound;
  finishRound = (won) => {
    const fresh = !roundFinished;
    finish(won);
    if (!fresh) return;
    const list = JOKES[won ? "win" : "lose"];
    const toast = mk("div", L(...list[Math.floor(Math.random() * list.length)]), "toast");
    document.body.append(toast);
    setTimeout(() => toast.remove(), 2600);
  };

  // the catalog loads after the page, so redraw as soon as it is there
  const wait = setInterval(() => {
    if (!tracksCatalog.length) return;
    clearInterval(wait);
    document.querySelector(".ui-lang-btn.active").click();
    if (!document.querySelector(".home").hidden) document.querySelector(".hud").click();
  }, 300);
  document.querySelector(".hud").click();
})();
