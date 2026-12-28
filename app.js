const ATTEMPT_DURATIONS = [0.5, 1, 2, 4, 8, 15];
const MAX_DURATION = 15;

const I18N = {
  uk: {
    daily: "📅 Daily",
    endless: "♾️ Endless",
    attempt: "Спроба",
    loading: "Завантаження треку...",
    pressPlay: "Натисни ▶, щоб почути",
    sec: "сек",
    playing: "Грає",
    placeholder: "Введи назву треку або виконавця...",
    skip: "Пропустити (+час)",
    submit: "Відповісти",
    langPrompt: "Якою мовою або з якої країни цей трек?",
    langSkip: "Ще секунда (+час)",
    share: "Поділитися",
    copied: "Скопійовано!",
    next: "Наступний трек →",
    dailyDone: "Сьогоднішній Daily уже пройдено",
    win: "Вгадано!",
    lose: "Цього разу не вгадав",
    skipped: "Пропущено",
    wrong: "Не",
    yearHint: "Рік",
    genreHint: "Жанр",
    modes: {
      world: "🌍 World Mix",
      global: "🔥 Global",
      ua: "🇺🇦 Україна",
      asia: "🇰🇷 K-Pop / J-Pop",
      latin: "🇪🇸 Latin",
      guess_lang: "🗣️ Вгадай мову"
    }
  },
  en: {
    daily: "📅 Daily",
    endless: "♾️ Endless",
    attempt: "Attempt",
    loading: "Loading track...",
    pressPlay: "Press ▶ to hear",
    sec: "sec",
    playing: "Playing",
    placeholder: "Type song title or artist...",
    skip: "Skip (+time)",
    submit: "Guess",
    langPrompt: "What language or country is this song from?",
    langSkip: "More time (+sec)",
    share: "Share",
    copied: "Copied!",
    next: "Next track →",
    dailyDone: "Today's Daily is already completed",
    win: "Guessed!",
    lose: "Missed this one",
    skipped: "Skipped",
    wrong: "Not",
    yearHint: "Year",
    genreHint: "Genre",
    modes: {
      world: "🌍 World Mix",
      global: "🔥 Global",
      ua: "🇺🇦 Ukraine",
      asia: "🇰🇷 K-Pop / J-Pop",
      latin: "🇪🇸 Latin",
      guess_lang: "🗣️ Guess Language"
    }
  }
};

