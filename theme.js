(() => {
  const root = document.documentElement, skins = ["neon", "tape", "ice"], names = ["🌃 Неон", "📼 Касета", "❄️ Лід"];
  const btn = document.createElement("button");
  btn.className = "stats";
  const apply = (i) => { root.dataset.skin = skins[i]; btn.textContent = names[i]; localStorage.setItem("mx_skin", i); };
  let skin = Number(localStorage.getItem("mx_skin") ?? 1);
  btn.onclick = () => apply((skin = (skin + 1) % 3));
  document.querySelector(".header-right").prepend(btn);
  apply(skin);

  const controls = document.querySelector(".player-controls"), eq = document.createElement("div");
  eq.className = "eq";
  for (let i = 0; i < 28; i++) {
    const bar = document.createElement("i");
    bar.style.animationDelay = `${-Math.random()}s`;
    bar.style.animationDuration = `${0.35 + Math.random() * 0.5}s`;
    eq.append(bar);
  }
  controls.insertBefore(eq, document.getElementById("status-text"));
  const card = document.querySelector(".card");
  audio.addEventListener("play", () => card.classList.add("playing"));
  audio.addEventListener("pause", () => card.classList.remove("playing"));

  // six visible attempt rows
  const list = document.getElementById("attempts-list"), slots = document.createElement("div");
  slots.className = "slots";
  list.before(slots);
  slots.append(list);
  const fill = () => {
    slots.querySelectorAll(".slot").forEach((s) => s.remove());
    for (let i = list.children.length; i < 6; i++) slots.append(Object.assign(document.createElement("div"), { className: "slot" }));
  };
  new MutationObserver(fill).observe(list, { childList: true });
  fill();

  const finish = finishRound;
  finishRound = (won) => {
    const fresh = !roundFinished;
    finish(won);
    if (!won || !fresh) return;
    for (let i = 0; i < 70; i++) {
      const c = document.createElement("div");
      c.className = "confetti";
      c.style.cssText = `left:${Math.random() * 100}vw;background:var(--${["sun", "mint", "coral"][i % 3]});animation-delay:${Math.random() * 0.6}s`;
      document.body.append(c);
      setTimeout(() => c.remove(), 3000);
    }
  };
})();
