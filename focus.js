(() => {
  const root = document.documentElement;
  const btn = mk("button", "", "chip focus-btn", () => apply(!root.classList.contains("focus")));
  const apply = (on) => {
    root.classList.toggle("focus", on);
    btn.textContent = on ? "🧩 Усі функції" : "🎯 Простий режим";
    store("focus", on);
  };
  document.querySelector(".header").after(btn);
  apply(store("focus") ?? true);
})();
(() => {
  const root = document.documentElement;
  const btn = mk("button", "", "stats", () => apply(!root.classList.contains("light")));
  const apply = (on) => {
    root.classList.toggle("light", on);
    btn.textContent = on ? "🌙" : "☀️";
    btn.ariaLabel = "Light / dark";
    store("light", on);
  };
  document.querySelector(".header-right").prepend(btn);
  apply(store("light") ?? false);
})();
