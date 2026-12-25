(() => {
  dlg.classList.add("screen");
  box.classList.add("screen-body");
  box.tabIndex = -1;
  box.setAttribute("autofocus", "");
  const logo = mk("strong", "MELO");
  logo.append(mk("span", "DIX"));
  const bar = mk("div", "", "screen-bar");
  bar.append(logo, mk("button", "← Назад", "", () => dlg.close()));
  dlg.prepend(bar);
  // every new screen starts at the top
  new MutationObserver(() => { if (box.childElementCount === 1) dlg.scrollTop = 0; }).observe(box, { childList: true });
})();
