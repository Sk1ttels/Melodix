// Реклама: на широкому екрані два банери по боках, на телефоні й вузькому екрані один у головному меню (160×300, reklama-right.html). Код банера вставляється в reklama-left.html і reklama-right.html
(() => {
  if (window.noAds) return; // Telegram або власник сайту
  // тільки там, де банери справді вміщаються: прихована реклама порушує правила рекламних мереж
  const wide = matchMedia("(min-width:1440px) and (min-height:640px)");
  document.head.append(mk("style", `
    .rail{position:fixed;top:50%;transform:translateY(-50%);z-index:45;width:160px;text-align:center}
    .rail.left{left:max(18px,calc(50% - 796px))}
    .rail.right{right:max(18px,calc(50% - 796px))}
    .rail small{display:block;margin-bottom:4px;color:var(--mute);font-size:11px}
    .rail iframe{display:block;width:160px;height:600px;border:0;color-scheme:normal}
    .rail.right iframe{height:300px}
    html.with-rails:not(.focus) .app{max-width:min(1240px,calc(100% - 320px))}
    html.with-rails .home>*{max-width:min(1100px,calc(100% - 340px))}
    html.with-rails .app>.card{grid-template-columns:repeat(2,minmax(0,1fr))}
    .home>.phone-ad{order:2;margin:18px auto;text-align:center}
    .home:has(>.phone-ad)>.site-foot{order:4}
    .phone-ad small{display:block;margin-bottom:4px;color:var(--mute);font-size:11px}
    .phone-ad iframe{display:block;width:160px;height:300px;margin:0 auto;border:0;color-scheme:normal}
    /* на головній банер стоїть одразу після щоденної гри та новин */
    .home:has(>.phone-ad)>.hbody:has(.hero){display:contents}
    .home:has(>.phone-ad)>.hbody:has(.hero)>*{order:3;width:100%;max-width:1100px;margin-left:auto;margin-right:auto;flex:none}
    .home:has(>.phone-ad)>.hbody:has(.hero)>.top{order:1}
    @media(max-width:1599px){
      html.with-rails #guess-input::placeholder{font-size:14px}
      html.with-rails .app .action-buttons{flex-wrap:wrap}
      html.with-rails:not(.focus) .app .action-buttons .btn{flex:1 1 auto;font-size:14px}
    }
  `));
  const rails = ["left", "right"].map((side) => {
    const rail = document.createElement("aside");
    rail.className = `rail ${side}`;
    return { side, rail };
  });
  const home = document.querySelector(".home");
  const phone = mk("aside", "", "phone-ad");
  // меню перемальовується через replaceChildren: лишаємо банер на місці, щоб він не вантажився щоразу заново
  home.replaceChildren = (...kids) => {
    [...home.childNodes].forEach((n) => n !== phone && n.remove());
    home.prepend(...kids);
  };
  const label = () => [phone, ...rails.map((r) => r.rail)].forEach((ad) => ad.firstChild && (ad.firstChild.textContent = uiLang === "en" ? "Advertisement" : "Реклама"));
  const place = () => {
    document.documentElement.classList.toggle("with-rails", wide.matches);
    rails.forEach(({ side, rail }) => {
      if (!wide.matches) return rail.remove();
      if (rail.isConnected) return;
      // окрема рамка для кожного банера, щоб їхні скрипти не заважали грі та один одному
      const frame = Object.assign(document.createElement("iframe"), { src: `reklama-${side}.html`, title: "Реклама", scrolling: "no" });
      rail.replaceChildren(mk("small", ""), frame);
      document.body.append(rail);
    });
    if (wide.matches) phone.remove();
    else if (!phone.isConnected) {
      phone.replaceChildren(mk("small", ""), Object.assign(document.createElement("iframe"), { src: "reklama-right.html", title: "Реклама", scrolling: "no" }));
      home.append(phone);
    }
    label();
  };
  wide.addEventListener("change", place);
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", label));
  place();
})();