const FALLBACK_TRACKS = [
  { id: "fb_1", title: "Blinding Lights", artist: "The Weeknd", year: "2019", genre: "Pop", language: "English", country: "CA", flag: "🇺🇸", categories: ["global", "world"], query: "The Weeknd Blinding Lights" },
  { id: "fb_2", title: "Stefania", artist: "Kalush Orchestra", year: "2022", genre: "Hip-Hop", language: "Українська", country: "UA", flag: "🇺🇦", categories: ["ua", "world"], query: "Kalush Orchestra Stefania" },
  { id: "fb_3", title: "Dynamite", artist: "BTS", year: "2020", genre: "K-Pop", language: "Корейська", country: "KR", flag: "🇰🇷", categories: ["asia", "world"], query: "BTS Dynamite" },
  { id: "fb_4", title: "Idol", artist: "YOASOBI", year: "2023", genre: "J-Pop", language: "Японська", country: "JP", flag: "🇯🇵", categories: ["asia", "world"], query: "YOASOBI Idol" },
  { id: "fb_5", title: "Despacito", artist: "Luis Fonsi", year: "2017", genre: "Latin", language: "Іспанська", country: "PR", flag: "🇵🇷", categories: ["latin", "world"], query: "Luis Fonsi Despacito" },
  { id: "fx_0", artist: "Dua Lipa", title: "Levitating", categories: ["global", "world"], language: "English", flag: "🇬🇧", query: "Dua Lipa Levitating" },
  { id: "fx_1", artist: "Harry Styles", title: "As It Was", categories: ["global", "world"], language: "English", flag: "🇬🇧", query: "Harry Styles As It Was" },
  { id: "fx_2", artist: "Billie Eilish", title: "bad guy", categories: ["global", "world"], language: "English", flag: "🇺🇸", query: "Billie Eilish bad guy" },
  { id: "fx_3", artist: "Imagine Dragons", title: "Believer", categories: ["global", "world"], language: "English", flag: "🇺🇸", query: "Imagine Dragons Believer" },
  { id: "fx_4", artist: "Океан Ельзи", title: "Обійми", categories: ["ua", "world"], language: "Українська", flag: "🇺🇦", query: "Океан Ельзи Обійми" },
  { id: "fx_5", artist: "Jerry Heil", title: "Teresa & Maria", categories: ["ua", "world"], language: "Українська", flag: "🇺🇦", query: "Jerry Heil Teresa & Maria" },
  { id: "fx_6", artist: "Go_A", title: "Shum", categories: ["ua", "world"], language: "Українська", flag: "🇺🇦", query: "Go_A Shum" },
  { id: "fx_7", artist: "BLACKPINK", title: "Pink Venom", categories: ["asia", "world"], language: "Корейська", flag: "🇰🇷", query: "BLACKPINK Pink Venom" },
  { id: "fx_8", artist: "PSY", title: "Gangnam Style", categories: ["asia", "world"], language: "Корейська", flag: "🇰🇷", query: "PSY Gangnam Style" },
  { id: "fx_9", artist: "Shakira", title: "Waka Waka", categories: ["latin", "world"], language: "Іспанська", flag: "🇨🇴", query: "Shakira Waka Waka" },
  { id: "fx_10", artist: "J Balvin", title: "Mi Gente", categories: ["latin", "world"], language: "Іспанська", flag: "🇨🇴", query: "J Balvin Mi Gente" }
];

const LANGUAGES_LIST = ["English", "Українська", "Корейська", "Японська", "Іспанська"];

let uiLang = localStorage.getItem("melodix_ui_lang") || "uk";
let playType = localStorage.getItem("melodix_play_type") || "daily";
let currentMode = "world";
let tracksCatalog = [];
let currentTrack = null;
let attemptIndex = 0;
let isPlaying = false;
let roundFinished = false;
let playTimer = null;
let progressRaf = null;
let playStartTime = 0;
let roundHistory = [];
let lastTrackId = "";

let streak = Number(localStorage.getItem("melodix_streak") || 0);
let score = Number(localStorage.getItem("melodix_score") || 0);

const audio = document.getElementById("audio");
const playBtn = document.getElementById("play-btn");
const statusText = document.getElementById("status-text");
const hintsBar = document.getElementById("hints-bar");
const timelineAllowed = document.getElementById("timeline-allowed");
const timelineProgress = document.getElementById("timeline-progress");
const attemptLabel = document.getElementById("attempt-label");
const currentModeLabel = document.getElementById("current-mode-label");
const attemptsList = document.getElementById("attempts-list");
const guessInput = document.getElementById("guess-input");
const autocompleteEl = document.getElementById("autocomplete");
const submitBtn = document.getElementById("submit-btn");
const skipBtn = document.getElementById("skip-btn");
const searchArea = document.getElementById("search-area");
const langArea = document.getElementById("lang-area");
const langPrompt = document.getElementById("lang-prompt");
const langOptions = document.getElementById("lang-options");
const langSkipBtn = document.getElementById("lang-skip-btn");
const resultArea = document.getElementById("result-area");
const resultCover = document.getElementById("result-cover");
const resultBadge = document.getElementById("result-badge");
const resultTitle = document.getElementById("result-title");
const resultArtist = document.getElementById("result-artist");
const resultMeta = document.getElementById("result-meta");
const ytLink = document.getElementById("yt-link");
const spotifyLink = document.getElementById("spotify-link");
const shareBtn = document.getElementById("share-btn");
const nextBtn = document.getElementById("next-btn");
const streakEl = document.getElementById("streak");
const scoreEl = document.getElementById("score");

