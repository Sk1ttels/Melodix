(() => {
  const db = SUPABASE_URL && SUPABASE_KEY && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  let user = null;
  const login = mk("button", "👤 Увійти", "stats", account);
  document.querySelector(".header-right").prepend(mk("button", "🏆 Лідери", "stats", leaders), login);
  const notReady = () => box.append(mk("p", "Акаунти ще не налаштовані: заповни config.js.", "mid"));
  const nameOf = () => user.user_metadata?.name || "Гравець";

  async function save() {
    if (!db || !user) return;
    const { error } = await db.from("scores").upsert({ user_id: user.id, name: nameOf(), score, streak });
    if (error) console.error(error);
  }
  async function load() {
    const { data } = await db.from("scores").select("score,streak").eq("user_id", user.id).maybeSingle();
    if (data) {
      score = Math.max(score, data.score);
      streak = Math.max(streak, data.streak);
      localStorage.setItem("melodix_score", score);
      localStorage.setItem("melodix_streak", streak);
      updateStatsUI();
    }
    await save();
  }

  function account() {
    openGame(user ? nameOf() : "Акаунт");
    if (!db) return notReady();
    if (user) {
      const en = () => uiLang === "en";
      const note = mk("p");
      const remove = mk("button", en() ? "Delete account" : "Видалити акаунт", "btn secondary full-width", async () => {
        if (!confirm(en() ? "Delete the account and results for good?" : "Видалити акаунт і результати назавжди?")) return;
        const { error } = await db.rpc("delete_me");
        if (error) return (note.textContent = en() ? "Could not delete the account." : "Не вдалося видалити акаунт.");
        await db.auth.signOut({ scope: "local" });
        localStorage.setItem("melodix_score", 0);
        localStorage.setItem("melodix_streak", 0);
        location.reload();
      });
      box.append(mk("p", `Очки: ${score}`, "mid"), mk("button", "Вийти", "btn secondary full-width", async () => {
        await save();
        await db.auth.signOut();
        // local progress belongs to the account that just left
        localStorage.setItem("melodix_score", 0);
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
  }

  async function leaders() {
    openGame("Таблиця лідерів");
    if (!db) return notReady();
    const me = game, status = mk("p", "Завантаження...", "mid");
    box.append(status);
    const { data, error } = await db.from("scores").select("user_id,name,score").order("score", { ascending: false }).limit(20);
    if (me !== game) return;
    status.textContent = error ? "Не вдалося завантажити таблицю" : data.length ? "" : "Поки порожньо";
    (data || []).forEach((r, i) => box.append(mk("p", `${["🥇", "🥈", "🥉"][i] || i + 1 + "."} ${r.name}: ${r.score}${r.user_id === user?.id ? " (ти)" : ""}`)));
  }

  if (!db) return;
  db.auth.onAuthStateChange((_, session) => {
    const changed = session?.user.id !== user?.id;
    user = session?.user || null;
    login.textContent = user ? "👤 " + nameOf() : "👤 Увійти";
    if (user && changed) setTimeout(load, 0);
  });
  const finish = finishRound;
  finishRound = (won) => { const fresh = !roundFinished; finish(won); if (fresh) save(); };
})();
