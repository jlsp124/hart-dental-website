import { petalGuides } from "./petals";
import { trackTiles } from "./tile-hover";
import { teamStory } from "./story";
import { wheelMomentum } from "./wheel";

const root = document.documentElement;
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const control = document.querySelector<HTMLButtonElement>("[data-motion]");
const track = document.querySelector<HTMLElement>("[data-story]");
const story = track && teamStory(track);
const petals = petalGuides();
const setWheelMomentum = wheelMomentum();
const guide = document.querySelector<HTMLElement>("[data-guide]");
const mark = document.querySelector<HTMLElement>(".kinetic-mark");
const header = document.querySelector<HTMLElement>("[data-header]");
const cards = [...document.querySelectorAll<HTMLElement>(".care-card")];
const groups = [...document.querySelectorAll<HTMLDetailsElement>(".care-group")];
let running = false;
let lite = root.classList.contains("motion-lite");
const releases = [...document.querySelectorAll<HTMLElement>("[data-mark]")].map(el =>
  trackTiles(el, () => running && !lite));
let queued = false;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);

function draw() {
  queued = false;
  header?.classList.toggle("is-scrolled", scrollY > 6);
  if (!running) return;
  const height = window.innerHeight;
  story?.paint();
  if (lite) return;
  petals.paint();
  if (guide) {
    const box = guide.getBoundingClientRect();
    if (box.bottom >= 0 && box.top <= height) {
      // Fan the photographs as they enter, then bring them together in reading order.
      const progress = clamp((height - box.top) / Math.min(box.height * .75, height * .7));
      const spread = Math.sin(progress * Math.PI);
      const stacked = innerWidth <= 760;
      cards.forEach((card) => {
        const index = Number(card.dataset.position);
        const side = index === 1 ? 1 : index === 2 ? -1 : 0;
        const x = side * ((1 - progress) + (stacked ? 7 : 3) * spread);
        const y = stacked ? 0 : (1 - ease(progress)) * (9 + index * 2);
        const angle = side * (stacked ? 3 : 5) * spread - (1 - progress) * (stacked ? 0 : 5);
        card.style.setProperty("--pose", `translate(${x}%,${y}%) rotate(${angle}deg)`);
      });
    }
  }
  if (mark) {
    const box = mark.parentElement!.getBoundingClientRect();
    if (box.bottom >= 0 && box.top <= height) {
      const amount = clamp((height - box.top) / Math.min(height * .7, box.height * 1.12));
      mark.style.setProperty("--gather", String(1 - ease(amount)));
    }
  }
}
// Only sample the frame after real scroll work. A slow network response
// or a pause between wheel ticks shouldn't count against the device.
let slowFrames = 0;
function checkFrame(start: number) {
  requestAnimationFrame(end => {
    if (document.hidden || lite || !running) return;
    slowFrames = end - start > 42 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames < 8) return;
    lite = true;
    root.classList.add("motion-lite");
    applyMotion(true);
  });
}

function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(time => {
    draw();
    if (running && !lite && !document.hidden) checkFrame(time);
  });
}
window.addEventListener("scroll", schedule, { passive: true });
function resize() {
  story?.layout(running, lite);
  schedule();
}
window.addEventListener("resize", resize);
document.fonts.ready.then(resize);

function applyMotion(enabled: boolean) {
  running = enabled;
  setWheelMomentum(enabled && !lite);
  root.classList.toggle("motion-on", enabled);
  root.classList.toggle("motion-off", !enabled);
  if (control) control.querySelector("span")!.textContent = enabled ? "Motion off" : "Motion on";
  if (!enabled || lite) {
    petals.reset();
    releases.forEach(release => release());
    document.querySelectorAll(".care-card, .hart-mark i").forEach((el) => el.getAnimations().forEach(a => a.cancel()));
  }
  story?.layout(enabled, lite);
  draw();
}

// Only button clicks write to storage. Some browsers report a change of
// media preferences when a page detaches during navigation.
function syncMotion() {
  let choice;
  try { choice = sessionStorage.getItem("hart-dental:motion"); } catch {}
  applyMotion(choice ? choice === "motion-on" : !preference.matches);
}
syncMotion();
control?.addEventListener("click", () => {
  const enabled = !running;
  try {
    if (enabled === !preference.matches) sessionStorage.removeItem("hart-dental:motion");
    else sessionStorage.setItem("hart-dental:motion", enabled ? "motion-on" : "motion-off");
  } catch {}
  applyMotion(enabled);
});
preference.addEventListener("change", syncMotion);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) syncMotion();
});

// Scroll a single typeset line so letters keep their original spacing.
document.querySelectorAll<HTMLElement>("[data-roll]").forEach((label) => {
  const line = document.createElement("span");
  line.className = "roll-line";
  line.textContent = label.textContent;
  label.replaceChildren(line);
});

if ("IntersectionObserver" in window && running && !lite) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("waiting");
      observer.unobserve(target);
    }
  }, { rootMargin: "0px 0px -4%" });
  document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add("waiting");
    observer.observe(el);
  });
}

// A selected category cycles to the front. The old top card passes around the stack.
groups.forEach((group, index) => {
  group.addEventListener("toggle", () => {
    if (!group.open) return;
    cards.forEach((card, i) => {
      const position = (i - index + cards.length) % cards.length;
      const before = card.dataset.position;
      if (before === String(position)) return;
      if (!running || lite) {
        card.dataset.position = String(position);
        return;
      }
      const start = getComputedStyle(card).transform;
      card.getAnimations().forEach(a => a.cancel());
      card.dataset.position = String(position);
      const end = getComputedStyle(card).transform;
      const keyframes: Keyframe[] = [{ transform: start }];
      if (before === "0") {
        const sign = position === 1 ? 1 : -1;
        keyframes[0].zIndex = 4;
        keyframes.push({ transform: `translateX(${sign * 20}%) rotate(${sign * 13}deg) scale(.82)`, zIndex: 4, offset: .45 },
          { zIndex: position === 1 ? 2 : 1, offset: .46 });
      }
      keyframes.push({ transform: end });
      card.animate(keyframes, { duration: 720, easing: "cubic-bezier(.4,0,.16,1)" });
    });
    schedule();
  });
});

const quotes = [...document.querySelectorAll<HTMLElement>("[data-notes] blockquote")];
let current = 0;
document.querySelectorAll("[data-notes] button").forEach((button, i) => {
  button.addEventListener("click", () => {
    quotes[current].hidden = true;
    current = (current + (i === 0 ? -1 : 1) + quotes.length) % quotes.length;
    quotes[current].hidden = false;
  });
});
