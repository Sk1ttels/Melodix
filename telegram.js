// Melodix усередині Telegram (бот Ігротека): без реклами, з кнопкою «Назад», вібрацією і спільними іскрами.
// Підключається першим у <head>, щоб рекламні скрипти бачили window.inTelegram.
(() => {
  const BOT = "OrbitWWbot", HOME = "../orbita/";
  let saved = "";
  try { saved = sessionStorage.getItem("__telegram__initParams") || ""; } catch (_) {}
  const inside = window.inTelegram = saved.includes("tgWebAppData") || location.hash.includes("tgWebAppData=");
  const L = (uk, en) => (typeof uiLang !== "undefined" && uiLang === "en" ? en : uk);
  let config = { bot: BOT, main: false }, tg = null;

  // посилання-виклик, що відкриває гру одразу в Telegram: d_<base64url> (Telegram дозволяє до 512 символів)
  window.tgDuelLink = (tracks, score) => {
    if (!config.main) return null;
    const bytes = new TextEncoder().encode([score ?? "", ...tracks.map((t) => t.join("\t"))].join("\n"));
    const code = "d_" + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return code.length > 512 ? null : `https://t.me/${config.bot}?startapp=${code}`;
  };
  fetch(HOME + "config.json").then((r) => r.json()).then((c) => { config = { ...config, ...c }; }).catch(() => {});

  // запрошення в бота для відвідувачів сайту
  window.tgPromo = () => {
    if (inside) return [];
    const a = Object.assign(document.createElement("a"), { className: "tg-promo", href: `https://t.me/${config.bot}`, target: "_blank", rel: "noopener" });
    const text = document.createElement("span"), b = document.createElement("b"), small = document.createElement("small");
    b.textContent = L("Грай у Telegram", "Play in Telegram");
    small.textContent = L("Melodix і ще 27 міні-ігор в одному боті", "Melodix and 27 more mini games in one bot");
    text.append(b, small);
    a.append(text, L("Відкрити →", "Open →"));
    return [a];
  };
  const css = document.createElement("style");
  css.textContent = `.tg-promo{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:18px 0;padding:16px 20px;border-radius:18px;background:#2a7fb8;color:#fff;font-weight:700;text-decoration:none;white-space:nowrap}
    .tg-promo span{white-space:normal}
    .tg-promo b{display:block;font-size:18px}.tg-promo small{font-weight:400}
    .in-telegram .ad,.in-telegram .rail{display:none!important}
    .in-telegram body{padding-top:calc(var(--tg-safe-area-inset-top,0px) + var(--tg-content-safe-area-inset-top,0px))}`;
  document.head.append(css);

  window.tgStars = () => {};
  if (!inside) return;
  document.documentElement.classList.add("in-telegram");
  const haptic = (kind) => { if (tg?.isVersionAtLeast("6.1")) tg.HapticFeedback.notificationOccurred(kind); };
  // іскри лежать у спільній скарбничці Ігротеки (та сама адреса сайту)
  window.tgStars = (n) => {
    haptic(n ? "success" : "error");
    if (!n) return;
    try { localStorage.setItem("orbit.stars", JSON.stringify((JSON.parse(localStorage.getItem("orbit.stars")) || 0) + n)); } catch (_) { return; }
    const toast = Object.assign(document.createElement("div"), { className: "toast", textContent: `+${n} ✦` });
    (document.querySelector("dialog[open]") || document.body).append(toast);
    setTimeout(() => toast.remove(), 1600);
  };
  // посилання відкриваємо засобами Telegram, інакше вони замінюють гру
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="http"]');
    if (!a || !tg || a.origin === location.origin) return;
    e.preventDefault();
    if (a.hostname === "t.me") tg.openTelegramLink(a.href); else tg.openLink(a.href);
  });
  const sdk = document.createElement("script");
  sdk.src = "https://telegram.org/js/telegram-web-app.js";
  sdk.onload = () => {
    tg = window.Telegram?.WebApp;
    if (!tg) return;
    tg.ready();
    tg.expand();
    if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes();
    if (tg.isVersionAtLeast("6.1")) {
      tg.setHeaderColor("#2a1b19");
      tg.BackButton.onClick(() => { location.href = HOME; });
      tg.BackButton.show();
    }
  };
  document.head.append(sdk);
})();
