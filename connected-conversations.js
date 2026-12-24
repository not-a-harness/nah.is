const film = document.querySelector(".connected-film");
const player = film.querySelector(".connected-film-player");
const stage = film.querySelector(".connected-film-stage");
const play = film.querySelector(".connected-film-play");
const seek = film.querySelector("input");
const clock = film.querySelector(".connected-film-time");
const full = film.querySelector(".connected-film-full");
const sound = film.querySelector(".connected-film-sound");
const status = film.querySelector(".connected-film-status");
const duration = Number(seek.max);
const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : systemDark.matches;
let animation, audio, track, soundtrack, source;
let position = 0;
let frame = 0;
let playing = false;
let startTime = 0;
let autostart = !reducedMotion.matches;

function render() {
  animation.paint(Math.min(duration - 0.001, position), isDark());
  seek.value = position;
  const seconds = Math.floor(position);
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  clock.textContent = label;
  seek.setAttribute("aria-valuetext", `${label} of 1:24`);
}

function stopSound() {
  if (!source) return;
  source.stop();
  source.disconnect();
  source = null;
}

function syncSound() {
  stopSound();
  if (!playing || !track || position >= track.duration || sound.getAttribute("aria-pressed") !== "true") return;
  source = audio.createBufferSource();
  source.buffer = track;
  source.connect(audio.destination);
  source.start(0, position);
}

function pause() {
  playing = false;
  cancelAnimationFrame(frame);
  stopSound();
  if (animation) play.textContent = position === duration ? "Replay" : "Play";
}

function tick(timestamp) {
  position = Math.min(duration, (timestamp - startTime) / 1000);
  render();
  if (position === duration) pause();
  else frame = requestAnimationFrame(tick);
}

async function start(automatic = false) {
  if (playing || play.getAttribute("aria-busy") === "true") return;
  if (!animation) {
    play.setAttribute("aria-busy", "true");
    status.dataset.state = "loading";
    status.textContent = "Loading the film…";
    try {
      const [module] = await Promise.all([
        import("./connected-conversations-film.js?v=4"),
        document.fonts.load("850 96px Geist"),
      ]);
      animation = module.createAnimation();
      animation.canvas.setAttribute("role", "img");
      animation.canvas.setAttribute("aria-label", "Animated illustrations of nah workflows");
      render();
      stage.replaceChildren(animation.canvas);
      seek.disabled = false;
      status.textContent = "";
    } catch {
      animation?.release();
      animation = undefined;
      status.textContent = "The film couldn’t open. You can try again or go to the interactive demo.";
      return;
    } finally {
      delete status.dataset.state;
      play.removeAttribute("aria-busy");
    }
  }
  if (automatic && (!autostart || reducedMotion.matches || document.hidden)) return;
  if (position === duration) position = 0;
  startTime = performance.now() - position * 1000;
  playing = true;
  play.textContent = "Pause";
  syncSound();
  frame = requestAnimationFrame(tick);
}

play.addEventListener("click", () => {
  if (playing) pause();
  else void start();
});

seek.addEventListener("input", () => {
  position = Number(seek.value);
  startTime = performance.now() - position * 1000;
  render();
  if (!playing || position === duration) pause();
  else syncSound();
});

sound.addEventListener("click", async () => {
  const enabled = sound.getAttribute("aria-pressed") !== "true";
  sound.setAttribute("aria-pressed", String(enabled));
  if (!enabled) {
    sound.textContent = "Sound on";
    stopSound();
    return;
  }
  sound.textContent = "Mute";
  try {
    audio ??= new AudioContext();
    await audio.resume();
    soundtrack ??= import("./hero-sound.js?v=2").then(({ default: encoding }) => {
      const bytes = new Uint8Array(encoding.length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(encoding.slice(2 * i, 2 * i + 2), 16);
      return audio.decodeAudioData(bytes.buffer);
    });
    track = await soundtrack;
    syncSound();
  } catch {
    sound.setAttribute("aria-pressed", "false");
    sound.textContent = "Sound on";
    soundtrack = undefined;
    status.textContent = "The soundtrack couldn’t play. You can keep watching the film.";
  }
});

full.hidden = !document.fullscreenEnabled;
full.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement === player) await document.exitFullscreen();
    else await player.requestFullscreen();
  } catch {
    status.textContent = "Full screen isn’t available in this browser window.";
  }
});
document.addEventListener("fullscreenchange", () => {
  full.textContent = document.fullscreenElement === player ? "Exit full screen" : "Full screen";
});

function stopAutoplay() {
  autostart = false;
  pause();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAutoplay();
});
film.querySelector(".connected-film-skip").addEventListener("click", stopAutoplay);
document.querySelector("#try-terminal").addEventListener("click", stopAutoplay);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) stopAutoplay();
});
const refreshTheme = () => { if (animation && !playing) render(); };
new MutationObserver(refreshTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
systemDark.addEventListener("change", refreshTheme);
if (autostart) void start(true);
