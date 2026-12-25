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

    @media(max-width:1149px){
      html:not(.focus) .app{display:flex!important;flex-direction:column}
      html:not(.focus) .app>.card{order:1}
      html:not(.focus) .app>.side,html:not(.focus) .app>.shelf{order:2}
      html:not(.focus) .app>.card~*{order:3}
      html:not(.focus) .app>:is(.hud,.five,.card,.side,.shelf){align-self:center;width:100%!important;max-width:760px!important;margin-left:auto;margin-right:auto}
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

  // усе по центру
  document.head.append(mk("style", `
    /* головне меню: логотип і вкладки посередині */
    .home:not([hidden]){display:flex;flex-direction:column;justify-content:flex-start;gap:0}
    .home>*{width:100%;flex:none}
    .home>.hbody:has(.cards4){margin-top:auto;margin-bottom:auto}
    .home .hnav{justify-content:center;background:color-mix(in srgb,var(--card) 94%,transparent);backdrop-filter:blur(14px)}
    .home .hnav strong{flex-basis:100%;width:100%!important;margin:0;text-align:center;color:var(--text)}
    .hnav strong span{color:var(--sun)}
    .home .hbody h2{text-align:center}
    .home .hero{align-items:center;justify-content:center;text-align:center}
    .boxes{justify-content:center}
    .news{align-items:center;justify-content:center;text-align:center}
    .home .cards4{display:flex;flex-wrap:wrap;justify-content:center}
    .home .cards4 .hcard{flex:0 0 260px;align-items:center;justify-content:flex-start;gap:6px;padding-top:24px;text-align:center}
    .home .cards4 .hcard i{margin:0}
    .home .shelfrow{display:flex;flex-wrap:wrap;justify-content:center;overflow:visible;padding:0}
    .home .shelfrow .hcard{flex:0 0 calc(20% - 8px);min-width:0;min-height:132px;align-items:center;text-align:center}
    .home .hot{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .home .hot .hcard{min-width:0;min-height:118px;align-items:center;text-align:center}
    .home .past{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));overflow:visible}
    .home .past button{min-width:0;padding:10px 2px}
    .home .two{align-items:stretch}
    .home .two section{display:flex;flex-direction:column}
    .home .two section>h2:empty::before{content:"\\00a0"}
    .home .two .quests{flex:1;display:flex;flex-direction:column;justify-content:center;width:100%;margin:0}
    .home .two .quests>:first-child{text-align:center}
    .countries{display:flex;flex-wrap:wrap;justify-content:center}
    .countries .country{flex:0 0 146px;text-align:center}
    .home .hbody input.field{text-align:center}

    /* вікна режимів */
    dialog.screen[open]{display:flex;flex-direction:column}
    dialog.screen>.screen-bar,dialog.screen>.screen-body{width:100%;flex:none}
    dialog.screen>.screen-body:has(.format,.share,.mid,input[type=email]){margin-top:auto;margin-bottom:auto}
    dialog.screen>.screen-bar{justify-content:center;min-height:62px}
    dialog.screen>.screen-bar button{position:absolute;left:12px;top:0;bottom:0;height:40px;margin:auto 0}
    .screen-body{text-align:center}
    .screen-body:focus{outline:none}
    dialog.screen .format{align-items:center;text-align:center}
    .screen-body input:not([type=range]){text-align:center}
    .screen-body textarea.field::placeholder{text-align:center}
    #stats-dlg h2,#st-sum{text-align:center}
    .screen-body .hint{margin:8px 0;color:var(--mute);font-size:13px}
    .link-help:not(:empty){margin:12px 0;padding:14px;border:1px solid var(--sun);border-radius:var(--r-panel)}
    .link-help a.btn{display:flex;align-items:center;justify-content:center;text-decoration:none;margin:10px 0}

    /* сторінка гри */
    .app>.hud{justify-content:center;gap:18px}
    #guess-input{text-align:center}
    .shelf h2{text-align:center}
    .shelf .tile{align-items:center;text-align:center}
    html .app>.shelf .tiles-row{display:flex;flex-wrap:wrap;justify-content:center;overflow:visible}
    html .app>.shelf .tiles-row .tile{flex:0 0 calc(25% - 6px);min-width:0;min-height:96px}
    html:not(.focus) .action-buttons .btn{white-space:nowrap;font-size:16px;padding-left:8px;padding-right:8px}
    @media(min-width:601px){
      .app>.header{justify-content:center!important}
      .app>.header>.logo{flex-basis:100%;width:100%!important;text-align:center!important;font-size:30px!important}
      .app>.header>.header-right{order:1;justify-content:center!important;margin:0!important}
    }
    @media(min-width:1150px){
      html:not(.focus) .app{grid-template-columns:200px minmax(0,1fr) 200px}
      html:not(.focus) .app>.side.side-right{grid-area:3/3/6/4}
    }
    @media(max-width:899px){
      html:not(.focus) .card .slot{display:none}
    }
    @media(max-width:760px){
      .home .shelfrow .hcard{flex-basis:calc(33.333% - 7px)}
      .home .two section>h2:empty{display:none}
    }
    @media(max-width:600px){
      .home .hnav{min-height:62px}
      .home .hnav strong{font-size:22px;line-height:40px}
      .home .hnav button:nth-of-type(n+5){position:absolute;top:0;bottom:0;height:40px;margin:auto 0;padding:0 10px;font-size:13px;max-width:104px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .home .hnav button:nth-of-type(5){right:10px}
      .home .hnav button:nth-of-type(6){left:10px}
      .home .cards4 .hcard{flex-basis:calc(50% - 6px);min-height:132px;padding:16px 10px 12px}
      .home .shelfrow .hcard{flex-basis:calc(50% - 5px);min-height:104px}
      .home .hot{grid-template-columns:1fr}
      .home .hot .hcard{min-height:92px}
      .home .past{gap:4px}.past b{font-size:17px}.past small{font-size:11px}
      .countries .country{flex-basis:calc(33.333% - 7px);min-width:0}

      .app>.header{position:relative;justify-content:center!important}
      .app>.header::after{display:none}
      .app>.header>.logo{flex:0 0 100%!important;width:100%!important;text-align:center!important;line-height:44px}
      .app>.header .header-right>.lang-switch{position:absolute;left:0;top:2px;margin:0}
      .app>.header .header-right>.lang-switch button{min-height:32px}
      .app>.header .header-right>button:has(span){position:absolute;right:0;top:6px;margin:0}
      .app>.header>.chips{flex-wrap:wrap!important;justify-content:center!important;overflow:visible}
      .app>.header>.chips>:nth-child(5){display:none}
      html .app>.shelf .tiles-row .tile{flex-basis:calc(50% - 4px)}
      #guess-input::placeholder{font-size:15px}
      html:not(.focus) .action-buttons .btn{font-size:14px}
    }
  `));

  // на широкому екрані ігри й реклама стоять праворуч, тож сама гра опиняється рівно посередині
  const side = document.querySelector(".side");
  const right = mk("div", "", "side side-right");
  const quick = side.querySelector(".quick").parentElement, promo = side.querySelector(".promo");
  const wide = matchMedia("(min-width:1150px)");
  const place = () => (wide.matches ? right : side).append(quick, ...(promo?.isConnected ? [promo] : []));
  side.after(right);
  wide.addEventListener("change", place);
  place();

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
