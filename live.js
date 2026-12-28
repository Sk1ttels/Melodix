// Живі плейлисти: чарт iTunes, свіжі релізи з чартів і хіти TikTok. Чарти оновлюються самі.
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);

  // TikTok не віддає свій чарт стороннім сайтам, тому хіти беремо з плейлиста «TikTok Hits World»,
  // який ведуть редактори Deezer. Якщо він недоступний, грає цей запасний офіційний список «The Year on TikTok 2026»
  // (newsroom.tiktok.com, 4 грудня 2026). Нові пісні можна дописувати так само: "Виконавець - Назва".
  const TIKTOK = [
    "Ariana Grande - hate that i made you love me",
    "Dave & Tems - Raindance",
    "Katy Perry - The One That Got Away",
    "Shakira & Burna Boy - Dai Dai",
    "Bruno Mars - Risk It All",
    "Zara Larsson - Lush Life",
    "Mac Miller - Cinderella",
    "PinkPantheress - Stateside",
    "CORTIS - REDRED",
    "KATSEYE - PINKY UP",
    "Yung Miami - Spend Dat",
    "Wxoda - Vibin",
    "Olivia Rodrigo - the cure",
  ];
  // перші три країни дають «У чартах», усі разом дають «Новинки»
  const STORES = ["us", "gb", "ua", "de", "pl", "fr"];
  const INFO = {
    chart: { kind: "charts", uk: "📈 У чартах", en: "📈 Charts", duk: "Топ iTunes зараз", den: "iTunes top songs now" },
    new: { kind: "charts", uk: "🆕 Новинки", en: "🆕 New", duk: "Свіжі релізи з чартів", den: "Fresh releases from the charts" },
    tiktok: { kind: "tiktok", uk: "🎵 TikTok", en: "🎵 TikTok", duk: "Хіти TikTok зараз", den: "TikTok hits now" },
  };
  const TIKTOK_PLAYLIST = 4403076402;
  const day = (at = Date.now()) => new Date(at).toLocaleDateString("sv");
  const version = { charts: STORES.join(), tiktok: "dz" + TIKTOK_PLAYLIST };
  const pools = {}, loading = {};

  const clean = (s) => s.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  const junk = /karaoke|tribute|instrumental|sped up|slowed|ringtone|8d audio/i;
  const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
  const dedupe = (list) => {
    const seen = new Set();
    return list.filter((x) => {
      const key = clean(x.artist + x.title.replace(/[([].*$/, ""));
      return !seen.has(key) && seen.add(key);
    });
  };
  const track = (id, artist, title, previewUrl, cover, released, genre) =>
    ({ id, artist, title, previewUrl, cover, released, year: released.slice(0, 4) || "—", genre, categories: ["world"] });

  const fromFeed = (e) => {
    const audio = [e.link].flat().find((l) => l?.attributes?.type?.startsWith("audio"));
    return audio && track("top_" + e.id.attributes["im:id"], e["im:artist"].label, e["im:name"].label, audio.attributes.href,
      (e["im:image"]?.at(-1)?.label || "").replace(/\d+x\d+bb/, "400x400bb"), (e["im:releaseDate"]?.label || "").slice(0, 10), e.category?.attributes?.label);
  };

  const feed = async (path) => {
    const data = await get(`https://itunes.apple.com/${path}/json`);
    return [data?.feed?.entry || []].flat().map(fromFeed).filter((x) => x && !junk.test(`${x.title} ${x.artist}`));
  };
  // прев'ю Deezer швидко застарівають, тому пісню шукає resolvePreview, коли до неї дійде черга
  const deezer = async (id) => {
    const data = await jsonp(`https://api.deezer.com/playlist/${id}/tracks?limit=100`, "output=jsonp&callback").catch(() => null);
    return dedupe((data?.data || []).filter((x) => !junk.test(`${x.title} ${x.artist.name}`)).map((x) => {
      const title = (x.title_short || x.title).trim();
      return { ...track("dz_" + x.id, x.artist.name, title, "", x.album?.cover_big || "", "", ""), query: `${x.artist.name} ${title}` };
    }));
  };

  // найпопулярніші пісні одного артиста
  const artist = async (name) => {
    const data = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=40`);
    return dedupe((data?.results || []).filter((x) => x.previewUrl && window.sameArtist(x.artistName, name) && !junk.test(`${x.trackName} ${x.artistName} ${x.collectionName}`))
      .map((x) => track("ar_" + x.trackId, x.artistName, x.trackName, x.previewUrl, (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 10), x.primaryGenreName))).slice(0, 15);
  };

  async function charts() {
    const feeds = await Promise.all(STORES.map((cc) => feed(`${cc}/rss/topsongs/limit=100`)));
    // перші місця всіх країн ідуть першими
    const mixed = (list, depth) => dedupe(Array.from({ length: depth }, (_, i) => list.map((feed) => feed[i])).flat().filter(Boolean));
    const all = mixed(feeds, 100);
    if (all.length < 4) return null;
    const since = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
    let fresh = all.filter((x) => x.released >= since(150));
    if (fresh.length < 30) fresh = all.filter((x) => x.released >= since(365));
    const top = mixed(feeds.slice(0, 3), 40);
    return { chart: top.length >= 4 ? top : all.slice(0, 100), new: fresh.slice(0, 100) };
  }

  async function tiktok(progress) {
    const hits = await deezer(TIKTOK_PLAYLIST);
    if (hits.length >= 4) return { tiktok: hits };
    const found = [];
    for (const [i, line] of TIKTOK.entries()) {
      progress?.(i + 1, TIKTOK.length);
      const [artist, title] = line.split(" - ");
      const data = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(`${artist} ${title}`)}&entity=song&limit=10`);
      const x = (data?.results || []).find((r) => r.previewUrl && !junk.test(`${r.trackName} ${r.artistName} ${r.collectionName}`)
        && clean(r.trackName).includes(clean(title)) && clean(r.artistName).includes(clean(artist.split(" & ")[0])));
      if (x) found.push(track("tt_" + x.trackId, x.artistName, x.trackName, x.previewUrl,
        (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 10), x.primaryGenreName));
    }
    return found.length >= 4 ? { tiktok: found } : null;
  }

  function load(id, progress) {
    const { kind } = INFO[id];
    return (loading[kind] ||= (async () => {
      const key = "live_" + kind, saved = store(key), usable = saved?.v === version[kind];
      let data = usable && day(saved.at) === day() ? saved.data : null;
      if (!data) {
        data = await (kind === "charts" ? charts() : tiktok(progress));
        if (data) try { store(key, { at: Date.now(), v: version[kind], data }); } catch (_) {}
        else if (usable) data = saved.data; // учорашній чарт кращий, ніж нічого
      }
      if (data) Object.assign(pools, data);
      else loading[kind] = null; // наступного разу спробуємо ще
      refresh();
    })());
  }

  const ready = (id) => pools[id]?.length >= 4;
  const count = (id) => (ready(id) ? trackCount(pools[id].length) : L("оновлюється…", "updating…"));
  const text = (id) => `${L(INFO[id].duk, INFO[id].den)} · ${count(id)}`;
  // підписи на головній і на сторінці гри оновлюються, щойно пісні завантажились
  function refresh() {
    document.dispatchEvent(new Event("live"));
    document.querySelectorAll("[data-live]").forEach((el) => {
      const id = el.dataset.live;
      if (el.tagName === "SPAN") return (el.textContent = count(id));
      el.querySelector("small").textContent = text(id);
      const cover = pools[id]?.find((x) => x.cover)?.cover;
      if (cover) el.style.setProperty("--cover", `url("${cover}")`);
    });
  }

  const pool = getPoolByMode;
  // щоденний трек лишається з вбудованого списку, щоб у всіх він був однаковий
  getPoolByMode = (mode) => (playType !== "daily" && ready(mode) ? pools[mode] : pool(mode));

  window.live = {
    ids: Object.keys(INFO),
    icon: (id) => INFO[id].uk.split(" ")[0],
    pending: (id) => id in INFO && !ready(id),
    text,
    count,
    refresh,
    day,
    feed,
    deezer,
    artist,
    dedupe,
    // настав новий день: завантажуємо чарти ще раз
    renew() { loading.charts = loading.tiktok = null; load("chart"); load("tiktok"); },
    async wait(id, then) {
      openGame(t().modes[id]);
      const status = mk("p", L("Завантажую свіжі пісні...", "Loading fresh songs..."));
      box.append(status);
      const me = game;
      await load(id, (a, b) => { if (me === game) status.textContent = L("Завантажую свіжі пісні... ", "Loading fresh songs... ") + `${a}/${b}`; });
      if (me !== game) return;
      if (!ready(id)) return (status.textContent = L("Не вдалося завантажити. Спробуй за хвилину.", "Could not load. Try again in a minute."));
      then();
    },
  };

  // чарти вантажаться одразу, TikTok трохи пізніше, щоб iTunes не отримував усе разом
  setTimeout(() => load("chart"), 300);
  setTimeout(() => load("tiktok"), 8000);
})();