function t() {
  return I18N[uiLang] || I18N.uk;
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Щоденні треки без повторів: сталий порядок пісень, щодня беремо наступні, доки не зіграють усі.
// До цієї дати діє старий вибір, щоб не змінювати вже розпочаті ігри та архів
const NO_REPEAT_FROM = "2026-12-30";
const dayNumber = (date) => Math.floor(Date.parse(date) / 864e5);
function dailyOrder(list, salt) {
  const rows = new Map(list.map((x) => [`${x.artist}|${x.title}`.toLowerCase(), x]));
  return [...rows].map(([key, x]) => [hashString(`${key}|${salt}`), key, x])
    .sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map((x) => x[2]);
}

// Позначки 0.5…15 с однакової ширини, тому й шкала рахує кожен відрізок окремо
function timelinePercent(sec) {
  const n = ATTEMPT_DURATIONS.length;
  const i = ATTEMPT_DURATIONS.findIndex((d) => sec <= d);
  if (i < 0) return 100;
  const from = ATTEMPT_DURATIONS[i - 1] || 0;
  return ((i + (sec - from) / (ATTEMPT_DURATIONS[i] - from)) / n) * 100;
}

function getDailySaveKey() {
  return `melodix_daily_${getTodayKey()}_${currentMode}`;
}

function updateStatsUI() {
  streakEl.textContent = streak;
  scoreEl.textContent = score;
}

function applyUILanguage() {
  const dict = t();
  document.getElementById("type-daily").textContent = dict.daily;
  document.getElementById("type-endless").textContent = dict.endless;
  guessInput.placeholder = dict.placeholder;
  skipBtn.textContent = dict.skip;
  submitBtn.textContent = dict.submit;
  langPrompt.textContent = dict.langPrompt;
  langSkipBtn.textContent = dict.langSkip;
  shareBtn.textContent = dict.share;
  nextBtn.textContent = playType === "daily" ? (uiLang === "en" ? "Play Endless" : "Грати Endless") : dict.next;

  document.querySelectorAll(".ui-lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === uiLang);
  });
  document.querySelectorAll(".type-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.type === playType);
  });
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    const key = btn.dataset.mode;
    btn.textContent = dict.modes[key] || btn.textContent;
    btn.classList.toggle("active", key === currentMode);
  });
  currentModeLabel.textContent = dict.modes[currentMode] || currentMode;
  updateTimelineUI();
  renderHints();
}

async function initCatalog() {
  // решта скриптів доповнює каталог, тож чекаємо, доки вони виконаються
  if (document.readyState === "loading") await new Promise((done) => document.addEventListener("DOMContentLoaded", done, { once: true }));
  tracksCatalog = FALLBACK_TRACKS;
}

function getPoolByMode(mode) {
  if (mode === "world" || mode === "guess_lang") return tracksCatalog;
  const filtered = tracksCatalog.filter((tr) => (tr.categories || []).includes(mode));
  return filtered.length ? filtered : tracksCatalog;
}

function jsonp(url, callbackParam = "callback", timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const cbName = "melodix_cb_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const sep = url.includes("?") ? "&" : "?";

    const cleanup = () => {
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("JSONP timeout"));
    }, timeoutMs);

    window[cbName] = (data) => {
      cleanup();
      resolve(data);
    };

    script.src = `${url}${sep}${callbackParam}=${cbName}`;
    script.onerror = () => {
      cleanup();
      reject(new Error("JSONP error"));
    };
    document.body.appendChild(script);
  });
}

