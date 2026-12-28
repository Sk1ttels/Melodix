// Попандер: код мережі вантажиться після першого прослуханого уривка, щоб не перехопити перше натискання ▶
(() => {
  if (window.noAds) return; // Telegram або власник сайту
  const SRC = "https://abscloud.org/1/8af9c7cf1a745b7500014e540bd49796";
  const sounds = [audio, player];
  const load = () => {
    sounds.forEach((a) => a.removeEventListener("pause", load));
    const s = document.createElement("script");
    s.dataset.cfasync = "false";
    s.src = SRC;
    document.body.append(s);
  };
  sounds.forEach((a) => a.addEventListener("pause", load));
})();
