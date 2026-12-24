(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const saved = () => store("playlist") || [];
  // the own playlist is a separate list now, it no longer replaces the whole catalog
  window.applyPlaylist = () => {};
  const pool = getPoolByMode;
  getPoolByMode = (mode) => (mode === "mine" ? saved() : pool(mode));

  const track = (artist, title, i) => ({ id: `my_${i}_${title}`, artist, title, query: `${artist} ${title}`.trim(), categories: ["world"] });
  const clean = (s) => s.replace(/[([][^)\]]*(official|video|audio|lyric|clip|кліп|клип|prem|remaster|4k|hd)[^)\]]*[)\]]/gi, "").split("|")[0].trim();
  const fromLine = (line, i, channel = "") => {
    const text = clean(line);
    const parts = text.split(/\s+[-–—]\s+/);
    return parts.length > 1 ? track(parts[0], parts.slice(1).join(" "), i) : track(channel.replace(/\s*-\s*Topic$/i, ""), text, i);
  };

  // CSV exported from Spotify with Exportify
  function fromCsv(text) {
    const rows = [[]];
    let cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
      else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); }
      else cell += c;
    }
    rows.at(-1).push(cell);
    const head = rows[0].map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());
    const title = head.indexOf("track name"), artist = head.findIndex((h) => h.startsWith("artist name"));
    if (title < 0 || artist < 0) return [];
    return rows.slice(1).filter((r) => r[title]).map((r, i) => track((r[artist] || "").split(/[;,]/)[0], r[title], i));
  }

  async function fromYouTube(link) {
    const list = new URL(link).searchParams.get("list");
    if (!list) throw new Error(L("У посиланні немає плейлиста (list=...)", "The link has no playlist (list=...)"));
    if (typeof YOUTUBE_API_KEY === "undefined" || !YOUTUBE_API_KEY) throw new Error(L("Для YouTube треба вписати YOUTUBE_API_KEY у config.js", "Add YOUTUBE_API_KEY to config.js for YouTube"));
    const found = [];
    let page = "";
    do {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(list)}&key=${YOUTUBE_API_KEY}&pageToken=${page}`);
      if (!res.ok) throw new Error(L("YouTube не віддав плейлист. Він має бути відкритим, а ключ дійсним.", "YouTube refused. The playlist must be public and the key valid."));
      const data = await res.json();
      data.items.forEach(({ snippet: s }) => {
        if (!/^(Private|Deleted) video$/.test(s.title)) found.push(fromLine(s.title, found.length, s.videoOwnerChannelTitle || ""));
      });
      page = data.nextPageToken || "";
    } while (page && found.length < 200);
    return found;
  }

  const clientId = () => (typeof SPOTIFY_CLIENT_ID === "undefined" ? "" : SPOTIFY_CLIENT_ID);
  const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
  const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function login(id) {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
    const state = b64(crypto.getRandomValues(new Uint8Array(12)));
    sessionStorage.setItem("mx_sp", JSON.stringify({ verifier, state, id }));
    const challenge = b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    location.assign("https://accounts.spotify.com/authorize?" + new URLSearchParams({ client_id: clientId(), response_type: "code", redirect_uri: redirectUri(), scope: "playlist-read-private playlist-read-collaborative", code_challenge_method: "S256", code_challenge: challenge, state }));
  }

  async function fromSpotify(id) {
    const token = sessionStorage.getItem("mx_sp_token");
    if (!token) { await login(id); return null; }
    const found = [];
    let url = `https://api.spotify.com/v1/playlists/${id}/items?limit=50`;
    while (url && found.length < 200) {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) { sessionStorage.removeItem("mx_sp_token"); await login(id); return null; }
      if (!res.ok) throw new Error(L("Spotify віддає лише твої власні плейлисти (або спільні). Чужий скопіюй собі чи завантаж CSV.", "Spotify only returns your own (or collaborative) playlists. Copy this one to yours or upload a CSV."));
      const data = await res.json();
      (data.items || []).forEach((x) => {
        const song = x.item || x.track;
        if (song?.name && song.artists?.length) found.push(track(song.artists[0].name, song.name, found.length));
      });
      url = data.next;
    }
    return found;
  }

  async function fromArtists(text) {
    const found = [];
    for (const name of text.split(",").map((s) => s.trim()).filter(Boolean)) {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=25`;
      const data = await fetch(url).then((r) => r.json()).catch(() => jsonp(url)).catch(() => null);
      (data?.results || []).filter((x) => x.previewUrl).forEach((x) => found.push({ ...track(x.artistName, x.trackName, x.trackId), previewUrl: x.previewUrl, cover: (x.artworkUrl100 || "").replace("100x100", "400x400"), year: (x.releaseDate || "").slice(0, 4) }));
    }
    return found;
  }

  function menu(pending) {
    open(L("Свій плейлист", "Your playlist"));
    const status = mk("p");
    const keep = (tracks) => {
      if (tracks.length < 4) return (status.textContent = L("Потрібно щонайменше 4 пісні", "At least 4 songs are needed"));
      store("playlist", tracks);
      menu();
    };
    const run = async (job) => {
      const me = game;
      status.textContent = L("Збираю...", "Building...");
      try { const tracks = await job(); if (tracks && me === game) keep(tracks); } catch (e) { status.textContent = e.message; }
    };
    const count = saved().length;
    if (count) {
      (t().modes.mine = L("🎧 Мій плейлист", "🎧 My playlist"));
      box.append(mk("button", L(`▶ Грати (${count} пісень)`, `▶ Play (${count} songs)`), "btn primary full-width", () => window.playlistDetails("mine")));
    }
    const link = Object.assign(mk("input", "", "field"), { placeholder: L("Посилання на плейлист YouTube", "YouTube playlist link") });
    const artists = Object.assign(mk("input", "", "field"), { placeholder: L("Артисти через кому", "Artists, separated by commas") });
    const lines = Object.assign(document.createElement("textarea"), { className: "field", rows: 5, placeholder: L("Або список: Артист - Назва, кожна пісня з нового рядка", "Or a list: Artist - Title, one per line") });
    const file = Object.assign(document.createElement("input"), { type: "file", accept: ".csv", className: "field" });
    file.onchange = () => file.files[0] && run(async () => fromCsv(await file.files[0].text()));
    const spot = Object.assign(mk("input", "", "field"), { placeholder: L("Посилання на плейлист Spotify", "Spotify playlist link") });
    const importSpotify = (id) => run(() => {
      if (!clientId()) throw new Error(L("Треба вписати SPOTIFY_CLIENT_ID у config.js. Поки що завантаж CSV.", "Add SPOTIFY_CLIENT_ID to config.js. Use a CSV for now."));
      if (!id) throw new Error(L("Встав посилання на плейлист Spotify", "Paste a Spotify playlist link"));
      return fromSpotify(id);
    });
    box.append(
      mk("h3", "YouTube"), link,
      mk("button", L("Додати з YouTube", "Import from YouTube"), "btn secondary full-width", () => run(() => {
        if (/spotify\.com/.test(link.value)) throw new Error(L("Це посилання Spotify, встав його в поле Spotify нижче", "That is a Spotify link, use the Spotify field below"));
        if (!/youtu/.test(link.value)) throw new Error(L("Встав посилання YouTube", "Paste a YouTube link"));
        return fromYouTube(link.value.trim());
      })),
      mk("h3", "Spotify"), spot,
      mk("button", L("Додати зі Spotify", "Import from Spotify"), "btn secondary full-width", () => importSpotify(spot.value.match(/playlist[/:]([A-Za-z0-9]+)/)?.[1])),
      mk("p", L("Або завантаж CSV з exportify.net (для чужих плейлистів):", "Or upload a CSV from exportify.net (for other people's playlists):")), file,
      mk("h3", L("Артисти", "Artists")), artists,
      mk("button", L("Зібрати за артистами", "Build from artists"), "btn secondary full-width", () => run(() => fromArtists(artists.value))),
      mk("h3", L("Свій список", "Your list")), lines,
      mk("button", L("Додати список", "Add list"), "btn secondary full-width", () => keep(lines.value.split("\n").filter((l) => l.trim()).map((l, i) => fromLine(l, i)))),
      status);
    if (pending) importSpotify(pending);
  }
  document.querySelectorAll("nav.games button")[4].onclick = () => menu();

  // back from the Spotify sign-in page
  async function finishLogin() {
    const query = new URLSearchParams(location.search);
    const pending = JSON.parse(sessionStorage.getItem("mx_sp") || "null");
    if (!pending || query.get("state") !== pending.state) return;
    sessionStorage.removeItem("mx_sp");
    history.replaceState(null, "", location.pathname);
    if (!query.get("code")) return;
    const res = await fetch("https://accounts.spotify.com/api/token", { method: "POST", body: new URLSearchParams({ grant_type: "authorization_code", code: query.get("code"), redirect_uri: redirectUri(), client_id: clientId(), code_verifier: pending.verifier }) }).catch(() => null);
    const token = res?.ok ? (await res.json()).access_token : "";
    if (!token) return;
    sessionStorage.setItem("mx_sp_token", token);
    setTimeout(() => menu(pending.id), 800);
  }
  finishLogin();
})();