// з кількох результатів беремо оригінал того самого артиста, а не концертну версію, ремікс чи караоке
const OTHER_VERSION = /\b(live|remix|karaoke|instrumental|acoustic|cover|remake|tribute|sped up|slowed|demo|edit|mixed)\b/i;
function bestMatch(results, seed) {
  const clean = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  const list = (results || []).filter((x) => x.previewUrl), title = clean(seed.title);
  const same = (a, b) => a && b && (a.includes(b) || b.includes(a));
  // iTunes часто пише українських артистів латиницею: тоді довіряємо артисту з першого результату
  const wanted = clean(seed.artist);
  const artist = list.some((x) => same(clean(x.artistName), wanted)) ? wanted : clean(list[0]?.artistName);
  const points = (x) => {
    const a = clean(x.artistName), name = clean(x.trackName), base = clean((x.trackName || "").replace(/\s*[([].*$/, ""));
    return (same(a, artist) ? 4 : 0) + (name === title || base === title ? 3 : title && name.includes(title) ? 1 : 0) -
      (OTHER_VERSION.test(`${x.trackName} ${x.collectionName}`) && !OTHER_VERSION.test(seed.title) ? 2 : 0);
  };
  // за однакових балів лишається порядок iTunes
  return list.map((x) => [points(x), x]).sort((x, y) => y[0] - x[0])[0]?.[1];
}

// Та сама пісня не шукається двічі, а наступну можна підготувати наперед
const previews = new Map();
function resolvePreview(seed) {
  if (seed.previewUrl) return Promise.resolve(seed);
  const key = `${seed.artist}|${seed.title}`;
  if (!previews.has(key)) {
    const job = findPreview(seed);
    previews.set(key, job);
    // невдачі й посилання Deezer (вони застарівають) не запам'ятовуємо
    job.then((x) => { if (!/apple\.com/.test(x?.previewUrl || "")) previews.delete(key); }, () => previews.delete(key));
  }
  return previews.get(key).then((x) => x && { ...seed, title: x.title, artist: x.artist, previewUrl: x.previewUrl, cover: x.cover, year: x.year });
}

async function findPreview(seed) {
  const query = seed.query || `${seed.artist} ${seed.title}`;
  const encoded = encodeURIComponent(query);
  const url = `https://itunes.apple.com/search?term=${encoded}&entity=song&limit=25`;
  const found = (data) => {
    const item = bestMatch(data?.results, seed);
    return item && {
      ...seed,
      title: item.trackName || seed.title,
      artist: item.artistName || seed.artist,
      previewUrl: item.previewUrl,
      cover: (item.artworkUrl100 || "").replace("100x100", "400x400"),
      year: (item.releaseDate || "").slice(0, 4) || seed.year || "—"
    };
  };

  try {
    // якщо iTunes мовчить 5 секунд, пробуємо інший шлях
    const res = await fetch(url, { signal: AbortSignal.timeout?.(5000) });
    const track = res.ok && found(await res.json());
    if (track) return track;
  } catch (_) {}

  try {
    const track = found(await jsonp(url));
    if (track) return track;
  } catch (_) {}

  try {
    const dz = await jsonp(`https://api.deezer.com/search?q=${encoded}&limit=1`, "output=jsonp&callback");
    const tr = dz?.data?.[0];
    if (tr?.preview) {
      return {
        ...seed,
        title: tr.title || seed.title,
        artist: tr.artist?.name || seed.artist,
        previewUrl: tr.preview,
        cover: tr.album?.cover_xl || tr.album?.cover_big || "",
        year: seed.year || "—"
      };
    }
  } catch (_) {}

  return null;
}

function renderHints() {
  if (!currentTrack) {
    hintsBar.innerHTML = "";
    return;
  }
  const chips = [];
  if (attemptIndex >= 2 && currentTrack.year) chips.push(`${t().yearHint}: ${currentTrack.year}`);
  if (attemptIndex >= 4 && currentTrack.genre) chips.push(`${t().genreHint}: ${currentTrack.genre}`);
  hintsBar.innerHTML = chips.map((c) => `<span class="hint-chip">${c}</span>`).join("");
}

let roundToken = 0;
async function loadNewRound() {
  const token = ++roundToken;
  langOptions.innerHTML = "";
  stopAudio();
  currentTrack = null;
  audio.removeAttribute("src");
  paint();
  attemptIndex = 0;
  roundFinished = false;
  roundHistory = [];
  attemptsList.innerHTML = "";
  hintsBar.innerHTML = "";
  guessInput.value = "";
  submitBtn.disabled = true;
  autocompleteEl.classList.remove("show");
  resultArea.classList.add("hidden");

  if (playType === "daily") {
    const saved = localStorage.getItem(getDailySaveKey());
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        currentTrack = parsed.track;
        roundHistory = parsed.history || [];
        renderResult(parsed.won, true);
        return;
      } catch (_) {}
    }
  }

  if (currentMode === "guess_lang") {
    searchArea.classList.add("hidden");
    langArea.classList.remove("hidden");
  } else {
    searchArea.classList.remove("hidden");
    langArea.classList.add("hidden");
  }

  playBtn.disabled = true;
  statusText.textContent = t().loading;
  updateTimelineUI();

  const pool = getPoolByMode(currentMode);
  let chosen;
  if (playType === "daily") {
    const date = getTodayKey();
    if (date < NO_REPEAT_FROM) {
      const old = pool.filter((x) => !x.added);
      chosen = old[hashString(`${date}_${currentMode}`) % old.length];
    } else {
      const order = dailyOrder(pool, currentMode);
      chosen = order[dayNumber(date) % order.length];
    }
  } else {
    const candidates = pool.filter((tr) => tr.id !== lastTrackId);
    const list = candidates.length ? candidates : pool;
    chosen = list[Math.floor(Math.random() * list.length)];
  }
  lastTrackId = chosen.id;

  const resolved = await resolvePreview(chosen);
  if (token !== roundToken) return;
  if (!resolved) {
    statusText.textContent = "Preview unavailable. Click Next track.";
    resultArea.classList.remove("hidden");
    resultBadge.textContent = "Source error";
    resultBadge.className = "result-badge lose";
    resultTitle.textContent = chosen.title;
    resultArtist.textContent = chosen.artist;
    resultMeta.textContent = "";
    return;
  }

  currentTrack = resolved;
  audio.src = currentTrack.previewUrl;
  audio.load();
  paint();
  playBtn.disabled = false;
  statusText.textContent = `${t().pressPlay} ${ATTEMPT_DURATIONS[attemptIndex]} ${t().sec}`;

  if (currentMode === "guess_lang") {
    renderLanguageOptions();
  }
}

