// Країни: пісні місцевих артистів або поточний чарт iTunes будь-якої країни
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const ARTISTS = {
    ua: "Океан Ельзи,KALUSH,The Hardkiss,Kazka,Бумбокс,DOROFEEVA,MONATIK,Антитіла,Jerry Heil,alyona alyona,Христина Соловій,Скрябін,YAKTAK,Артем Пивоваров,Klavdia Petrivna",
    ru: "Кино,Zemfira,Баста,MiyaGi,Би-2,Король и Шут,Ленинград,Макс Корж,Мумий Тролль,Little Big,Monetochka,Скриптонит,Сплин",
    us: "Taylor Swift,Eminem,Billie Eilish,Bruno Mars,Beyoncé,The Weeknd,Michael Jackson,Kendrick Lamar,Ariana Grande,Linkin Park,Lana Del Rey,Post Malone",
    gb: "The Beatles,Queen,Adele,Ed Sheeran,Coldplay,Dua Lipa,Arctic Monkeys,Harry Styles,Oasis,David Bowie,Elton John,Muse",
    pl: "Dawid Podsiadło,sanah,Taco Hemingway,Kult,Lady Pank,Mata,Brodka,Myslovitz,Perfect,Daria Zawiałow",
    de: "Rammstein,Nena,Scorpions,AnnenMayKantereit,Apache 207,Tokio Hotel,CRO,Peter Fox,Die Toten Hosen,Nina Chuba",
    fr: "Stromae,Indila,Edith Piaf,Daft Punk,Aya Nakamura,Zaz,Angèle,David Guetta,Charles Aznavour,GIMS",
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
  getPoolByMode = (mode) => pools[mode] || pool(mode);

  const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
  const song = (id, artist, title, previewUrl, cover, year) => ({ id, artist, title, previewUrl, cover, year: year || "—", categories: ["world"] });

  async function fromArtists(cc, progress) {
    const names = ARTISTS[cc].split(","), found = new Map();
    let done = 0;
    const one = async (artist) => {
      const data = await get(`https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&attribute=artistTerm&limit=20`);
      let list = (data?.results || []).filter((x) => x.previewUrl);
      const exact = list.filter((x) => x.artistName.toLowerCase().includes(artist.toLowerCase()));
      if (exact.length) list = exact;
      list.forEach((x) => found.set(x.trackName.toLowerCase() + x.artistName, song("cc_" + x.trackId, x.artistName, x.trackName, x.previewUrl, (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 4))));
      progress(++done, names.length);
    };
    const queue = [...names];
    await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
    return [...found.values()];
  }

  async function fromChart(cc) {
    const data = await get(`https://itunes.apple.com/${cc}/rss/topsongs/limit=100/json`);
    return [data?.feed?.entry || []].flat().map((e) => {
      const audio = [e.link].flat().find((l) => l?.attributes?.type?.startsWith("audio"));
      return audio && song("top_" + e.id.attributes["im:id"], e["im:artist"].label, e["im:name"].label, audio.attributes.href, (e["im:image"]?.at(-1)?.label || "").replace(/\d+x\d+bb/, "400x400bb"), (e["im:releaseDate"]?.label || "").slice(0, 4));
    }).filter(Boolean);
  }

  function country(cc) {
    open(`${flag(cc)} ${name(cc)}`);
    const status = mk("p");
    const load = async (kind) => {
      const id = `${kind}_${cc}`, me = game;
      t().modes[id] = `${flag(cc)} ${name(cc)}`;
      if (!pools[id]) {
        status.textContent = L("Завантажую пісні...", "Loading songs...");
        // cached for a day so the chart stays fresh and iTunes is not asked again
        const key = "c_" + id, saved = store(key);
        let tracks = saved && Date.now() - saved.at < 864e5 ? saved.tracks : null;
        if (!tracks) {
          tracks = kind === "cc" ? await fromArtists(cc, (a, b) => { if (me === game) status.textContent = L("Завантажую пісні... ", "Loading songs... ") + `${a}/${b}`; }) : await fromChart(cc);
          if (tracks.length >= 4) try { store(key, { at: Date.now(), tracks }); } catch (_) {}
        }
        if (tracks.length >= 4) pools[id] = tracks;
      }
      if (me !== game) return;
      if (!pools[id]) return (status.textContent = L("Не вдалося завантажити пісні цієї країни. Спробуй за хвилину або обери інший варіант.", "Could not load songs for this country. Try again in a minute or pick the other option."));
      window.playlistDetails(id);
    };
    const option = (title, text, kind) => {
      const row = mk("button", "", "lang-btn full-width format", () => load(kind));
      row.append(mk("b", title), mk("small", text));
      return row;
    };
    box.append(...[ARTISTS[cc] && option(L("🎤 Артисти країни", "🎤 Local artists"), L("Пісні місцевих виконавців", "Songs by performers from this country"), "cc"),
      option(L("📈 Зараз у чартах", "📈 Charts now"), L("Що слухають у цій країні, разом зі світовими хітами", "What people play there, world hits included"), "top"), status].filter(Boolean));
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
