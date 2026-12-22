(() => {
  const FX = [["🎵 Звичайний звук", 1], ["🐿️ Nightcore", 1.3], ["🐢 Slowed", 0.75]];
  let fx = 0;
  const setRate = () => [audio, player].forEach((a) => {
    a.preservesPitch = false;
    a.defaultPlaybackRate = a.playbackRate = FX[fx][1];
  });
  const btn = mk("button", FX[0][0], "mode-btn", () => {
    fx = (fx + 1) % FX.length;
    btn.textContent = FX[fx][0];
    setRate();
  });
  const volume = Object.assign(document.createElement("input"), { type: "range", min: 0, max: 1, step: 0.05, value: store("volume") ?? 0.8, ariaLabel: "Гучність" });
  const setVolume = () => { audio.volume = player.volume = Number(volume.value); store("volume", Number(volume.value)); };
  volume.oninput = setVolume;
  setVolume();
  document.querySelector(".player-controls").append(btn, volume);
})();