playBtn.addEventListener("click", () => {
  if (!currentTrack) return;
  if (isPlaying) {
    stopAudio();
    return;
  }

  const limitSec = ATTEMPT_DURATIONS[attemptIndex] || MAX_DURATION;
  audio.currentTime = 0;
  audio.play().then(() => {
    isPlaying = true;
    playBtn.textContent = "■";
    statusText.textContent = `${t().playing} (${limitSec} ${t().sec})...`;
    playStartTime = performance.now();

    const tick = () => {
      if (!isPlaying) return;
      const elapsed = (performance.now() - playStartTime) / 1000;
      timelineProgress.style.width = `${timelinePercent(elapsed)}%`;
      if (elapsed < limitSec) {
        progressRaf = requestAnimationFrame(tick);
      }
    };
    progressRaf = requestAnimationFrame(tick);

    playTimer = setTimeout(stopAudio, limitSec * 1000);
  }).catch(() => {
    statusText.textContent = "Click ▶ again to start audio";
  });
});

function stopAudio() {
  audio.pause();
  isPlaying = false;
  playBtn.textContent = "▶";
  clearTimeout(playTimer);
  cancelAnimationFrame(progressRaf);
  timelineProgress.style.width = "0%";
  if (currentTrack && !roundFinished) {
    const limitSec = ATTEMPT_DURATIONS[attemptIndex] || MAX_DURATION;
    statusText.textContent = `${t().pressPlay} ${limitSec} ${t().sec}`;
  }
}

