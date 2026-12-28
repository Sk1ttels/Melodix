(() => {
  // thousands of tracks: loaded from iTunes little by little and remembered in this browser
  const ARTISTS = {
    global: "The Weeknd;Taylor Swift;Ed Sheeran;Drake;Billie Eilish;Dua Lipa;Ariana Grande;Bruno Mars;Coldplay;Imagine Dragons;Eminem;Rihanna;Beyonce;Lady Gaga;Justin Bieber;Post Malone;Harry Styles;Olivia Rodrigo;Sabrina Carpenter;Adele;Maroon 5;Katy Perry;Kendrick Lamar;Travis Scott;SZA;Doja Cat;Lana Del Rey;Queen;Michael Jackson;ABBA;The Beatles;Nirvana;Linkin Park;Arctic Monkeys;Metallica;AC/DC;Red Hot Chili Peppers;Green Day;The Killers;OneRepublic;Sia;Shawn Mendes;Selena Gomez;Miley Cyrus;Charlie Puth;David Guetta;Calvin Harris;Avicii;Alan Walker;Daft Punk;Twenty One Pilots;Hozier;Elton John;Madonna;Britney Spears;Black Eyed Peas;50 Cent;Gorillaz;Depeche Mode;Bon Jovi;Shakira;Pink;Kelly Clarkson;Christina Aguilera;Nelly Furtado;Avril Lavigne;Evanescence;Muse;Radiohead;Oasis;Blur;U2;The Rolling Stones;Pink Floyd;Led Zeppelin;Guns N' Roses;Aerosmith;Scorpions;Deep Purple;The Police;Sting;Phil Collins;George Michael;Wham!;Whitney Houston;Mariah Carey;Celine Dion;Tina Turner;Cher;Prince;Stevie Wonder;David Bowie;Fleetwood Mac;Eagles;Bee Gees;Boney M.;Modern Talking;a-ha;Duran Duran;Roxette;Europe;Survivor;Toto;Journey;Foreigner;The Cure;The Smiths;Pet Shop Boys;Eurythmics;Cyndi Lauper;Backstreet Boys;NSYNC;Spice Girls;Destiny's Child;TLC;Usher;Nelly;Akon;Ne-Yo;Chris Brown;Pitbull;Flo Rida;Jason Derulo;Kesha;Jessie J;Ellie Goulding;Lorde;Halsey;Camila Cabello;Demi Lovato;One Direction;Niall Horan;Zayn;Louis Tomlinson;Lewis Capaldi;Sam Smith;James Arthur;Passenger;Hurts;Bastille;Foster the People;MGMT;The Neighbourhood;Cigarettes After Sex;Tame Impala;Glass Animals;Florence + The Machine;Paramore;Fall Out Boy;My Chemical Romance;Panic! At The Disco;Blink-182;Sum 41;The Offspring;System Of A Down;Korn;Limp Bizkit;Slipknot;Disturbed;Three Days Grace;Breaking Benjamin;Skillet;Nickelback;Foo Fighters;Pearl Jam;Snoop Dogg;Dr. Dre;2Pac;The Notorious B.I.G.;Jay-Z;Kanye West;Nicki Minaj;Cardi B;Lil Wayne;J. Cole;Future;21 Savage;Metro Boomin;XXXTENTACION;Juice WRLD;Lil Nas X;Megan Thee Stallion;Tyler, The Creator;Tiesto;Martin Garrix;Kygo;Marshmello;The Chainsmokers;Zedd;Skrillex;Swedish House Mafia;Robin Schulz;Clean Bandit;Major Lazer;DJ Snake;Meduza;Tate McRae;Chappell Roan;Benson Boone;Teddy Swims;Gracie Abrams;Noah Kahan;Conan Gray;Melanie Martinez",
    ua: "Kalush Orchestra;Христина Соловій;Океан Ельзи;Бумбокс;Скрябін;Антитіла;The Hardkiss;KAZKA;Друга Ріка;MONATIK;Jerry Heil;alyona alyona;DOROFEEVA;Артем Пивоваров;Kalush;DZIDZIO;Wellboy;Christina Solovyova;ONUKA;DakhaBrakha;YAKTAK;Klavdia Petrivna;Тіна Кароль;Злата Огнєвіч;Без Обмежень;Воплі Відоплясова;KOLA;SKOFKA;Parfeniuk;Міша Крупін;Один в каное;Latexfauna;Ірина Білик;Святослав Вакарчук;Руслана;Ані Лорак;Монатік;Макс Барських;Время и Стекло;NK;MamaRika;Alina Pash;Go_A;TVORCHI;Ziferblat;Krut;Паліндром;Жадан і Собаки;Schmalgauzen;Crazy;O.Torvald;Kozak System;Тартак;Плач Єремії;Мотор'ролла;Шугар;Тік;MELOVIN;Drevo;SadSvit;Курган і Агрегат;Grebz;OTOY;Tember Blanche;Ницо Потворно;Vivienne Mort;Epolets;ADAM;Chico & Qatoshi;Степан Гіга;Назарій Яремчук",
    asia: "TOMORROW X TOGETHER;i-dle;BTS;BLACKPINK;TWICE;Stray Kids;NewJeans;IVE;LE SSERAFIM;aespa;EXO;BIGBANG;SEVENTEEN;Red Velvet;YOASOBI;Kenshi Yonezu;Ado;LiSA;King Gnu;RADWIMPS;Official HIGE DANdism;Fujii Kaze;ENHYPEN;TXT;ITZY;NMIXX;ILLIT;BABYMONSTER;GOT7;MONSTA X;NCT 127;NCT DREAM;ATEEZ;SHINee;Super Junior;Girls' Generation;2NE1;MAMAMOO;(G)I-DLE;Jung Kook;Jimin;LISA;JENNIE;ROSE;IU;TAEYEON;Aimer;Vaundy;Mrs. GREEN APPLE;back number;Yorushika;ZUTOMAYO",
    latin: "Bad Bunny;Shakira;J Balvin;Daddy Yankee;KAROL G;Maluma;Ozuna;Rauw Alejandro;Rosalia;Enrique Iglesias;Luis Fonsi;Ricky Martin;Becky G;Feid;Anitta;Peso Pluma;Myke Towers;Anuel AA;Sech;Nicky Jam;Don Omar;Wisin & Yandel;Camilo;Sebastian Yatra;Manuel Turizo;Romeo Santos;Prince Royce;Aventura;Juanes;Marc Anthony;Carlos Vives;Luis Miguel;Mana;TINI;Maria Becerra;Quevedo;Bizarrap;Young Miko;Jhayco;Farruko",
  };
  const queue = Object.entries(ARTISTS).flatMap(([cat, names]) => names.split(";").map((name) => [cat, name]));
  // mix the genres so every mode grows from the first minute
  queue.sort(() => Math.random() - 0.5);
  const clean = (s) => s.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  // саме той артист, а не чужий із тими ж літерами в назві («NK» не є «Linkin Park», «ADAM» не «Adam Lambert»)
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\p{M}'’`.!_*$-]/gu, "").replace(/\s+/g, " ").trim();
  window.sameArtist = (found, wanted) => {
    const f = plain(found), w = plain(wanted);
    return f === w || (f.startsWith(w) && /^(\s*[,&+\/([]|\s+(x|feat|ft|and|with|и|і)\s)/.test(f.slice(w.length)));
  };
  const NAMES = Object.fromEntries(Object.entries(ARTISTS).map(([cat, names]) => [cat, names.split(";")]));
  const cache = store("big") || { done: [], rows: [] };
  const db = new Promise((resolve) => {
    const req = indexedDB.open("melodix", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  async function save() {
    const d = await db;
    if (!d) return;
    const tx = d.transaction("kv", "readwrite");
    tx.objectStore("kv").put(cache, "big");
    tx.oncomplete = () => localStorage.removeItem("mx_big");
  }
  async function restore() {
    const d = await db;
    const saved = d && (await new Promise((resolve) => {
      const req = d.transaction("kv").objectStore("kv").get("big");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    }));
    if (saved) {
      const have = new Set(cache.rows.map((r) => r[0]));
      saved.rows.filter((r) => !have.has(r[0])).forEach((r) => { cache.rows.push(r); add(r); });
      cache.at = { ...saved.at, ...cache.at };
      saved.done.forEach((n) => { if (!cache.done.includes(n)) cache.done.push(n); });
    }
    setTimeout(next, 3000);
  }
  const seen = new Set(FALLBACK_TRACKS.map((x) => clean(x.artist + x.title)));
  const add = ([id, artist, title, previewUrl, cover, year, genre, cat]) => {
    const key = clean(artist + title);
    // перевіряємо й те, що вже збережено в браузері
    if (seen.has(key) || !NAMES[cat]?.some((name) => window.sameArtist(artist, name))) return;
    seen.add(key);
    FALLBACK_TRACKS.push({ id: "bg_" + id, artist, title, previewUrl, cover, year, genre, categories: [cat, "world"] });
  };
  cache.rows.forEach(add);

  // the daily track must be the same for everyone, so it comes from the built-in list only
  const pool = getPoolByMode;
  getPoolByMode = (mode) => {
    const all = pool(mode);
    return playType === "daily" ? all.filter((x) => !String(x.id).startsWith("bg_")) : all;
  };

  window.artistNames = NAMES;
  window.listPool = (id) => {
    const keep = playType;
    playType = "endless";
    try { return getPoolByMode(id); } finally { playType = keep; }
  };

  // коли всі артисти завантажені, щодня перевіряємо 60 найдавніших на нові релізи
  const PER_DAY = 60;
  function stale() {
    const today = window.live.day(), at = (cache.at ||= {});
    if (queue.filter(([, name]) => at[name] && window.live.day(at[name]) === today).length >= PER_DAY) return;
    return queue.filter(([, name]) => !at[name] || window.live.day(at[name]) !== today).sort((a, b) => (at[a[1]] || 0) - (at[b[1]] || 0))[0];
  }
  async function next() {
    const item = queue.find(([, name]) => !cache.done.includes(name)) || stale();
    if (!item) return setTimeout(next, 36e5); // вкладка може бути відкрита й завтра
    const [cat, name] = item;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=100`;
    const data = await fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
    if (!data) return setTimeout(next, 30000); // iTunes asks to slow down
    const have = new Set(cache.rows.map((r) => r[0]));
    (data.results || [])
      .filter((x) => x.previewUrl && !have.has(x.trackId) && window.sameArtist(x.artistName, name) && !/karaoke|remix|live|instrumental|sped up|slowed/i.test(x.trackName))
      .forEach((x) => {
        const row = [x.trackId, x.artistName, x.trackName, x.previewUrl, (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 4), x.primaryGenreName, cat];
        cache.rows.push(row);
        add(row);
      });
    if (!cache.done.includes(name)) cache.done.push(name);
    (cache.at ||= {})[name] = Date.now();
    save();
    setTimeout(next, 4000);
  }
  restore();
})();
