"use strict";

const waves = document.querySelector(".waves");
const waveMotion = document.querySelector("#wave-motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const wavePacketIcons = waves.querySelectorAll(".wave-packet-icon");

// Keep the badges square while the SVG stretches the tracks to fill the stage.
new ResizeObserver(([entry]) => {
  const {width, height} = entry.contentRect;
  if (!width || !height) return;
  const viewBox = waves.viewBox.baseVal;
  const scale = `scale(${viewBox.width / width} ${viewBox.height / height})`;
  wavePacketIcons.forEach(icon => icon.setAttribute("transform", scale));
}).observe(waves);

function updateWaveMotion() {
  const paused = waveMotion.getAttribute("aria-pressed") === "true";
  const stopped = paused || reducedMotion.matches;
  waves.classList.toggle("is-paused", stopped);
  if (stopped) waves.pauseAnimations();
  else waves.unpauseAnimations();
  waveMotion.hidden = reducedMotion.matches;
  waveMotion.title = paused ? "Resume background animation" : "Pause background animation";
}

waveMotion.addEventListener("click", () => {
  waveMotion.setAttribute("aria-pressed", String(waveMotion.getAttribute("aria-pressed") === "false"));
  updateWaveMotion();
});
reducedMotion.addEventListener("change", updateWaveMotion);
updateWaveMotion();

const scene = document.querySelector(".scene");
const steps = [...document.querySelectorAll(".steps button")];
const outcome = document.querySelector("#outcome");
const nodes = [...document.querySelectorAll(".node span")];
const example = [
  {labels: nodes.map(el => el.textContent), summary: outcome.textContent},
  {
    labels: ["Joins on commas", "Four fields found", "Three expected"],
    summary: "The test worker tries “Taylor, Sam”. The export produces four fields. The writer joins raw values with commas, but the spec requires three fields."
  },
  {
    labels: ["Use a CSV writer", "Keep this case", "Retain the spec"],
    summary: "The coordinator reproduces the failure, switches to a CSV writer and adds a test. Parsing the export now returns three fields, including the full name."
  }
];
function selectStage(index) {
  steps.forEach((el, i) => el.setAttribute("aria-pressed", String(index === i)));
  scene.dataset.step = index;
  nodes.forEach((el, i) => { el.textContent = example[index].labels[i]; });
  outcome.textContent = example[index].summary;
}
steps.forEach((button, i) => {
  button.addEventListener("click", () => selectStage(i));
  button.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const next = (i + (event.key === "ArrowRight" ? 1 : -1) + steps.length) % steps.length;
    steps[next].focus();
    selectStage(next);
  });
});

const menu = document.querySelector(".contents");
function revealFragment() {
  const target = document.getElementById(location.hash.slice(1));
  const parent = target?.closest("article details") || target?.querySelector(":scope > details");
  if (parent) {
    parent.open = true;
    target.scrollIntoView();
  }
}
document.addEventListener("click", event => {
  if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
window.addEventListener("hashchange", revealFragment);
revealFragment();


const themeButton = document.querySelector("#theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
function updateTheme() {
  const mode = document.documentElement.dataset.theme;
  const dark = mode ? mode === "dark" : systemTheme.matches;
  themeButton.setAttribute("aria-pressed", String(dark));
  document.querySelector('meta[name="theme-color"]').content = dark ? "#141619" : "#FAF6F0";
}
themeButton.addEventListener("click", () => {
  document.documentElement.dataset.theme = themeButton.getAttribute("aria-pressed") === "true" ? "light" : "dark";
  updateTheme();
});
systemTheme.addEventListener("change", updateTheme);
updateTheme();
themeButton.hidden = false;