function updateTimelineUI() {
  const limitSec = ATTEMPT_DURATIONS[attemptIndex] || MAX_DURATION;
  timelineAllowed.style.width = `${timelinePercent(limitSec)}%`;
  attemptLabel.textContent = `${t().attempt} ${Math.min(attemptIndex + 1, 6)} / 6`;
}

// Autocomplete без прапорців-спойлерів
guessInput.addEventListener("input", () => {
  const val = guessInput.value.trim().toLowerCase();
  submitBtn.disabled = val.length === 0;
  if (!val) {
    autocompleteEl.classList.remove("show");
    return;
  }

  const seen = new Set();
  const matches = [...tracksCatalog, ...getPoolByMode(currentMode)]
    .filter((tr) => {
      const key = `${tr.artist} ${tr.title}`.toLowerCase();
      return key.includes(val) && !seen.has(key) && seen.add(key);
    })
    .sort((a, b) => `${a.artist} ${a.title}`.localeCompare(`${b.artist} ${b.title}`))
    .slice(0, 6);

  if (!matches.length) {
    autocompleteEl.classList.remove("show");
    return;
  }

  autocompleteEl.innerHTML = matches
    .map((m) => { const s = esc(`${m.artist} — ${m.title}`); return `<div class="autocomplete-item" data-label="${s}">${s}</div>`; })
    .join("");
  autocompleteEl.classList.add("show");
});

autocompleteEl.addEventListener("click", (e) => {
  const item = e.target.closest(".autocomplete-item");
  if (!item) return;
  guessInput.value = item.dataset.label;
  autocompleteEl.classList.remove("show");
  submitBtn.disabled = false;
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".input-wrapper")) autocompleteEl.classList.remove("show");
});

submitBtn.addEventListener("click", () => {
  if (!currentTrack || roundFinished) return;
  const guess = guessInput.value.trim().toLowerCase();
  if (!guess) return;

  const title = (currentTrack.title || "").toLowerCase();
  const artist = (currentTrack.artist || "").toLowerCase();
  const full = `${artist} — ${title}`;

  const isCorrect =
    guess === full ||
    (title.length >= 3 && guess.includes(title)) ||
    guess === `${title} — ${artist}`;

  if (isCorrect) {
    roundHistory.push("win");
    finishRound(true);
  } else {
    roundHistory.push("wrong");
    addAttemptBadge(`❌ ${guessInput.value.trim()}`, "wrong");
    guessInput.value = "";
    submitBtn.disabled = true;
    nextAttemptOrLose();
  }
});

skipBtn.addEventListener("click", () => {
  if (!currentTrack || roundFinished) return;
  roundHistory.push("skip");
  addAttemptBadge(`⏭ ${t().skipped} (${ATTEMPT_DURATIONS[attemptIndex]}s)`, "skip");
  nextAttemptOrLose();
});

function renderLanguageOptions() {
  langOptions.innerHTML = "";
  if (!LANGUAGES_LIST.includes(currentTrack?.language)) return loadNewRound();
  LANGUAGES_LIST.forEach((lang) => {
    const btn = document.createElement("button");
    btn.className = "lang-btn";
    btn.textContent = uiLang === "en" ? ({ "Українська": "Ukrainian", "Корейська": "Korean", "Японська": "Japanese", "Іспанська": "Spanish" }[lang] || lang) : lang;
    btn.addEventListener("click", () => {
      if (!currentTrack || roundFinished) return;
      if (lang === currentTrack.language) {
        roundHistory.push("win");
        finishRound(true);
      } else {
        roundHistory.push("wrong");
        addAttemptBadge(`❌ ${t().wrong} ${lang}`, "wrong");
        btn.disabled = true;
        btn.style.opacity = "0.4";
        if ([...langOptions.children].every((b) => b.disabled)) finishRound(false);
        else nextAttemptOrLose();
      }
    });
    langOptions.appendChild(btn);
  });
}

