const $ = (id) => document.getElementById(id);
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem("mx_" + k) || "null") : localStorage.setItem("mx_" + k, JSON.stringify(v));
const mk = (tag, text, cls, onclick) => Object.assign(document.createElement(tag), { textContent: text || "", className: cls || "", onclick: onclick || null });
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const label = (tr) => `${tr.artist} — ${tr.title}`;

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
      const field = Object.assign(mk("input", "", "field"), { value: link, readOnly: true, onfocus: (e) => e.target.select() });
      area.append(mk("p", "Надішли це посилання другу:"), field);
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
    box.append(mk("p", `Суперник набрав ${data.s}`), mk("button", "Почати", "btn primary full-width", () => play("duel", seeds, Number(data.s))));
  } catch (_) { alert("Посилання пошкоджене"); }
}
function duelMenu() {
  open("Дуель");
  const field = Object.assign(mk("input", "", "field"), { placeholder: "Встав посилання друга" });
  box.append(mk("button", "Створити виклик", "btn primary full-width", () => play("duel")), field, mk("button", "Прийняти", "btn secondary full-width", () => joinDuel(field.value)));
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
getPoolByMode = (mode) => mode === "guess_lang" ? (baseCatalog || tracksCatalog).filter((t) => t.language) : prevPool(mode);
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

// Toolbar
const bar = mk("nav", "", "modes");
[["⚡ Бліц", () => play("blitz")], ["📆 Рік", () => play("year")], ["⚔️ Дуель", duelMenu], ["🎧 Плейлист", playlistMenu], ["🏅 Досягнення", showBadges]].forEach(([name, fn]) => bar.append(mk("button", name, "mode-btn", fn)));
document.querySelector(".card").before(bar);

// Multi-tier Hints System (up to 4 hints per round in normal mode, up to 2 in guess_lang)
const hintWrap = mk("div", "", "hint-panel");
const hintOut = mk("div", "", "hint-list");
let hintStep = 0;

function getHintsForTrack(tr) {
  if (!tr) return [];
  if (currentMode === "guess_lang") {
    return [
      { cost: 50, label: "Прибрати 2 мови" },
      { cost: 80, label: "Прибрати ще 1 мову" }
    ];
  }
  const title = (tr.title || "").trim();
  const artist = (tr.artist || "").trim();
  const hints = [
    { cost: 50, label: "Рік і жанр", text: `📅 ${tr.year || "—"} • ${tr.genre || "Pop"}` },
    { cost: 75, label: "Країна / мова", text: `${tr.flag || "🌍"} ${tr.language || tr.country || "—"}` },
    { cost: 100, label: "Перша літера назви", text: `🔤 Назва: «${title[0] || "?"}...» (${title.length} симв.)` },
    { cost: 125, label: "Перша літера виконавця", text: `🎤 Виконавець: «${artist[0] || "?"}...»` }
  ];
  return hints;
}

const hintBtn = mk("button", "💡 Підказка", "mode-btn");
const hintMsg = mk("p", "", "status-text");

function updateHintBtn() {
  const hints = getHintsForTrack(currentTrack);
  if (!currentTrack || roundFinished) {
    hintBtn.textContent = "💡 Підказки";
    hintBtn.disabled = true;
    return;
  }
  if (hintStep >= hints.length) {
    hintBtn.textContent = "✅ Усі підказки відкрито";
    hintBtn.disabled = true;
    return;
  }
  const next = hints[hintStep];
  hintBtn.textContent = `💡 ${next.label} (−${next.cost}) [${hintStep + 1}/${hints.length}]`;
  hintBtn.disabled = false;
}

hintBtn.onclick = () => {
  if (!currentTrack || roundFinished) return;
  const hints = getHintsForTrack(currentTrack);
  if (hintStep >= hints.length) return;
  const h = hints[hintStep];
  if (score < h.cost) {
    hintMsg.textContent = `Потрібно ${h.cost} очок для цієї підказки`;
    return;
  }

  score -= h.cost;
  localStorage.setItem("melodix_score", score);
  updateStatsUI();
  hintMsg.textContent = "";

  if (currentMode === "guess_lang") {
    const removeCount = hintStep === 0 ? 2 : 1;
    const wrong = [...langOptions.children].filter((b, i) => LANGUAGES_LIST[i] !== currentTrack.language && !b.disabled);
    shuffle(wrong).slice(0, removeCount).forEach((b) => {
      b.disabled = true;
      b.style.opacity = "0.35";
    });
    hintOut.append(mk("span", "✂️ Прибрано зайві варіанти", "hint-chip"));
  } else {
    hintOut.append(mk("span", h.text, "hint-chip"));
  }

  hintStep++;
  updateHintBtn();
};

hintWrap.append(hintBtn, hintMsg, hintOut);
$("attempts-list").before(hintWrap);

const prevLoad = loadNewRound;
loadNewRound = () => {
  hintStep = 0;
  hintOut.replaceChildren();
  hintMsg.textContent = "";
  const res = prevLoad();
  setTimeout(updateHintBtn, 150);
  return res;
};
if (location.hash.startsWith("#duel=")) joinDuel(location.hash);

// Studio v8: merge curated 120+ track pack into tracksCatalog without duplicates
(() => {
  const extra = Array.isArray(window.MELODIX_EXTRA_TRACKS) ? window.MELODIX_EXTRA_TRACKS : [];
  if (!extra.length) return;
  const target = Array.isArray(window.tracksCatalog) ? window.tracksCatalog : (typeof tracksCatalog !== "undefined" ? tracksCatalog : null);
  if (!Array.isArray(target)) return;
  const seen = new Set(target.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
  let added = 0;
  for (const tr of extra) {
    const key = `${(tr.artist || "").toLowerCase()}::${(tr.title || "").toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      target.push(tr);
      added++;
    }
  }
  if (typeof baseCatalog !== "undefined" && Array.isArray(baseCatalog)) {
    const bSeen = new Set(baseCatalog.map((t) => `${(t.artist || "").toLowerCase()}::${(t.title || "").toLowerCase()}`));
    for (const tr of extra) {
      const key = `${(tr.artist || "").toLowerCase()}::${(tr.title || "").toLowerCase()}`;
      if (!bSeen.has(key)) {
        bSeen.add(key);
        baseCatalog.push(tr);
      }
    }
  }
  const railNote = document.querySelector(".rail-note");
  if (railNote && added > 0 && !document.getElementById("mx-catalog-count")) {
    const info = document.createElement("div");
    info.id = "mx-catalog-count";
    info.style.cssText = "margin-top:8px;font-size:11px;font-weight:700;color:var(--mint);";
    info.textContent = `🎵 Каталог: ${target.length} треків (+${added} нових)`;
    railNote.append(info);
  }
})();
