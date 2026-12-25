// Місця для реклами по боках (160×600). Код банера вставляється в reklama-left.html і reklama-right.html
(() => {
  if (window.inTelegram) return;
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
  const label = () => rails.forEach(({ rail }) => rail.firstChild && (rail.firstChild.textContent = uiLang === "en" ? "Advertisement" : "Реклама"));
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
    label();
  };
  wide.addEventListener("change", place);
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", label));
  place();
})();
