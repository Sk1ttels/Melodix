// Країни: тільки виконавці з обраної країни (перевірені списки та база Wikidata), чарт iTunes теж відфільтрований
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const ARTISTS = {
    ua: "Океан Ельзи,KALUSH,The Hardkiss,Kazka,Бумбокс,DOROFEEVA,MONATIK,Антитіла,Jerry Heil,alyona alyona,Христина Соловій,Скрябін,YAKTAK,Артем Пивоваров,Klavdia Petrivna",
    ru: "Кино,Zemfira,Баста,MiyaGi,Король и Шут,Ленинград,Мумий Тролль,Little Big,Monetochka,Сплин,ДДТ,Руки Вверх!,Zivert,Noize MC,Дора",
    us: "Taylor Swift,Eminem,Billie Eilish,Bruno Mars,Beyoncé,Michael Jackson,Kendrick Lamar,Ariana Grande,Linkin Park,Lana Del Rey,Post Malone,Olivia Rodrigo,Sabrina Carpenter",
    gb: "The Beatles,Queen,Adele,Ed Sheeran,Coldplay,Dua Lipa,Arctic Monkeys,Harry Styles,Oasis,David Bowie,Elton John,Muse",
    pl: "Dawid Podsiadło,sanah,Taco Hemingway,Kult,Lady Pank,Mata,Brodka,Myslovitz,Perfect,Daria Zawiałow",
    de: "Rammstein,Nena,Scorpions,AnnenMayKantereit,Apache 207,Tokio Hotel,CRO,Peter Fox,Die Toten Hosen,Nina Chuba",
    fr: "Indila,Edith Piaf,Daft Punk,Aya Nakamura,Zaz,David Guetta,Charles Aznavour,GIMS,Louane,Jul,Slimane",
    it: "Måneskin,Eros Ramazzotti,Laura Pausini,Mahmood,Toto Cutugno,Adriano Celentano,Ricchi e Poveri,Blanco,Elodie,Andrea Bocelli",
    es: "Rosalía,Enrique Iglesias,Alejandro Sanz,Aitana,Quevedo,La Oreja de Van Gogh,C. Tangana,Mecano",
    mx: "Peso Pluma,Luis Miguel,Maná,Thalía,Natanael Cano,Juan Gabriel,Zoé,Christian Nodal",
    br: "Anitta,Michel Teló,Marília Mendonça,Alok,Caetano Veloso,Jorge & Mateus,Ludmilla,Gusttavo Lima",
    ar: "Duki,Tini,Soda Stereo,Bizarrap,Maria Becerra,Charly García,Nicki Nicole,Los Fabulosos Cadillacs",
    co: "Shakira,Karol G,J Balvin,Maluma,Juanes,Carlos Vives,Feid,Sebastián Yatra",
    tr: "Tarkan,Sezen Aksu,maNga,Sertab Erener,Mabel Matiz,Edis,Duman,Hadise",
    se: "ABBA,Avicii,Roxette,Zara Larsson,Swedish House Mafia,Europe,Tove Lo,The Cardigans",
    ca: "Drake,Justin Bieber,Shawn Mendes,Céline Dion,Avril Lavigne,Nickelback,Tate McRae,The Weeknd",
    au: "AC/DC,Sia,Tame Impala,Kylie Minogue,The Kid LAROI,Vance Joy,INXS,Troye Sivan",
    kr: "BTS,BLACKPINK,IU,TWICE,Stray Kids,NewJeans,BIGBANG,EXO,PSY",
    jp: "YOASOBI,Kenshi Yonezu,Official HIGE DANdism,Ado,King Gnu,LiSA,ONE OK ROCK,Fujii Kaze",
    in: "Arijit Singh,A.R. Rahman,Shreya Ghoshal,Badshah,Neha Kakkar,Diljit Dosanjh,Sidhu Moose Wala",
    kz: "Dimash Qudaibergen,Ninety One,Jah Khalib,Скриптонит,RaiM,Kairat Nurtas,Say Mo",
  };
  const MAIN = Object.keys(ARTISTS);
  const OTHER = "am,at,az,be,bg,bo,bw,by,ch,cl,cn,cr,cv,cy,cz,dk,do,dz,ec,ee,eg,fi,fj,ge,gh,gr,gt,hk,hn,hr,hu,id,ie,il,iq,is,jm,jo,ke,kg,kh,kw,lb,lk,lt,lu,lv,ma,md,me,mk,mn,mt,my,na,ng,ni,nl,no,np,nz,om,pa,pe,ph,pk,pt,py,qa,ro,rs,sa,sg,si,sk,sv,th,tj,tm,tn,tw,tz,ug,uy,uz,ve,vn,za,zw".split(",");
  const flag = (cc) => String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt()));
  const name = (cc) => new Intl.DisplayNames([uiLang === "en" ? "en" : "uk"], { type: "region" }).of(cc.toUpperCase());

  const pools = {};
  const pool = getPoolByMode;
  getPoolByMode = (mode) => pools[mode]?.tracks || pool(mode);

  const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
  const song = (id, artist, title, previewUrl, cover, year) => ({ id, artist, title, previewUrl, cover, year: year || "—", categories: ["world"] });
  const fromItunes = (x) => song("cc_" + x.trackId, x.artistName, x.trackName, x.previewUrl, (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 4));
  const unique = (list) => [...new Map(list.map((s) => [(s.artist + "|" + s.title).toLowerCase(), s])).values()];
  // старі кеші могли містити чужих виконавців
  Object.keys(localStorage).filter((k) => k.startsWith("mx_c_")).forEach((k) => localStorage.removeItem(k));

  // хто звідки: Wikidata знає артистів за їхнім Apple ID
  const PLACES = { gb: "wd:Q145 wd:Q21 wd:Q22 wd:Q25 wd:Q26", nl: "wd:Q55 wd:Q29999", dk: "wd:Q35 wd:Q756617" };
  const from = (cc) => (PLACES[cc] ? `VALUES ?c { ${PLACES[cc]} }` : `?c wdt:P297 "${cc.toUpperCase()}" .`) +
    " ?a wdt:P27|wdt:P495 ?c ." + (cc === "ua" ? " FILTER NOT EXISTS { ?a wdt:P27 wd:Q159 }" : "");
  async function wikidata(query) {
    const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query));
    if (!r.ok) throw new Error("wikidata " + r.status);
    return (await r.json()).results.bindings.map((b) => b.id.value);
  }
  // хто з цих артистів справді з країни
  const confirmed = (cc, ids) => wikidata(`SELECT DISTINCT ?id WHERE { VALUES ?id { ${ids.map((i) => `"${i}"`).join(" ")} } ?a wdt:P2850 ?id . ${from(cc)} }`);
  // найвідоміші співаки й гурти країни
  const popular = (cc) => wikidata(`SELECT ?id (MAX(?n) AS ?pop) WHERE { ${from(cc)} ?a wdt:P2850 ?id ; wikibase:sitelinks ?n .
    { ?a wdt:P106 ?job . VALUES ?job { wd:Q177220 wd:Q488205 wd:Q2252262 wd:Q130857 } } UNION { ?a wdt:P31 ?kind . VALUES ?kind { wd:Q215380 wd:Q5741069 wd:Q9212979 wd:Q641066 wd:Q216337 } }
    FILTER NOT EXISTS { ?a wdt:P569 ?birth . FILTER(YEAR(?birth) < 1940) } } GROUP BY ?id ORDER BY DESC(?pop) LIMIT 40`);

  async function fromList(cc, progress) {
    const names = ARTISTS[cc].split(","), found = [];
    let done = 0;
    const one = async (artist) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&attribute=artistTerm&limit=20`;
      let list = ((await get(`${url}&country=${cc}`))?.results || []).filter((x) => x.previewUrl);
      if (!list.length) list = ((await get(url))?.results || []).filter((x) => x.previewUrl);
      // лише один артист: точний збіг імені, а якщо iTunes пише його іншою абеткою, то перший у видачі
      const who = (list.find((x) => window.sameArtist(x.artistName, artist)) || list[0])?.artistId;
      found.push(...list.filter((x) => x.artistId === who).map(fromItunes));
      progress(++done, names.length);
    };
    const queue = [...names];
    await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
    return found;
  }

  // країни без готового списку: артистів дає Wikidata, пісні — iTunes
  async function fromWikidata(cc) {
    const ids = await popular(cc), mine = new Set(ids), found = [];
    for (let i = 0; i < ids.length; i += 20) {
      const url = `https://itunes.apple.com/lookup?id=${ids.slice(i, i + 20).join(",")}&entity=song&limit=8`;
      let data = await get(`${url}&country=${cc}`);
      if (!data?.results?.some((x) => x.kind === "song")) data = await get(url);
      found.push(...(data?.results || []).filter((x) => x.kind === "song" && x.previewUrl && mine.has(String(x.artistId))).map(fromItunes));
    }
    return found;
  }

  const fromArtists = async (cc, progress) => unique(await (ARTISTS[cc] ? fromList(cc, progress) : fromWikidata(cc)));

  // чарт країни без закордонних виконавців
  async function fromChart(cc) {
    const data = await get(`https://itunes.apple.com/${cc}/rss/topsongs/limit=200/json`);
    const rows = [data?.feed?.entry || []].flat().map((e) => {
      const audio = [e.link].flat().find((l) => l?.attributes?.type?.startsWith("audio"));
      return audio && {
        artist: e["im:artist"].attributes?.href?.match(/(\d+)(?:\?|$)/)?.[1],
        track: song("top_" + e.id.attributes["im:id"], e["im:artist"].label, e["im:name"].label, audio.attributes.href, (e["im:image"]?.at(-1)?.label || "").replace(/\d+x\d+bb/, "400x400bb"), (e["im:releaseDate"]?.label || "").slice(0, 4)),
      };
    }).filter(Boolean);
    const listed = ARTISTS[cc]?.split(",") || [];
    const known = (r) => listed.some((n) => window.sameArtist(r.track.artist, n));
    const ask = [...new Set(rows.filter((r) => r.artist && !known(r)).map((r) => r.artist))];
    let local = new Set();
    // без відповіді Wikidata лишаємо тільки тих, кого знаємо самі
    try { if (ask.length) local = new Set(await confirmed(cc, ask)); } catch (e) { if (!listed.length) throw e; }
    return unique(rows.filter((r) => known(r) || local.has(r.artist)).map((r) => r.track));
  }

  function country(cc) {
    open(`${flag(cc)} ${name(cc)}`);
    const status = mk("p");
    const load = async (kind) => {
      const id = `${kind}_${cc}`, me = game;
      const loading = L("Завантажую пісні...", "Loading songs...");
      const progress = (a, b) => { if (me === game) status.textContent = `${loading} ${a}/${b}`; };
      if (!pools[id]) {
        status.textContent = loading;
        // cached for a day so the chart stays fresh and iTunes is not asked again
        const key = "c2_" + id, saved = store(key);
        let found = saved && Date.now() - saved.at < 864e5 ? saved : null;
        if (!found) {
          try {
            let tracks = kind === "cc" ? await fromArtists(cc, progress) : await fromChart(cc), mixed = false;
            // місцевих у чарті мало: доповнюємо піснями артистів цієї ж країни
            if (kind === "top" && tracks.length < 12) { tracks = unique([...tracks, ...(await fromArtists(cc, progress))]); mixed = true; }
            found = { at: Date.now(), tracks, mixed };
            if (tracks.length >= 4) try { store(key, found); } catch (_) {}
          } catch (_) {
            if (me === game) status.textContent = L("Не вдалося перевірити артистів цієї країни. Спробуй за хвилину.", "Could not check the performers of this country. Try again in a minute.");
            return;
          }
        }
        if (found.tracks.length >= 4) pools[id] = found;
      }
      if (me !== game) return;
      if (!pools[id]) return (status.textContent = L("Замало пісень виконавців із цієї країни. Спробуй за хвилину або обери іншу.", "Too few songs by performers from this country. Try again in a minute or pick another one."));
      // назва режиму обома мовами, щоб не зникала після перемикання
      const lang = uiLang;
      ["uk", "en"].forEach((l) => {
        uiLang = l;
        const what = kind === "cc" ? "" : pools[id].mixed ? L(" · чарт і хіти", " · chart and hits") : L(" · чарт", " · chart");
        t().modes[id] = `${flag(cc)} ${name(cc)}${what}`;
      });
      uiLang = lang;
      window.playlistDetails(id);
    };
    const option = (title, text, kind) => {
      const row = mk("button", "", "lang-btn full-width format", () => load(kind));
      row.append(mk("b", title), mk("small", text));
      return row;
    };
    box.append(option(L("🎤 Артисти країни", "🎤 Local artists"), L("Тільки виконавці з цієї країни", "Only performers from this country"), "cc"),
      option(L("📈 Зараз у чартах", "📈 Charts now"), L("Чарт країни, лише місцеві виконавці", "The country’s chart, local performers only"), "top"), status);
  }

  window.renderCountries = (body, leave) => {
    const search = Object.assign(mk("input", "", "field"), { placeholder: L("Пошук країни", "Find a country") });
    const grid = mk("div", "", "countries");
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      grid.replaceChildren(...[...MAIN, ...OTHER.map((cc) => cc).sort((a, b) => name(a).localeCompare(name(b)))]
        .filter((cc) => name(cc).toLowerCase().includes(q))
        .map((cc) => {
          const b = mk("button", "", "country" + (ARTISTS[cc] ? " main" : ""), leave(() => country(cc)));
          b.append(mk("i", flag(cc)), mk("b", name(cc)));
          return b;
        }));
    };
    search.oninput = draw;
    draw();
    body.append(mk("h2", L("Обери країну", "Pick a country")), search, grid);
  };
})();
