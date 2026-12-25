// Зручність: кнопка ▶ на першому екрані, компактна шапка й нижнє меню на телефоні
(() => {
  document.head.append(mk("style", `
    .dock{display:none}
    .share a.btn{color:inherit;display:flex;align-items:center;justify-content:center}
    .app>.header>.gnav button:first-child{background:transparent;color:inherit}
    .app>.header>.gnav button:first-child:hover{background:color-mix(in srgb,var(--sun) 22%,transparent)}

    /* спершу гра, потім плейлисти */
    html.focus .app>.card{order:1}
    html.focus .app>.shelf{order:2}
    html.focus .app>.card~*{order:3}
    html.focus .app>.card>.slots{order:8;margin:12px 0 0}
    html.focus .card .slot{display:none}
    html.focus .app>.card>.slots:not(:has(.attempt-item)){display:none}

    /* простий режим на комп’ютері: кнопки шапки в один рівний ряд */
    html.focus .app>.header>.header-right{width:100%!important;flex-wrap:nowrap!important;justify-content:center;margin:0}
    html.focus .app>.header .header-right>button{padding:0 10px;font-size:12px}

    @media(max-width:899px){
      html:not(.focus) .app{display:flex!important;flex-direction:column}
      html:not(.focus) .app>.card{order:1}
      html:not(.focus) .app>.side,html:not(.focus) .app>.shelf{order:2}
      html:not(.focus) .app>.card~*{order:3}
    }

    @media(max-width:600px){
      .app>.header{gap:8px 6px!important;padding:2px 0!important}
      .app>.header::after{content:"";flex-basis:100%;order:2}
      .app>.header>.logo{order:0;width:auto!important;flex:1;text-align:left!important;font-size:26px!important}
      .app>.header>.header-right{display:contents!important}
      .app>.header .header-right>*{order:3}
      .app>.header .header-right>button:has(span){order:1}
      /* лише значок: підпис відсунуто за край кнопки, текст лишається для читачів екрана */
      .app>.header .header-right>button:not(:has(span)){display:block;width:42px;min-width:0;padding:0 0 0 12px!important;text-align:left;word-spacing:90px;overflow:hidden}
      .app>.header>.chips{order:5;flex-wrap:nowrap!important;justify-content:flex-start!important;overflow-x:auto;scrollbar-width:none}
      .app>.header>.chips>*{flex:none}
      .app{padding-top:4px}
      html.focus .app>.header>.header-right{display:contents!important}
      html.focus .app>.header .header-right>button{font-size:13px}
      html.focus .app>.header .header-right>button:not(:has(span)){padding:0 0 0 12px}
      .app>.header{margin-bottom:6px!important}
      .app>.header>.gnav{display:none!important}
      .dock{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;position:fixed;left:0;right:0;bottom:0;z-index:45;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid var(--line)}
      .dock button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:50px;border:0;border-radius:14px;background:none;color:var(--mute)}
      .dock span{font-size:20px;line-height:1.2}.dock b{font-size:11px}
      .dock button.on{color:var(--sun);background:color-mix(in srgb,var(--sun) 14%,transparent)}
      body{padding-bottom:76px}
      .home{padding-bottom:96px!important}
      .home .hnav button:nth-of-type(-n+4){display:none}
      .home .hnav strong{width:auto!important;margin-right:auto}
      .toast{bottom:90px}
    }
  `));

  const home = document.querySelector(".home");
  const dock = mk("nav", "", "dock");
  const TABS = [["🏠", "Головна", "Home"], ["🎮", "Соло", "Solo"], ["🌍", "Країни", "Countries"], ["👥", "Друзі", "Friends"]];
  const mark = () => {
    const on = home.hidden ? -1 : [...home.querySelectorAll(".hnav button")].findIndex((b) => b.classList.contains("on"));
    [...dock.children].forEach((b, i) => b.classList.toggle("on", i === on));
  };
  const draw = () => {
    dock.replaceChildren(...TABS.map(([icon, uk, en], i) => {
      const b = mk("button", "", "", () => {
        if (home.hidden) document.querySelector(".hud").click();
        home.querySelectorAll(".hnav button")[i].click();
        home.scrollTop = 0;
        mark();
      });
      b.append(mk("span", icon), mk("b", uiLang === "en" ? en : uk));
      return b;
    }));
    mark();
  };
  draw();
  document.body.append(dock);
  new MutationObserver(mark).observe(home, { attributes: true, attributeFilter: ["hidden"], childList: true });
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", draw));
})();
