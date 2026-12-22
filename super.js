(() => {
  document.getElementById("modes").classList.add("genres");
  document.querySelector("nav.modes:not(#modes)").classList.add("games");
  const back = Object.assign(document.createElement("div"), { id: "backdrop" });
  document.body.prepend(back);
  const art = document.getElementById("art");
  const sync = () => {
    back.style.backgroundImage = art.style.backgroundImage;
    back.classList.toggle("on", Boolean(art.style.backgroundImage));
  };
  new MutationObserver(sync).observe(art, { attributes: true });
  sync();
})();