langSkipBtn.addEventListener("click", () => {
  if (!currentTrack || roundFinished) return;
  roundHistory.push("skip");
  addAttemptBadge(`⏭ +${ATTEMPT_DURATIONS[attemptIndex]}s`, "skip");
  nextAttemptOrLose();
});

function addAttemptBadge(text, type) {
  const div = document.createElement("div");
  div.className = `attempt-item ${type}`;
  div.textContent = text;
  attemptsList.appendChild(div);
}

function nextAttemptOrLose() {
  stopAudio();
  attemptIndex++;
  if (attemptIndex >= ATTEMPT_DURATIONS.length) {
    finishRound(false);
    return;
  }
  renderHints();
  updateTimelineUI();
  statusText.textContent = `${t().pressPlay} ${ATTEMPT_DURATIONS[attemptIndex]} ${t().sec}`;
}

function finishRound(won) {
  if (roundFinished) return;
  roundFinished = true;
  stopAudio();

  if (won) {
    const points = (ATTEMPT_DURATIONS.length - attemptIndex) * 100;
    score += points;
    streak += 1;
  } else {
    streak = 0;
  }

  localStorage.setItem("melodix_streak", streak);
  localStorage.setItem("melodix_score", score);
  updateStatsUI();

  if (playType === "daily") {
    localStorage.setItem(getDailySaveKey(), JSON.stringify({ track: currentTrack, history: roundHistory, won }));
  }

  renderResult(won, false);
}

function renderResult(won, alreadyDone) {
  roundFinished = true;
  searchArea.classList.add("hidden");
  langArea.classList.add("hidden");
  resultArea.classList.remove("hidden");
  if (playType === "daily") nextBtn.textContent = uiLang === "en" ? "Play Endless" : "Грати Endless";
  else nextBtn.textContent = t().next;

  resultCover.src = currentTrack.cover || "";
  resultTitle.textContent = currentTrack.title;
  resultArtist.textContent = currentTrack.artist;
  resultMeta.textContent = `${currentTrack.flag || ""} ${currentTrack.language || ""} • ${currentTrack.year || "—"}`;

  if (alreadyDone) {
    resultBadge.textContent = t().dailyDone;
    resultBadge.className = won ? "result-badge win" : "result-badge lose";
    nextBtn.disabled = false;
  } else {
    nextBtn.disabled = false;
    if (won) {
      const points = (ATTEMPT_DURATIONS.length - attemptIndex) * 100;
      resultBadge.textContent = `${t().win} +${points}`;
      resultBadge.className = "result-badge win";
    } else {
      resultBadge.textContent = t().lose;
      resultBadge.className = "result-badge lose";
    }
  }

  const q = encodeURIComponent(`${currentTrack.artist} ${currentTrack.title}`);
  ytLink.href = `https://www.youtube.com/results?search_query=${q}`;
  spotifyLink.href = `https://open.spotify.com/search/${q}`;

  if (currentTrack.previewUrl) {
    audio.src = currentTrack.previewUrl;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
}

shareBtn.addEventListener("click", () => {
  const squares = roundHistory.map((h) => (h === "win" ? "🟩" : h === "wrong" ? "🟥" : "⬜")).join("");
  const text = `Melodix 🎵 ${currentModeLabel.textContent}\n${squares}\n${location.href.split("#")[0]}`;
  const done = () => {
    shareBtn.textContent = t().copied;
    setTimeout(() => (shareBtn.textContent = t().share), 1500);
  };
  // вбудовані браузери часто забороняють clipboard: тоді копіюємо через приховане поле
  const byField = () => {
    const field = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    if (ok) done();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, byField);
  else byField();
});

nextBtn.addEventListener("click", () => {
  if (playType === "daily") {
    playType = "endless";
    localStorage.setItem("melodix_play_type", playType);
    applyUILanguage();
  }
  loadNewRound();
});

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentMode = btn.dataset.mode;
    applyUILanguage();
    loadNewRound();
  });
});

