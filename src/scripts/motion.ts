const root = document.documentElement;
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const control = document.querySelector<HTMLButtonElement>("[data-motion]");
const hero = document.querySelector<HTMLElement>(".opening-photo");
const guide = document.querySelector<HTMLElement>("[data-guide]");
const mark = document.querySelector<HTMLElement>("[data-mark]");
const header = document.querySelector<HTMLElement>("[data-header]");
const cards = [...document.querySelectorAll<HTMLElement>(".care-card")];
const groups = [...document.querySelectorAll<HTMLDetailsElement>(".care-group")];
let running = false;
let queued = false;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);

function draw() {
  queued = false;
  header?.classList.toggle("is-scrolled", scrollY > 6);
  if (!running) return;
  const height = window.innerHeight;
  if (hero) {
    const box = hero.getBoundingClientRect();
    if (box.bottom >= 0 && box.top <= height) {
      hero.style.setProperty("--lift", String(clamp(-box.top / box.height)));
    }
  }
  if (guide) {
    const box = guide.getBoundingClientRect();
    if (box.bottom >= 0 && box.top <= height) {
      // Fan the photographs as they enter, then bring them together in reading order.
      const progress = clamp((height - box.top) / Math.min(box.height * .75, height * .7));
      const spread = Math.sin(progress * Math.PI);
      cards.forEach((card) => {
        const index = Number(card.dataset.position);
        const side = index === 1 ? 1 : index === 2 ? -1 : 0;
        const x = side * (10 * (1 - progress) + 16 * spread);
        const angle = side * 14 * spread + (1 - progress) * -10;
        card.style.setProperty("--pose", `translate(${x}%,${(1 - ease(progress)) * (18 + index * 13)}%) rotate(${angle}deg)`);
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
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(draw);
}
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", schedule);

function applyMotion(enabled: boolean) {
  running = enabled;
  root.classList.toggle("motion-on", enabled);
  root.classList.toggle("motion-off", !enabled);
  if (control) control.querySelector("span")!.textContent = enabled ? "Motion off" : "Motion on";
  if (!enabled) {
    document.querySelectorAll(".care-card, .kinetic-mark i").forEach((el) => el.getAnimations().forEach(a => a.cancel()));
  }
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

// Leave the source text in place, including its accessible name and kerning.
document.querySelectorAll<HTMLElement>("[data-roll]").forEach((label) => {
  const letters = Array.from(label.textContent || "");
  const roll = document.createElement("span");
  roll.className = "letter-roll";
  roll.setAttribute("aria-hidden", "true");
  letters.forEach((value, index) => {
    const span = document.createElement("span");
    span.textContent = value;
    span.style.setProperty("--lag", `${index * 12}ms`);
    roll.appendChild(span);
  });
  label.appendChild(roll);
});

if ("IntersectionObserver" in window && running) {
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
      const start = getComputedStyle(card).transform;
      card.getAnimations().forEach(a => a.cancel());
      card.dataset.position = String(position);
      if (!running) return;
      const end = getComputedStyle(card).transform;
      const keyframes: Keyframe[] = [{ transform: start }];
      if (before === "0") {
        const sign = position === 1 ? 1 : -1;
        keyframes[0].zIndex = 4;
        keyframes.push({ transform: `translateX(${sign * 33}%) rotate(${sign * 18}deg) scale(.86)`, zIndex: 4, offset: .45 },
          { zIndex: position === 1 ? 2 : 1, offset: .46 });
      }
      keyframes.push({ transform: end });
      card.animate(keyframes, { duration: 720, easing: "cubic-bezier(.4,0,.16,1)" });
    });
    schedule();
  });
});

if (mark) {
  const tiles = [...mark.children];
  const ripple = (event: PointerEvent) => {
    if (!running) return;
    const rect = mark.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 6;
    const y = (event.clientY - rect.top) / rect.height * 6;
    tiles.forEach((tile, i) => {
      const distance = Math.hypot(i % 6 + .5 - x, Math.floor(i / 6) + .5 - y);
      tile.getAnimations().forEach(a => a.cancel());
      tile.animate([{ transform: getComputedStyle(tile).transform }, { transform: "translateZ(56px) rotateX(-30deg)" }, { transform: getComputedStyle(tile).transform }],
        { duration: 620, delay: distance * 55, easing: "ease-in-out" });
    });
  };
  mark.addEventListener("pointerenter", ripple);
  mark.addEventListener("pointerdown", ripple);
}

const quotes = [...document.querySelectorAll<HTMLElement>("[data-notes] blockquote")];
let current = 0;
document.querySelectorAll("[data-notes] button").forEach((button, i) => {
  button.addEventListener("click", () => {
    quotes[current].hidden = true;
    current = (current + (i === 0 ? -1 : 1) + quotes.length) % quotes.length;
    quotes[current].hidden = false;
  });
});
