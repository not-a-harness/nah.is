"use strict";

// The original hero reserves its exact layout throughout the one-shot film.
// Animations illustrate the workflow using the brand mark; the tour below
// remains the interactive demonstration of the product itself.
const heroMotion = matchMedia("(prefers-reduced-motion: reduce)");
if (!heroMotion.matches) document.documentElement.classList.add("hero-film-pending");

document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.remove("hero-film-pending");
  const presentation = document.querySelector("#hero-presentation");
  const film = presentation.querySelector(".hero-film");
  const copy = film.querySelector(".film-copy");
  const title = copy.querySelector(".film-title");
  const description = copy.querySelector(".film-description");
  const pauseButton = film.querySelector(".film-pause");
  const skipButton = film.querySelector(".film-skip");
  const progress = film.querySelector(".film-progress span");
  const motion = heroMotion;
  const scenes = [
    {id: "share", title: "Share a live chat.", description: "Invite a collaborator. Both of you prompt the same agent."},
    {id: "move", title: "Take your conversation with you.", description: "Continue the same chat and its history on another computer."},
    {id: "parallel", title: "Work together, in parallel.", description: "Delegate code, tests and docs to separate agents, then bring the results together."}
  ];
  const sceneDuration = 10000;
  const duration = scenes.length * sceneDuration;
  let elapsed = 0;
  let previous = null;
  let sceneIndex = -1;
  let paused = false;
  let finished = false;
  let frame;

  function selectScene(index) {
    const scene = scenes[index];
    film.dataset.scene = scene.id;
    title.textContent = scene.title;
    description.textContent = scene.description;
    // Restart the caption's animation alongside each new illustrated scene.
    copy.getAnimations().forEach(animation => { animation.currentTime = 0; });
    sceneIndex = index;
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    presentation.classList.remove("is-playing");
    presentation.classList.add("is-ending");
    if (film.contains(document.activeElement)) document.querySelector("#try-terminal").focus();
    film.inert = true;
    window.setTimeout(() => { film.hidden = true; }, motion.matches ? 0 : 850);
  }

  const workers = Array.from(film.querySelectorAll(".fork-worker"), worker => {
    const route = document.getElementById(worker.dataset.route);
    const signal = film.querySelector(`.fork-out[href="#${route.id}"]`);
    return {worker, route, signal, length: route.getTotalLength()};
  });

  function moveWorkers(time) {
    // Retrace each branch, keeping the orange line attached to its bubble.
    const t = Math.max(0, Math.min(1, (time - .18) / .24, (.82 - time) / .22));
    const progress = t * t * (3 - 2 * t);
    for (const {worker, route, signal, length} of workers) {
      const {x, y} = route.getPointAtLength(progress * length);
      worker.setAttribute("transform", `translate(${x} ${y}) scale(${.35 + .65 * progress})`);
      worker.setAttribute("opacity", Math.min(1, progress * 8));
      signal.setAttribute("stroke-dashoffset", 100 * (1 - progress));
    }
  }

  function tick(now) {
    if (previous !== null) elapsed += now - previous;
    previous = now;
    if (elapsed >= duration) {
      finish();
      return;
    }
    const next = Math.floor(elapsed / sceneDuration);
    if (next !== sceneIndex) selectScene(next);
    if (scenes[next].id === "parallel") moveWorkers(elapsed / sceneDuration - next);
    progress.style.transform = `scaleX(${elapsed / duration})`;
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (finished) return;
    if (motion.matches) {
      finish();
      return;
    }
    const stopped = paused || document.hidden;
    film.classList.toggle("is-paused", stopped);
    cancelAnimationFrame(frame);
    previous = null;
    if (!stopped) frame = requestAnimationFrame(tick);
  }

  if (motion.matches) return;
  selectScene(0);
  film.hidden = false;
  presentation.classList.add("is-playing");
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    pauseButton.textContent = paused ? "Resume" : "Pause";
    syncMotion();
  });
  skipButton.addEventListener("click", finish);
  motion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();
}, {once: true});