document.querySelectorAll(".type-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playType = btn.dataset.type;
    localStorage.setItem("melodix_play_type", playType);
    applyUILanguage();
    loadNewRound();
  });
});

document.querySelectorAll(".ui-lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    uiLang = btn.dataset.lang;
    localStorage.setItem("melodix_ui_lang", uiLang);
    applyUILanguage();
  });
});

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Cover sharpens with every attempt; attempt steps light up
function paint() {
  const art = document.getElementById("art");
  art.style.backgroundImage = currentTrack?.cover ? `url("${currentTrack.cover}")` : "";
  art.style.filter = `blur(${roundFinished ? 0 : 22 - attemptIndex * 3}px)`;
  document.querySelectorAll(".timeline-marks span").forEach((s, i) => {
    s.className = i < attemptIndex ? "done" : i === attemptIndex ? "now" : "";
  });
}
const baseTimeline = updateTimelineUI;
updateTimelineUI = () => { baseTimeline(); paint(); };
audio.addEventListener("play", () => document.getElementById("vinyl").classList.add("spin"));
audio.addEventListener("pause", () => document.getElementById("vinyl").classList.remove("spin"));

// Statistics
function getStats() {
  try {
    const s = JSON.parse(localStorage.getItem("melodix_stats"));
    if (s) return s;
  } catch (_) {}
  return { played: 0, won: 0, best: 0, dist: [0, 0, 0, 0, 0, 0] };
}
const baseFinish = finishRound;
finishRound = (won) => {
  if (roundFinished) return;
  const attempt = attemptIndex;
  baseFinish(won);
  const s = getStats();
  s.played++;
  if (won) { s.won++; s.dist[attempt]++; }
  s.best = Math.max(s.best, streak);
  localStorage.setItem("melodix_stats", JSON.stringify(s));
  paint();
};
document.getElementById("stats-btn").addEventListener("click", () => {
  const s = getStats(), en = uiLang === "en", max = Math.max(1, ...s.dist);
  document.getElementById("st-title").textContent = en ? "Your stats" : "Твоя статистика";
  document.getElementById("st-sum").textContent = `${en ? "Played" : "Зіграно"}: ${s.played}, ${en ? "won" : "вгадано"}: ${s.played ? Math.round((s.won / s.played) * 100) : 0}%, ${en ? "best streak" : "найкраща серія"}: ${s.best}`;
  document.getElementById("st-dist").innerHTML = s.dist.map((n, i) => `<div class="row"><span>${ATTEMPT_DURATIONS[i]}s</span><i style="width:${(n / max) * 80}%"></i><b>${n}</b></div>`).join("");
  document.getElementById("stats-dlg").showModal();
});

// Keyboard: Space plays, arrows choose a suggestion, Enter answers
let picked = -1;
guessInput.addEventListener("input", () => (picked = -1));
guessInput.addEventListener("keydown", (e) => {
  const items = autocompleteEl.classList.contains("show") ? [...autocompleteEl.children] : [];
  if (items.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    e.preventDefault();
    picked = (picked + (e.key === "ArrowDown" ? 1 : items.length - 1) + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle("picked", i === picked));
  } else if (e.key === "Enter") {
    if (items[picked]) items[picked].click();
    else submitBtn.click();
    picked = -1;
  } else if (e.key === "Escape") autocompleteEl.classList.remove("show");
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !e.target.closest("input, button, a, dialog") && !playBtn.disabled) {
    e.preventDefault();
    playBtn.click();
  }
});

(async function start() {
  updateStatsUI();
  applyUILanguage();
  await initCatalog();
  await loadNewRound();
})();