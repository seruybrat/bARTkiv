import "./style.css";
import { stage } from "./animations/stage";
import { createBand } from "./animations/music";
import { positions } from "./animations/performers";

const main = document.querySelector("main");
const render = stage(document.querySelector("canvas"));
const active = positions.map(() => false);
const mouse = { x: 0, y: 0, tracking: false };
let band,
  hover = -1;
const controls = ["Гітара", "Ударні", "Бас", "Клавіші", "Вокал"].map(
  (name, i) => {
    const el = document.createElement("button");
    el.setAttribute("aria-label", name);
    el.setAttribute("aria-pressed", false);
    el.style.setProperty("--x", positions[i] * 100 + "%");
    el.onpointerenter = (e) => {
      if (e.pointerType !== "touch") hover = i;
    };
    el.onpointerleave = () => {
      hover = -1;
    };
    el.onfocus = () => {
      if (el.matches(":focus-visible")) hover = i;
    };
    el.onblur = () => {
      if (hover === i) hover = -1;
    };
    el.onclick = () => {
      active[i] = !active[i];
      mix();
    };
    document.querySelector("section").append(el);
    return el;
  },
);
function mix() {
  if (!band) {
    band = createBand();
    band.volume(0.7);
  }
  band.set(active);
  controls.forEach((el, i) => el.setAttribute("aria-pressed", active[i]));
}
const fullscreen = document.querySelector("#fullscreen");
function syncFullscreen() {
  const expanded = Boolean(document.fullscreenElement);
  const label = expanded ? "Вийти з повноекранного режиму" : "На весь екран";
  fullscreen.title = label + " (F)";
  fullscreen.setAttribute("aria-label", label);
  fullscreen.querySelector("path").setAttribute("d", expanded
    ? "M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"
    : "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5");
}
if (document.fullscreenEnabled) {
  fullscreen.hidden = false;
  syncFullscreen();
  document.addEventListener("fullscreenchange", syncFullscreen);
  fullscreen.onclick = async (event) => {
    if (event.detail) fullscreen.blur();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      fullscreen.title = "Браузер не дозволив повноекранний режим";
    }
  };
  let timer;
  function reveal() {
    fullscreen.classList.remove("idle");
    clearTimeout(timer);
    timer = setTimeout(() => fullscreen.classList.add("idle"), 2500);
  }
  addEventListener("pointermove", reveal);
  reveal();
}
addEventListener("keydown", (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (/^[1-5]$/.test(e.key)) controls[+e.key - 1].click();
  if (e.code === "Space" && e.target !== fullscreen) {
    e.preventDefault();
    active.fill(!active.some(Boolean));
    mix();
  }
  if (e.code === "KeyF") fullscreen.click();
});
main.addEventListener("pointermove", (e) => {
  mouse.tracking = true;
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = 0.5 - e.clientY / innerHeight;
});
function resetView() {
  mouse.tracking = false;
  mouse.x = mouse.y = 0;
}
main.addEventListener("pointerleave", resetView);
main.addEventListener("pointercancel", resetView);
addEventListener("blur", resetView);
function center() {
  main.scrollLeft = (main.scrollWidth - main.clientWidth) / 2;
}
center();
addEventListener("resize", center);
function animate(now) {
  render(now * 0.001, band?.beat || 0, active, hover, mouse);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
