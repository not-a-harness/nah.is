"use strict";

const heroMotion = matchMedia("(prefers-reduced-motion: reduce)");
if (!heroMotion.matches) {
  const presentation = document.querySelector("#hero-presentation");
  const film = presentation.querySelector(".hero-film");
  const stage = film.querySelector(".film-stage");
  const pause = film.querySelector(".film-pause");
  const sound = film.querySelector(".film-sound");
  const progress = film.querySelector(".film-progress");
  const duration = Number(progress.max);
  let animation, frame, lastTime, audio, track, source;
  let elapsed = 0;
  let paused = false;
  let finished = false;

  function stopSound() {
    if (!source) return;
    source.stop();
    source.disconnect();
    source = null;
  }

  function syncSound() {
    stopSound();
    if (!track || !running() || sound.getAttribute("aria-pressed") !== "true") return;
    source = audio.createBufferSource();
    source.buffer = track;
    source.connect(audio.destination);
    source.start(0, elapsed);
  }

  function running() {
    return !paused && !finished && !document.hidden;
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    stopSound();
    if (audio) audio.close();
    if (film.contains(document.activeElement)) document.querySelector("#try-terminal").focus();
    film.hidden = true;
    presentation.classList.remove("is-playing");
    document.querySelector(".hero-still").inert = false;
    animation?.release();
    stage.replaceChildren();
    document.removeEventListener("visibilitychange", syncMotion);
    heroMotion.removeEventListener("change", finish);
  }

  function draw() {
    animation.paint(elapsed);
    progress.value = elapsed;
    progress.setAttribute("aria-valuetext", Math.floor(elapsed) + " of " + duration + " seconds");
  }

  function tick(now) {
    elapsed += Math.max(0, now - lastTime) / 1000;
    lastTime = now;
    if (elapsed >= duration) return finish();
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    syncSound();
    if (!running()) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  pause.addEventListener("click", () => {
    paused = !paused;
    pause.textContent = paused ? "Resume" : "Pause";
    syncMotion();
  });
  progress.addEventListener("input", () => {
    elapsed = Number(progress.value);
    if (elapsed >= duration) return finish();
    draw();
    syncMotion();
  });
  film.querySelector(".film-skip").addEventListener("click", finish);
  heroMotion.addEventListener("change", finish);
  document.addEventListener("visibilitychange", syncMotion);

  // The static publishing manifest allows scripts and fonts. Load the encoded
  // score only after a gesture and keep the visual clock independent of audio.
  sound.addEventListener("click", async () => {
    const enabled = sound.getAttribute("aria-pressed") !== "true";
    sound.setAttribute("aria-pressed", String(enabled));
    sound.textContent = enabled ? "Sound off" : "Sound on";
    if (!enabled) return stopSound();
    try {
      audio ??= new AudioContext();
      await audio.resume();
      if (!track) {
        const { default: encoded } = await import("./hero-sound.js?v=2");
        if (finished) return;
        const bytes = new Uint8Array(encoded.length / 2);
        for (let i = 0; i < bytes.length; i++) {
          bytes[i] = parseInt(encoded.slice(2 * i, 2 * i + 2), 16);
        }
        track = await audio.decodeAudioData(bytes.buffer);
      }
      syncSound();
    } catch (error) {
      sound.textContent = "Sound unavailable";
      sound.disabled = true;
      console.error("Could not play the nah intro soundtrack from hero-sound.js", error);
    }
  });

  async function start() {
    try {
      const [player] = await Promise.all([
        import("./connected-conversations-film.js?v=2"),
        document.fonts.load("850 96px Geist")
      ]);
      if (finished) return;
      animation = player.createAnimation();
      stage.append(animation.canvas);
      draw();
      document.querySelector(".hero-still").inert = true;
      film.hidden = false;
      presentation.classList.add("is-playing");
      syncMotion();
    } catch (error) {
      finish();
      console.error("Could not load the nah intro from connected-conversations-film.js", error);
    }
  }
  start();
}
