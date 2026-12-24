// Вкладки головного меню прямо на сторінці гри
(() => {
  // стилі лежать тут же, щоб кнопки не лишались сірими, якщо CSS у браузері старий
  document.head.append(mk("style", `
    .app>.header{display:flex!important;flex-wrap:wrap!important;justify-content:space-between!important;align-items:center;gap:12px;padding:14px 16px!important}
    .app>.header>.header-right{width:auto!important;flex-wrap:wrap!important;justify-content:flex-end;gap:6px;margin-left:auto}
    .app>.header>.chips{order:5;flex-basis:100%;width:100%!important;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;margin:0}
    .app>.header .header-right>button,.app>.header .chips>.chip{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:36px;margin:0;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:color-mix(in srgb,var(--card) 70%,transparent);color:inherit;font-size:13px;font-weight:700;line-height:1;white-space:nowrap;transition:transform .15s,border-color .15s}
    .app>.header .chips>.chip.on{background:var(--sun);border-color:var(--sun);color:var(--bg)}
    .app>.header button.chip:hover,.app>.header .header-right>button:hover{border-color:var(--sun);transform:translateY(-1px)}
    .app>.header>.gnav{order:9;width:100%;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px;border-radius:22px;background:#0003;border:1px solid var(--line)}
    .gnav button{appearance:none;min-height:48px;border:0;border-radius:16px;background:transparent;color:inherit;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;transition:background .15s,transform .15s}
    .gnav button:first-child{background:var(--sun);color:var(--bg)}
    .gnav button:not(:first-child):hover{background:color-mix(in srgb,var(--sun) 22%,transparent)}
    .gnav button:active{transform:scale(.97)}
    @media(max-width:600px){.app>.header>.gnav{grid-template-columns:1fr 1fr}.app>.header>.header-right{justify-content:center;margin:0 auto}}

    /* спокійний вигляд сторінки гри: менше рамок і дублікатів, більше повітря */
    html:not(.focus) .app{gap:16px!important}
    .app>.header{background:none!important;border:0!important;padding:6px 0 0!important}
    .app>.header .header-right>button,.app>.header .chips>.chip{border-color:transparent;background:color-mix(in srgb,var(--card) 60%,transparent)}
    .app>.header .chips>.chip{min-height:32px;font-size:12px;opacity:.85}.app>.header .chips>.chip:hover{opacity:1}
    .app>.header .chips>.chip.on{background:color-mix(in srgb,var(--sun) 18%,transparent);border-color:transparent;color:var(--sun);opacity:1}
    .app>.header>.chips{order:11}.app>.header>.gnav{max-width:760px;margin:0 auto;border:0;background:color-mix(in srgb,var(--card) 55%,transparent)}
    .app>.hud{min-height:36px;padding-top:6px;padding-bottom:6px;border:0;font-size:13px}
    .app>.five{min-height:52px;padding:10px;font-size:16px;border-radius:18px}
    .app>.card{border:0!important;border-radius:28px!important;box-shadow:0 20px 50px #0004;padding:24px}
    .side .pulse,.side .panel:not(.promo)>p:not(.catalog),.side .panel>progress{display:none!important}
    .side .panel,.side>select,.side>.wide{border:0;box-shadow:none;background:color-mix(in srgb,var(--card) 65%,transparent)}
    .side .quick button{border:0;background:#0003;min-height:38px}
    .card .slot,.card .attempt-item{border-color:color-mix(in srgb,var(--line) 55%,transparent);min-height:30px}
    .shelf h2{margin-top:8px}.shelf .tile{border:0}
  `));
  const nav = mk("nav", "", "gnav");
  const draw = () => nav.replaceChildren(...[["🏠 Головна", "🏠 Home"], ["🎮 Соло", "🎮 Solo"], ["🌍 Країни", "🌍 Countries"], ["👥 З друзями", "👥 Friends"]].map(([uk, en], i) =>
    mk("button", uiLang === "en" ? en : uk, "", () => {
      document.querySelector(".hud").click();
      document.querySelectorAll(".home .hnav button")[i].click();
    })));
  draw();
  document.querySelector(".app > .header").append(nav);
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", draw));
})();
