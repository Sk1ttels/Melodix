// Apple: прев’ю мають супроводжуватись посиланням на магазин і позначкою iTunes
(() => {
  const L = (uk, en) => (uiLang === "en" ? en : uk);
  const out = (text, href) => Object.assign(mk("a", text), { href, target: "_blank", rel: "noopener" });

  window.storeNote = (tr) => {
    const note = mk("p", "", "store-note");
    note.append(out(L("🎧 Слухати в Apple Music / iTunes", "🎧 Listen on Apple Music / iTunes"), "https://music.apple.com/search?term=" + encodeURIComponent(`${tr.artist} ${tr.title}`)),
      mk("small", L("Прев’ю надано iTunes", "Preview provided courtesy of iTunes")));
    return note;
  };

  const render = renderResult;
  renderResult = (...args) => {
    render(...args);
    resultArea.querySelector(".store-note")?.remove();
    if (currentTrack) resultArea.append(window.storeNote(currentTrack));
  };

  const footer = () => {
    const f = mk("footer", "", "site-foot");
    f.append(Object.assign(mk("a", L("Про гру", "About")), { href: "about.html" }),
      Object.assign(mk("a", L("Конфіденційність", "Privacy")), { href: "privacy.html" }),
      mk("span", L("Прев’ю надано iTunes", "Previews provided courtesy of iTunes")));
    return f;
  };
  let foot = footer();
  document.querySelector(".card").parentElement.append(foot);
  const hub = window.renderHub;
  window.renderHub = (home, ctx) => { hub(home, ctx); home.append(footer()); };
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", () => { const next = footer(); foot.replaceWith(next); foot = next; }));
})();
