// Floating snow + original synthesized holiday chime (no copyrighted recording).
(() => {
  const layer = document.getElementById("snowLayer");
  if (layer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const count = window.innerWidth < 600 ? 24 : 48;
    for (let i = 0; i < count; i++) {
      const flake = document.createElement("span");
      flake.className = "snowflake";
      flake.textContent = ["❄", "❅", "❆", "·"][i % 4];
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = `${8 + Math.random() * 13}px`;
      flake.style.animationDuration = `${9 + Math.random() * 14}s`;
      flake.style.animationDelay = `${-Math.random() * 22}s`;
      flake.style.setProperty("--drift", `${-55 + Math.random() * 110}px`);
      layer.appendChild(flake);
    }
  }

  // A small, original bell-like melody made in the browser with Web Audio.
  const button = document.getElementById("musicToggle");
  if (!button) return;
  let context = null, timer = null, step = 0, playing = false;
  const notes = [659.25, 783.99, 987.77, 783.99, 698.46, 880, 1046.5, 880,
                 587.33, 698.46, 880, 698.46, 659.25, 783.99, 987.77, 783.99];
  function chime(freq, when) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.11, when + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.85);
    osc.connect(gain); gain.connect(context.destination);
    osc.start(when); osc.stop(when + 0.9);
  }
  function tick() {
    if (!playing || !context) return;
    chime(notes[step % notes.length], context.currentTime);
    if (step % 4 === 0) chime(notes[(step + 4) % notes.length] / 2, context.currentTime + 0.02);
    step++;
  }
  button.addEventListener("click", async () => {
    if (!playing) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) { button.querySelector("span").textContent = "Audio unavailable"; return; }
      context ||= new AudioCtx();
      await context.resume();
      playing = true; tick(); timer = window.setInterval(tick, 620);
      button.setAttribute("aria-pressed", "true");
      button.querySelector("span").textContent = "Pause music";
    } else {
      playing = false; window.clearInterval(timer);
      if (context) await context.suspend();
      button.setAttribute("aria-pressed", "false");
      button.querySelector("span").textContent = "Play music";
    }
  });
})();
