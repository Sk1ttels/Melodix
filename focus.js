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
