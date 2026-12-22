// Native links start loading immediately. Carry just the three current
// transforms across the document boundary, including on a cache hit.
const key = "hart-dental:petals";
const flight = document.querySelector<HTMLElement>('[data-petals="flight"]')!;
const pieces = [...flight.querySelectorAll("i")];
const root = document.documentElement;
const bar = document.querySelector("header")!;
const enabled = () => root.matches(".motion-on:not(.motion-lite)") && "animate" in flight;
const path = (url: Location | HTMLAnchorElement) => url.pathname.replace(/\/$/, "");
let destination = "";
let source: HTMLElement | null = null;
let timer: number;

function clearFlight() {
  clearTimeout(timer);
  destination = "";
  source?.classList.remove("departed");
  source = null;
  flight.classList.remove("in-flight");
  for (const piece of pieces) piece.getAnimations().forEach(animation => animation.cancel());
}

function pose(x: number, y: number, angle: number, scale: number) {
  return `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})`;
}

document.addEventListener("click", event => {
  if (!enabled() || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[data-treatment]");
  if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin ||
      path(link) === path(location)) return;

  clearFlight();
  destination = path(link);
  source = link.closest(".menu-group, .directory, .care-directory")?.querySelector<HTMLElement>(".petals") ?? null;
  const rect = link.getBoundingClientRect();
  const boxes = source ? [...source.querySelectorAll("i")].map(el => el.getBoundingClientRect()) : [];
  // On a scrolled list the section label may be above the sticky header.
  if (!boxes.length || boxes[0].top < bar.offsetHeight ||
      boxes[0].top > innerHeight) {
    source = null;
  }
  source?.classList.add("departed");
  flight.classList.add("in-flight");
  pieces.forEach((piece, i) => {
    const box = source ? boxes[i] : null;
    const x = box ? box.left + box.width / 2 : rect.left + 10 + i * 9;
    const y = box ? box.top + box.height / 2 : rect.top + 8;
    piece.animate([
      { transform: pose(x, y, 0, box ? box.width / 12 : .8) },
      { transform: pose(x + [28, -17, 8][i], y + [52, 38, 76][i], [84, -60, 116][i], 1.9 - i * .24) }
    ], { duration: 210, easing: "cubic-bezier(.3,.55,.4,1)", fill: "both" });
  });
  // Release the decoration if navigation stalls or is cancelled.
  timer = window.setTimeout(clearFlight, 480);
});

window.addEventListener("pagehide", () => {
  if (destination && enabled()) {
    const transforms = pieces.map(piece => getComputedStyle(piece).transform);
    try {
      sessionStorage.setItem(key, JSON.stringify({ destination, transforms, at: Date.now() }));
    } catch { /* Storage is optional. */ }
  }
  clearFlight();
  root.classList.remove("service-entry");
});

function arrive() {
  let saved: { destination: string; at: number; transforms: string[] };
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    saved = JSON.parse(raw);
  } catch { return; }
  const hero = document.querySelector<HTMLElement>(".service-hero");
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!hero || !enabled() || navigation?.type !== "navigate" || saved?.destination !== path(location) ||
      !Number.isFinite(saved.at) || Date.now() - saved.at > 2000 || !Array.isArray(saved.transforms) || saved.transforms.length !== 3) return;
  let frames: DOMMatrixReadOnly[];
  try {
    frames = saved.transforms.map(transform => new DOMMatrixReadOnly(transform));
  } catch { return; }

  root.classList.add("service-entry");
  flight.classList.add("in-flight");
  const [action, photo, heading] = [".button", ".feature-photo", "h1"].map(sel => hero.querySelector(sel)!.getBoundingClientRect());
  const stacked = photo.top > heading.bottom;
  const targets = [action, photo, heading];
  pieces.forEach((piece, i) => {
    const start = frames[i];
    // When the selected row is low on a phone, let the petals continue
    // down into the image to keep the paragraph clear.
    const target = stacked && start.f >= targets[i].top ? photo : targets[i];
    const x = target.left + (target === photo ? target.width * [.45, .73, .18][i] : 17);
    const y = target.top + (target === photo ? target.height * [.12, .22, .24][i] : 22);
    const turn = [1, -1, 1][i];
    // Bring the orange leaf down the margin beside the copy. The other
    // two fan out into the picture and the first letter of the heading.
    const bend = i === 0 && target === action
      ? Math.max(16, action.left - 32)
      : Math.max(18, start.e + (x - start.e) * .55 + turn * 25);
    const peak = (stacked ? 2.2 : 3.05) - i * .43;
    piece.animate([
      { transform: start.toString(), opacity: 1 },
      { transform: pose(bend, start.f + (y - start.f) * .44 + 20,
        turn * 135, peak), opacity: 1, offset: .4 },
      { transform: pose(x, y, turn * 238, .25), opacity: 0 }
    ], { duration: [262, 228, 200][i], easing: "cubic-bezier(.28,.18,.41,1)", fill: "both" });
  });
  timer = window.setTimeout(clearFlight, 280);
}

arrive();
