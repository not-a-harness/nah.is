const film = document.querySelector(".connected-film");
const player = film.querySelector(".connected-film-player");
const stage = film.querySelector(".connected-film-stage");
const play = film.querySelector(".connected-film-play");
const seek = film.querySelector("input");
const clock = film.querySelector(".connected-film-time");
const full = film.querySelector(".connected-film-full");
const status = film.querySelector(".connected-film-status");
const duration = Number(seek.max);
let paint;
let position = 0;
let frame = 0;
let playing = false;
let startTime = 0;

function render() {
  const canvas = paint(Math.min(duration - 0.001, position));
  if (canvas.parentNode !== stage) {
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Animated illustrations of nah workflows");
    stage.replaceChildren(canvas);
  }
  seek.value = position;
  const seconds = Math.floor(position);
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  clock.textContent = label;
  seek.setAttribute("aria-valuetext", `${label} of 1:24`);
}

function pause() {
  playing = false;
  cancelAnimationFrame(frame);
  play.textContent = position === duration ? "Replay" : "Play";
}

function tick(timestamp) {
  position = Math.min(duration, (timestamp - startTime) / 1000);
  render();
  if (position === duration) pause();
  else frame = requestAnimationFrame(tick);
}

play.addEventListener("click", async () => {
  if (playing) {
    pause();
    return;
  }
  if (!paint) {
    play.disabled = true;
    status.textContent = "Loading the film…";
    try {
      const [animation] = await Promise.all([
        import("./connected-conversations-film.js?v=2"),
        document.fonts.load("850 96px Geist"),
      ]);
      paint = animation.createAnimation().paint;
      render();
      seek.disabled = false;
      status.textContent = "";
    } catch {
      paint = undefined;
      status.textContent = "The film couldn’t open. You can try again or explore the interactive demo above.";
      return;
    } finally {
      play.disabled = false;
    }
  }
  if (position === duration) position = 0;
  startTime = performance.now() - position * 1000;
  playing = true;
  play.textContent = "Pause";
  frame = requestAnimationFrame(tick);
});

seek.addEventListener("input", () => {
  position = Number(seek.value);
  startTime = performance.now() - position * 1000;
  render();
  if (!playing) pause();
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
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) pause();
});
