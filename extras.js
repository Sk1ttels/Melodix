const $ = (id) => document.getElementById(id);
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem("mx_" + k) || "null") : localStorage.setItem("mx_" + k, JSON.stringify(v));
const mk = (tag, text, cls, onclick) => Object.assign(document.createElement(tag), { textContent: text || "", className: cls || "", onclick: onclick || null });
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const label = (tr) => `${tr.artist} — ${tr.title}`;
// 1 трек, 2 треки, 5 треків
const trackCount = (n) => (uiLang === "en" ? `${n} tracks` : `${n} ${{ one: "трек", few: "треки" }[new Intl.PluralRules("uk").select(n)] || "треків"}`);

const dlg = mk("dialog"), box = mk("div");
dlg.append(box, mk("button", "Закрити", "btn secondary full-width", () => dlg.close()));
document.body.append(dlg);
const player = new Audio();
let game = 0, clock = null;
dlg.addEventListener("close", () => { game++; player.pause(); clearInterval(clock); });
function open(title) {
  stopAudio(); audio.pause(); player.pause(); clearInterval(clock); game++;
  box.replaceChildren(mk("h2", title));
  if (!dlg.open) dlg.showModal();
}

// Achievements
const BADGES = { fast: "Вгадано з 0,5 секунди", streak: "5 перемог поспіль", ua: "10 українських треків поспіль", rich: "5000 очок", blitz: "10 у бліці", duel: "Зіграна дуель", year: "Рік точно в ціль" };
function unlock(id) {
  const got = store("badges") || [];
  if (got.includes(id)) return;
  store("badges", [...got, id]);
  const toast = mk("div", "🏅 " + BADGES[id], "toast");
  (dlg.open ? dlg : document.body).append(toast);
  setTimeout(() => toast.remove(), 3000);
}
const prevFinish = finishRound;
finishRound = (won) => {
  if (roundFinished) return;
  const first = attemptIndex === 0;
  prevFinish(won);
  const ua = won && currentTrack.categories?.includes("ua") ? (store("ua") || 0) + 1 : 0;
  store("ua", ua);
  if (won && first) unlock("fast");
  if (streak >= 5) unlock("streak");
  if (ua >= 10) unlock("ua");
  if (score >= 5000) unlock("rich");
};
function showBadges() {
  open("Досягнення");
  const got = store("badges") || [];
  Object.entries(BADGES).forEach(([id, name]) => box.append(mk("p", (got.includes(id) ? "🏅 " : "🔒 ") + name)));
}

// Games: blitz, year, duel
async function play(type, seeds, rival) {
  open({ blitz: "Бліц", year: "Вгадай рік", duel: "Дуель" }[type]);
  const me = game, queue = seeds || shuffle(tracksCatalog), used = [];
  const info = mk("p"), area = mk("div");
  box.append(info, mk("button", "▶ Ще раз", "btn secondary full-width", () => { player.currentTime = 0; player.play(); }), area);
  let points = 0, time = 60, n = 0, waiting = false;
  const show = () => info.textContent = type === "blitz" ? `⏱ ${time} с, вгадано: ${points}` : `Трек ${n}/${Math.min(5, queue.length)}, очки: ${points}${rival != null ? `, суперник: ${rival}` : ""}`;
  const end = () => {
    waiting = false; clearInterval(clock); player.pause(); area.replaceChildren();
    info.textContent = `Результат: ${points}` + (rival != null ? `, суперник: ${rival}. ${points > rival ? "Перемога!" : points < rival ? "Поразка." : "Нічия."}` : "");
    if (type === "duel") {
      unlock("duel");
      const bytes = new TextEncoder().encode(JSON.stringify({ t: used, s: points }));
      const link = location.href.split("#")[0] + "#duel=" + btoa(String.fromCharCode(...bytes));
      area.append(mk("p", "Надішли це посилання другу:"), window.linkTools.link(link, "Виклик на дуель у Melodix!"));
    }
  };
  const next = async () => {
    waiting = false; player.pause(); area.replaceChildren(mk("p", "Завантаження..."));
    let tr = null;
    while (!tr && queue.length && !(type !== "blitz" && n >= 5)) {
      const r = await resolvePreview(queue.shift());
      if (me !== game) return;
      if (r && (type !== "year" || Number(r.year))) tr = r;
    }
    if (!tr) return end();
    n++; used.push([tr.artist, tr.title]); show();
    player.src = tr.previewUrl; player.play().catch(() => {});
    area.replaceChildren();
    waiting = true;
    const answer = (gain, note) => {
      if (!waiting) return;
      waiting = false; points += gain;
      if (type === "blitz") { if (gain) time += 3; if (points >= 10) unlock("blitz"); }
      show();
      area.querySelectorAll("button, input").forEach((el) => (el.disabled = true));
      area.append(mk("p", note));
      setTimeout(() => me === game && (type !== "blitz" || time > 0) && next(), type === "blitz" ? 700 : 1600);
    };
    if (type === "year") {
      const out = mk("h2", "2000");
      const range = Object.assign(mk("input", "", "field"), { type: "range", min: 1960, max: 2026, value: 2000, oninput: () => (out.textContent = range.value) });
      area.append(out, range, mk("button", "Відповісти", "btn primary full-width", () => {
        const diff = Math.abs(range.value - tr.year);
        if (!diff) unlock("year");
        answer(Math.max(0, 100 - diff * 10), `${label(tr)}: ${tr.year}`);
      }));
    } else {
      const others = shuffle([...new Set(tracksCatalog.map(label))].filter((x) => x !== label(tr))).slice(0, 3);
      shuffle([label(tr), ...others]).forEach((o) => area.append(mk("button", o, "lang-btn full-width", () => {
        const ok = o === label(tr);
        answer(ok ? (type === "blitz" ? 1 : 100) : 0, ok ? "✅ Правильно" : "❌ " + label(tr));
      })));
    }
  };
  if (type === "blitz") clock = setInterval(() => { if (waiting) { time--; show(); if (time <= 0) end(); } }, 1000);
  next();
}
function joinDuel(text) {
  try {
    const raw = atob(text.split("#duel=").pop().trim());
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    const seeds = data.t.map(([artist, title]) => ({ artist, title, query: `${artist} ${title}` }));
    open("Виклик на дуель");
    box.append(mk("p", data.s == null ? "Тебе викликають: вгадай ті самі треки" : `Суперник набрав ${data.s}`), mk("button", "Почати", "btn primary full-width", () => play("duel", seeds, data.s == null ? null : Number(data.s))));
  } catch (_) { alert("Посилання пошкоджене"); }
}
window.playDuel = (seeds) => play("duel", seeds);
function duelMenu() {
  open("Дуель");
  const field = Object.assign(mk("input", "", "field"), { placeholder: "Встав посилання друга" });
  box.append(...window.linkTools.duel(tracksCatalog), field, mk("button", "Прийняти", "btn secondary full-width", () => joinDuel(field.value)));
}

