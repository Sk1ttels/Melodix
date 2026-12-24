(() => {
  // thousands of tracks: loaded from iTunes little by little and remembered in this browser
  const ARTISTS = {
    global: "The Weeknd;Taylor Swift;Ed Sheeran;Drake;Billie Eilish;Dua Lipa;Ariana Grande;Bruno Mars;Coldplay;Imagine Dragons;Eminem;Rihanna;Beyonce;Lady Gaga;Justin Bieber;Post Malone;Harry Styles;Olivia Rodrigo;Sabrina Carpenter;Adele;Maroon 5;Katy Perry;Kendrick Lamar;Travis Scott;SZA;Doja Cat;Lana Del Rey;Queen;Michael Jackson;ABBA;The Beatles;Nirvana;Linkin Park;Arctic Monkeys;Metallica;AC/DC;Red Hot Chili Peppers;Green Day;The Killers;OneRepublic;Sia;Shawn Mendes;Selena Gomez;Miley Cyrus;Charlie Puth;David Guetta;Calvin Harris;Avicii;Alan Walker;Daft Punk;Twenty One Pilots;Hozier;Elton John;Madonna;Britney Spears;Black Eyed Peas;50 Cent;Gorillaz;Depeche Mode;Bon Jovi",
    ua: "Океан Ельзи;Бумбокс;Скрябін;Антитіла;The Hardkiss;KAZKA;Друга Ріка;MONATIK;Jerry Heil;alyona alyona;DOROFEEVA;Артем Пивоваров;Kalush;DZIDZIO;Wellboy;Christina Solovyova;ONUKA;DakhaBrakha;YAKTAK;Klavdia Petrivna;Тіна Кароль;Злата Огнєвіч;Без Обмежень;Воплі Відоплясова;KOLA;SKOFKA;Parfeniuk;Міша Крупін;Один в каное;Latexfauna",
    asia: "BTS;BLACKPINK;TWICE;Stray Kids;NewJeans;IVE;LE SSERAFIM;aespa;EXO;BIGBANG;SEVENTEEN;Red Velvet;YOASOBI;Kenshi Yonezu;Ado;LiSA;King Gnu;RADWIMPS;Official HIGE DANdism;Fujii Kaze",
    latin: "Bad Bunny;Shakira;J Balvin;Daddy Yankee;KAROL G;Maluma;Ozuna;Rauw Alejandro;Rosalia;Enrique Iglesias;Luis Fonsi;Ricky Martin;Becky G;Feid;Anitta",
  };
  const queue = Object.entries(ARTISTS).flatMap(([cat, names]) => names.split(";").map((name) => [cat, name]));
  // mix the genres so every mode grows from the first minute
  queue.sort(() => Math.random() - 0.5);
  const clean = (s) => s.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  const cache = store("big") || { done: [], rows: [] };
  const seen = new Set(FALLBACK_TRACKS.map((x) => clean(x.artist + x.title)));
  const add = ([id, artist, title, previewUrl, cover, year, genre, cat]) => {
    const key = clean(artist + title);
    if (seen.has(key)) return;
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

  window.listPool = (id) => {
    const keep = playType;
    playType = "endless";
    try { return getPoolByMode(id); } finally { playType = keep; }
  };

  async function next() {
    const item = queue.find(([, name]) => !cache.done.includes(name));
    if (!item) return;
    const [cat, name] = item;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=50`;
    const data = await fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => jsonp(url)).catch(() => null);
    if (!data) return setTimeout(next, 30000); // iTunes asks to slow down
    (data.results || [])
      .filter((x) => x.previewUrl && clean(x.artistName).includes(clean(name)) && !/karaoke|remix|live|instrumental|sped up|slowed/i.test(x.trackName))
      .forEach((x) => {
        const row = [x.trackId, x.artistName, x.trackName, x.previewUrl, (x.artworkUrl100 || "").replace("100x100", "400x400"), (x.releaseDate || "").slice(0, 4), x.primaryGenreName, cat];
        cache.rows.push(row);
        add(row);
      });
    cache.done.push(name);
    try { store("big", cache); } catch (_) {}
    setTimeout(next, 4000);
  }
  setTimeout(next, 3000);
})();
