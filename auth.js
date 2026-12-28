(() => {
  const db = SUPABASE_URL && SUPABASE_KEY && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  let user = null;
  const login = mk("button", "👤 Увійти", "stats", account);
  document.querySelector(".header-right").prepend(mk("button", "🏆 Лідери", "stats", leaders), login);
  const notReady = () => box.append(mk("p", "Акаунти ще не налаштовані: заповни config.js.", "mid"));
  const viaGoogle = () => (user.app_metadata?.providers || [user.app_metadata?.provider]).includes("google");
  // Google передає справжнє ім'я, а таблицю лідерів бачать усі, тому без вибраного ніка його не показуємо
  const nickOf = () => user.user_metadata?.nick || (viaGoogle() ? "" : user.user_metadata?.name) || "";
  const nameOf = () => nickOf() || "Гравець";
  const en = () => uiLang === "en";

  // кнопка з'являється сама, щойно Google увімкнено в Supabase (Authentication → Sign In / Providers).
  // У Telegram її немає: Google не дозволяє вхід у вбудованих браузерах
  let google = null;
  const googleReady = () => (google ||= window.inTelegram ? Promise.resolve(false) :
    fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: SUPABASE_KEY } }).then((r) => r.json()).then((s) => !!s.external?.google)
      .catch(() => { google = null; return false; }));

  // Власники сайту (supabase-3.sql). Тут лише вигляд: самі права перевіряє база
  let owners = new Set();
  const loadOwners = async () => {
    const { data } = await db.from("owners").select("user_id");
    if (!data) return;
    owners = new Set(data.map((r) => r.user_id));
    ownersReady = true;
    showName();
    adsForOwner();
  };
  const isOwner = () => !!user && owners.has(user.id);
  // Власник не бачить реклами. Вона вантажиться раніше за вхід, тому позначку читає index.html
  let ownersReady = false, sessionReady = false;
  function adsForOwner() {
    if (!ownersReady || !sessionReady) return;
    try {
      if (!isOwner()) return localStorage.removeItem("mx_no_ads");
      localStorage.setItem("mx_no_ads", "1");
      if (!window.noAds && localStorage.getItem("mx_no_ads") === "1") location.reload(); // прибрати вже завантажену рекламу
    } catch (_) {}
  }

  const showName = () => (login.textContent = user ? `👤 ${nameOf()}${isOwner() ? " 👑" : ""}` : "👤 Увійти");
  async function siteStats() {
    openGame(en() ? "Site statistics" : "Статистика сайту");
    const me = game, { data, error } = await db.rpc("owner_stats");
    if (me !== game) return;
    if (error || !data.length) return box.append(mk("p", error ? (en() ? "Could not load the statistics." : "Не вдалося завантажити статистику.") : (en() ? "No data yet." : "Даних поки немає.")));
    const days = {};
    data.forEach((r) => ((days[r.day] ||= {})[r.event] = r.n));
    const table = mk("table", "", "owner-stats");
    const row = (cells, tag) => { const tr = mk("tr"); tr.append(...cells.map((c) => mk(tag, String(c)))); table.append(tr); };
    row(en() ? ["Day", "Visits", "New", "Players", "Rounds"] : ["День", "Візити", "Нові", "Грали", "Раунди"], "th");
    Object.entries(days).forEach(([day, e]) => row([day.slice(8) + "." + day.slice(5, 7), ...["visit", "new", "play", "round"].map((k) => e[k] || 0)], "td"));
    box.append(table);
  }
  async function setNick(nick) {
    const { data, error } = await db.auth.updateUser({ data: { nick } });
    if (error) return error;
    user = data.user;
    showName();
    await save();
  }
  function askNick() {
    openGame(en() ? "Choose a nickname" : "Вибери нік");
    const field = Object.assign(mk("input", "", "field"), { type: "text", maxLength: 20, value: nickOf(), placeholder: en() ? "Nickname" : "Нік" });
    const status = mk("p");
    box.append(mk("p", en() ? "Everyone sees it on the leaderboard." : "Його бачитимуть усі в таблиці лідерів."), field,
      mk("button", en() ? "Save" : "Зберегти", "btn primary full-width", async () => {
        const nick = field.value.trim();
        if (nick.length < 2) return (status.textContent = "Введи нік від 2 символів");
        status.textContent = "Зачекай...";
        const me = game, error = await setNick(nick);
        if (me !== game) return;
        if (error) return (status.textContent = error.message);
        dlg.close();
      }), status);
  }

  // Черга очок (mx_owed): зароблене, якого база ще не підтвердила. { id, n, sent: { from, to } }
  // sent записуємо до відправлення: якщо сторінку закрили раніше за відповідь, наступного разу видно, що очки вже дійшли
  let seen = score; // скільки очок цієї вкладки вже враховано в черзі
  const setScore = (n) => { score = seen = Math.max(0, n); localStorage.setItem("melodix_score", score); updateStatsUI(); };
  const queue = () => { const q = store("owed"); return q?.id === user?.id ? q : null; };
  const owe = () => {
    const q = user && queue();
    if (!q || score === seen) return;
    store("owed", { ...q, n: q.n + score - seen });
    seen = score;
  };
  let saving = Promise.resolve();
  const inTurn = (job) => (saving = saving.then(() => (navigator.locks ? navigator.locks.request("mx-score", job) : job())).catch(console.error));
  const save = () => { owe(); return inTurn(push); };
  // що вже є в базі; перший вхід на цьому пристрої ще й заводить чергу
  async function pull() {
    const id = user?.id, { data, error } = await db.from("scores").select("name,score,streak").eq("user_id", id).maybeSingle();
    if (error || !id || user?.id !== id) { if (error) console.error(error); return null; }
    const known = data?.score ?? 0;
    owe();
    let q = queue();
    if (!q) {
      // mx_base лишила попередня версія: ті очки вже в базі. Інакше це гість, який приніс свій прогрес
      const old = store("base")?.id === id;
      q = { id, n: old ? 0 : Math.max(0, score - known) };
      localStorage.removeItem("mx_base");
      // до 29.12.2026 очки давала лише класика, а XP ішов з усіх режимів: один раз на пристрій піднімаємо очки до XP
      if (!store("restored")) q.n = Math.max(q.n, (store("xp") || 0) - known);
      store("restored", 1);
    }
    if (q.sent) {
      const { from, to } = q.sent;
      // база могла обрізати завелике зростання: тоді дійшла лише частина
      if (known !== from) q.n -= known > from && known < to ? known - from : to - from;
      delete q.sent;
    }
    store("owed", q);
    setScore(known + q.n);
    return { id, known, data };
  }
  async function push() {
    if (!db || !user || !nickOf()) return;
    const row = await pull();
    if (!row) return;
    const { id, known } = row, to = score;
    store("owed", { ...queue(), sent: { from: known, to } });
    const { data, error } = await db.from("scores").upsert({ user_id: id, name: nameOf(), score: to, streak }).select("score").single();
    if (error) return console.error(error); // sent лишається: наступна спроба з'ясує, чи дійшло
    if (user?.id !== id) return;
    owe();
    const q = queue();
    store("owed", { id, n: q.n - (data.score - known) });
  }
  // міні-ігри відповідають часто: зберігаємо раз на 2 секунди і коли сторінку ховають
  let later = 0;
  const flush = () => { if (!later) return; clearTimeout(later); later = 0; save(); };
  window.saveScore = () => { owe(); later ||= setTimeout(flush, 2000); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { owe(); flush(); } });
  addEventListener("pagehide", owe);
  async function load() {
    let row = null;
    await inTurn(async () => { row = await pull(); });
    if (!row) return;
    const { data } = row;
    if (data) {
      streak = Math.max(streak, data.streak);
      localStorage.setItem("melodix_streak", streak);
      updateStatsUI();
    }
    if (nickOf()) return save();
    // хто вже грав із поштою, зберігає свій нік; новий гравець вибирає сам
    if (data?.name) await setNick(data.name);
    else askNick();
  }

  function account() {
    openGame(user ? nameOf() : "Акаунт");
    if (!db) return notReady();
    if (user) {
      const note = mk("p");
      const remove = mk("button", en() ? "Delete account" : "Видалити акаунт", "btn danger full-width", async () => {
        if (!confirm(en() ? "Delete the account and results for good?" : "Видалити акаунт і результати назавжди?")) return;
        const { error } = await db.rpc("delete_me");
        if (error) return (note.textContent = en() ? "Could not delete the account." : "Не вдалося видалити акаунт.");
        await db.auth.signOut({ scope: "local" });
        localStorage.setItem("melodix_score", 0);
        user = null; localStorage.removeItem("mx_owed"); score = seen = 0;
        localStorage.setItem("melodix_streak", 0);
        location.reload();
      });
      if (isOwner()) box.append(mk("p", en() ? "👑 Site owner" : "👑 Власник сайту", "owner"), mk("button", en() ? "📊 Site statistics" : "📊 Статистика сайту", "btn primary full-width", siteStats));
      box.append(mk("p", `Очки: ${score}`, "mid"), mk("button", en() ? "Change nickname" : "Змінити нік", "btn secondary full-width", askNick), mk("button", "Вийти", "btn secondary full-width", async () => {
        await save();
        await db.auth.signOut();
        // local progress belongs to the account that just left
        localStorage.setItem("melodix_score", 0);
        user = null; localStorage.removeItem("mx_owed"); score = seen = 0;
        localStorage.setItem("melodix_streak", 0);
        location.reload();
      }), remove, note);
      return;
    }
    const input = (type, placeholder) => Object.assign(mk("input", "", "field"), { type, placeholder });
    const name = input("text", "Нік (тільки для реєстрації)"), email = input("email", "Email"), pass = input("password", "Пароль (від 6 символів)");
    name.maxLength = 20;
    const status = mk("p");
    const submit = async (register) => {
      if (register && name.value.trim().length < 2) return (status.textContent = "Введи нік від 2 символів");
      status.textContent = "Зачекай...";
      const data = { email: email.value.trim(), password: pass.value };
      const res = register ? await db.auth.signUp({ ...data, options: { data: { name: name.value.trim() } } }) : await db.auth.signInWithPassword(data);
      if (res.error) return (status.textContent = res.error.message);
      if (!res.data.session) return (status.textContent = "Перевір пошту й підтверди реєстрацію");
      dlg.close();
    };
    box.append(name, email, pass, mk("button", "Увійти", "btn primary full-width", () => submit(false)), mk("button", "Зареєструватися", "btn secondary full-width", () => submit(true)), status);
    const me = game;
    googleReady().then((ok) => {
      if (!ok || me !== game) return;
      const button = mk("button", en() ? "Continue with Google" : "Увійти через Google", "btn google full-width", async () => {
        status.textContent = "Зачекай...";
        const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
        if (error) status.textContent = error.message;
      });
      button.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>');
      box.querySelector("h2").after(button, mk("p", en() ? "or with email" : "або з поштою", "or"));
    });
  }

  async function leaders() {
    openGame("Таблиця лідерів");
    if (!db) return notReady();
    const me = game, status = mk("p", "Завантаження...", "mid");
    box.append(status);
    const hidden = new Set(isOwner() ? (await db.rpc("owner_hidden")).data || [] : []);
    const { data, error } = await db.from("scores").select("user_id,name,score,streak").order("score", { ascending: false }).limit(20);
    if (me !== game) return;
    if (error || !data.length) return (status.textContent = error ? "Не вдалося завантажити таблицю" : "Поки порожньо");
    const board = mk("ol", "", "board");
    const number = (n) => n.toLocaleString(en() ? "en" : "uk");
    const row = (r, place) => {
      const crown = owners.has(r.user_id), mine = r.user_id === user?.id;
      const line = mk("li", "", (crown ? "owner " : "") + (mine ? "mine" : ""));
      line.append(mk("span", ["🥇", "🥈", "🥉"][place - 1] || String(place), "place"), mk("span", `${crown ? "👑 " : ""}${r.name}${mine ? (en() ? " (you)" : " (ти)") : ""}`, "who"));
      if (r.streak > 1) line.append(mk("small", `🔥 ${r.streak}`));
      line.append(mk("b", number(r.score)));
      if (isOwner() && !crown) {
        const off = hidden.has(r.user_id);
        line.classList.toggle("off", off);
        line.append(mk("button", off ? (en() ? "Show" : "Показати") : (en() ? "Hide" : "Сховати"), "chip", async (e) => {
          e.target.disabled = true;
          const { error } = await db.rpc("owner_hide", { target: r.user_id, hide: !off });
          if (error) return (e.target.textContent = en() ? "Error" : "Помилка");
          if (me === game) leaders();
        }));
      }
      return line;
    };
    status.remove();
    board.append(...data.map((r, i) => row(r, i + 1)));
    box.append(board);
    if (!user) return box.append(mk("button", en() ? "Sign in to join the leaderboard" : "Увійти й потрапити в таблицю", "btn primary full-width", account));
    if (data.some((r) => r.user_id === user.id)) return;
    // гравець поза першою двадцяткою теж бачить своє місце
    const { data: own } = await db.from("scores").select("user_id,name,score,streak").eq("user_id", user.id).maybeSingle();
    if (!own || me !== game) return;
    const { count } = await db.from("scores").select("user_id", { count: "exact", head: true }).gt("score", own.score);
    if (me === game && count != null) board.append(mk("li", "···", "gap"), row(own, Math.max(count + 1, data.length + 1)));
  }

  if (!db) return;
  loadOwners();
  db.auth.onAuthStateChange((_, session) => {
    const changed = session?.user.id !== user?.id;
    user = session?.user || null;
    sessionReady = true;
    showName();
    adsForOwner();
    if (user && changed) setTimeout(load, 0);
  });
  // Google міг повернути відмову замість входу
  const back = new URLSearchParams(location.hash.slice(1) || location.search);
  if (back.get("error_description")) {
    history.replaceState(null, "", location.pathname);
    setTimeout(() => { openGame("Акаунт"); box.append(mk("p", en() ? "Google sign-in did not finish. Try again." : "Вхід через Google не завершився. Спробуй ще раз."), mk("small", back.get("error_description").slice(0, 200))); }, 500);
  }
  const finish = finishRound;
  finishRound = (won) => { const fresh = !roundFinished; finish(won); if (fresh) save(); };
})();