// Own playlist
let baseCatalog = null;
function applyPlaylist() {
  const saved = store("playlist");
  if (!saved?.length) return;
  baseCatalog = baseCatalog || tracksCatalog;
  tracksCatalog = saved;
  playType = "endless";
  applyUILanguage();
}
const prevPool = getPoolByMode;
getPoolByMode = (mode) => mode === "guess_lang" ? [...(baseCatalog || tracksCatalog), ...FALLBACK_TRACKS].filter((t) => LANGUAGES_LIST.includes(t.language)) : prevPool(mode);
function playlistMenu() {
  open("Свій плейлист");
  const field = Object.assign(mk("input", "", "field"), { placeholder: "Виконавці через кому" });
  const status = mk("p");
  box.append(field, mk("button", "Зібрати", "btn primary full-width", async () => {
    status.textContent = "Шукаю...";
    const found = [];
    for (const name of field.value.split(",").map((s) => s.trim()).filter(Boolean)) {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=15`;
      const data = await fetch(url).then((r) => r.json()).catch(() => jsonp(url)).catch(() => null);
      (data?.results || []).filter((x) => x.previewUrl).forEach((x) => found.push({ id: "pl_" + x.trackId, title: x.trackName, artist: x.artistName, previewUrl: x.previewUrl, cover: (x.artworkUrl100 || "").replace("100x100", "400x400"), year: (x.releaseDate || "").slice(0, 4), genre: x.primaryGenreName, categories: [] }));
    }
    if (found.length < 4) return (status.textContent = "Замало треків. Спробуй інших виконавців.");
    store("playlist", found); applyPlaylist(); dlg.close(); loadNewRound();
  }), mk("button", "Повернути стандартні треки", "btn secondary full-width", () => { store("playlist", []); location.reload(); }), status);
}

// Toolbar and paid hint
const bar = mk("nav", "", "modes");
[["⚡ Бліц", () => play("blitz")], ["📆 Рік", () => play("year")], ["⚔️ Дуель", duelMenu], ["🎧 Плейлист", playlistMenu], ["🏅 Досягнення", showBadges]].forEach(([name, fn]) => bar.append(mk("button", name, "mode-btn", fn)));
document.querySelector(".card").before(bar);
const hintOut = mk("p", "", "status-text");
const hintBtn = mk("button", "💡 Підказка (−100)", "mode-btn", () => {
  if (!currentTrack || roundFinished || score < 100) return (hintOut.textContent = "Потрібно 100 очок і активний раунд");
  if (currentMode === "guess_lang") {
    const wrong = [...langOptions.children].filter((b, i) => LANGUAGES_LIST[i] !== currentTrack.language && !b.disabled);
    shuffle(wrong).slice(0, 2).forEach((b) => (b.disabled = true));
  } else hintOut.textContent = `Назва починається на «${currentTrack.title[0]}»`;
  score -= 100; localStorage.setItem("melodix_score", score); updateStatsUI();
  hintBtn.disabled = true;
});
$("attempts-list").before(hintBtn, hintOut);
const prevLoad = loadNewRound;
loadNewRound = () => { hintBtn.disabled = false; hintOut.textContent = ""; return prevLoad(); };
if (location.hash.startsWith("#duel=")) joinDuel(location.hash);
