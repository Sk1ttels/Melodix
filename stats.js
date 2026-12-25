// Проста статистика: лише лічильники за день у Supabase (supabase-2.sql), без cookie та особистих даних
(() => {
  if (!SUPABASE_URL || !SUPABASE_KEY || navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const send = (events) => fetch(SUPABASE_URL + "/rest/v1/rpc/hit", {
    method: "POST", keepalive: true, headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ events }),
  }).catch(() => {});
  // кожна подія рахується один раз за відвідування
  const seen = (e) => {
    try {
      if (sessionStorage.getItem("mx_hit_" + e)) return true;
      sessionStorage.setItem("mx_hit_" + e, "1");
    } catch (_) {}
    return false;
  };
  window.hit = (e) => { if (!seen(e)) send([e]); };

  const source = () => {
    if (window.inTelegram) return "in_telegram";
    let host = "";
    try { host = new URL(document.referrer).hostname; } catch (_) {}
    if (!host || host === location.hostname) return "from_direct";
    if (/(^|\.)(t\.me|telegram\.(org|me))$/.test(host)) return "from_telegram";
    if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia)\./.test(host)) return "from_search";
    if (/(^|\.)(instagram|facebook|tiktok|youtube|threads|reddit|twitter|x|t)\.(com|net|co)$/.test(host)) return "from_social";
    return "from_other";
  };
  if (!seen("visit")) {
    const events = ["visit", source(), matchMedia("(max-width:760px)").matches ? "phone" : "computer"];
    if (!store("visited")) events.push("new");
    store("visited", true);
    send(events);
  }
  [audio, player].forEach((a) => a.addEventListener("playing", () => window.hit("play")));
  const finish = finishRound;
  finishRound = (won) => { const fresh = !roundFinished; finish(won); if (fresh) window.hit("round"); };
})();
