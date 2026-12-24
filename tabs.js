// Вкладки головного меню прямо на сторінці гри
(() => {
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
