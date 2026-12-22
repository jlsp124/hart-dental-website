import { heart } from "../data/heart";

// A reversible, scroll-driven transition from the reception photo to the
// original 32 tiles. All distances below are relative to the actual layout.
const clamp = (t: number) => Math.max(0, Math.min(t, 1));
const smooth = (t: number) => t * t * (3 - 2 * t);
function phase(t: number, a: number, b: number) {
  return smooth(clamp((t - a) / (b - a)));
}

export function teamStory(track: HTMLElement) {
  const stage = track.querySelector<HTMLElement>(".story-stage")!;
  const scene = track.querySelector<HTMLElement>(".story-scenes")!;
  const cue = track.querySelector<HTMLElement>('[data-petals="cue"]')!;
  const team = track.querySelector<HTMLElement>(".team-intro")!;
  const photo = track.querySelector<HTMLElement>(".panorama")!;
  const mark = track.querySelector<HTMLElement>(".story-mark")!;
  const headline = document.querySelector<HTMLElement>(".hero-copy")!;
  const header = document.querySelector<HTMLElement>("[data-header]")!;
  const tiles = [...mark.querySelectorAll("i")].map(tile => ({
    tile, x: +tile.style.getPropertyValue("--col"), y: +tile.style.getPropertyValue("--row"),
    dx: 0, dy: 0
  }));
  let lite = false;
  let shift = 0;
  let gap = 0;
  let distance = 1;
  let top = 0;
  let size = 0;
  let step = 0;
  let gutter = 0;
  let previous = -1;
  let lastOpening = -1;
  let tick = 0;
  let previousTime = 0;

  function layout(enabled: boolean, lightweight: boolean) {
    previous = lastOpening = -1;
    cancelAnimationFrame(tick);
    tick = 0;
    lite = lightweight;
    track.classList.toggle("playing", enabled);
    top = header.offsetHeight;
    const height = Math.max(1, innerHeight - top);
    const margin = Math.min(40, innerHeight * .035);
    const room = height - headline.offsetHeight - margin;
    photo.style.setProperty("--photo-room", Math.max(80, Math.floor(room)) + "px");
    if (!enabled || lite) {
      mark.style.removeProperty("--warm");
      mark.style.removeProperty("--tile-radius");
      tiles.forEach(({ tile }) => tile.style.removeProperty("transform"));
      photo.style.removeProperty("clip-path");
      if (!enabled) return;
    }
    track.style.setProperty("--stage-top", top + "px");
    track.style.setProperty("--scene-height", height + "px");
    distance = Math.max(track.offsetHeight - stage.offsetHeight, 1);
    shift = (height - photo.offsetHeight) / 2;
    gutter = innerWidth <= 760 ? 2 : 5.65;
    const frame = scene.getBoundingClientRect();
    // Lead into the heart when the first screen has space below the team.
    gap = height - photo.offsetHeight - (track.getBoundingClientRect().top + scrollY - top);
    cue.classList.toggle("show", gap >= 108 && !lite);
    cue.style.top = photo.offsetHeight + Math.min(124, gap * .48) + "px";
    step = Math.min(height * .096, frame.width * .077, 110);
    if (lite) {
      stage.style.setProperty("--heart-width", step * 8 + "px");
      return;
    }
    const box = mark.getBoundingClientRect();
    size = box.width;
    tiles.forEach((t, i) => {
      const { col, row } = heart[i];
      t.dx = frame.left + frame.width / 2 + (col - 3.5) * step - box.left - (t.x + .5) * size / 6;
      t.dy = frame.top + height / 2 + (row - 2.5) * step - box.top - (t.y + .5) * size / 6;
    });
  }

  function paint() {
    const trackBox = track.getBoundingClientRect();
    if (trackBox.bottom < 0 || trackBox.top > innerHeight) return;
    const opening = phase(scrollY, 0, Math.max(1, scrollY + trackBox.top - top));
    if (opening !== lastOpening) {
      lastOpening = opening;
      photo.style.setProperty("--photo-shift", shift * opening + "px");
      if (!lite && gap >= 108) {
        cue.style.opacity = String(1 - phase(opening, .06, .82));
        cue.style.transform = `translateY(${shift * opening}px)`;
      }
      if (!lite) photo.style.clipPath = `inset(0 ${gutter * (1 - opening)}% round ${(1 - opening) * 2.2}vw)`;
    }
    const target = clamp((top - trackBox.top) / distance);
    // Blend small wheel steps. Anchor links and large jumps stay immediate.
    const now = performance.now();
    const elapsed = Math.max(0, Math.min(48, now - previousTime));
    const delta = target - previous;
    const p = lite || target === 0 || target === 1 || previous < 0 || Math.abs(delta) > .32 || Math.abs(delta) < .0005
      ? target : previous + delta * (1 - Math.exp(-elapsed / 46));
    previousTime = now;
    if (p !== target && !tick) tick = requestAnimationFrame(() => {
      tick = 0;
      paint();
    });
    if (p === previous) return;
    previous = p;
    // Finish the last tile before introducing any type, even on stacked layouts.
    const copy = phase(p, .79, .95);
    const show = phase(p, .135, .285);
    const pulse = Math.sin(Math.PI * phase(p, .33, .5)) * .085;
    photo.style.setProperty("--photo-opacity", String(1 - phase(p, .035, .27)));
    team.style.setProperty("--copy-in", String(copy));
    team.classList.toggle("arrived", copy > 0);

    // Keep the same scroll positions when dropping to a single SVG.
    if (lite) {
      stage.style.setProperty("--heart-show", String(show * (1 - phase(p, .49, .65))));
      stage.style.setProperty("--beat", String(1 + pulse));
      mark.style.setProperty("--mark-opacity", String(phase(p, .56, .77)));
      return;
    }
    mark.style.setProperty("--mark-opacity", String(show));
    const heartPose = 1 - phase(p, .53, .77);
    mark.style.setProperty("--warm", heartPose * 100 + "%");
    mark.style.setProperty("--tile-radius", 61 * (1 - heartPose) + "%");
    tiles.forEach(({ tile, x, y, dx, dy }, i) => {
      const delay = (x + 5 - y) / 10;
      const appear = phase(p, .115 + delay * .075, .295 + delay * .07);
      const land = phase(p, .47 + delay * .045, .71 + delay * .08);
      const wave = Math.sin(Math.PI * land);
      const tx = (dx + (heart[i].col - 3.5) * step * pulse) * (1 - land);
      const ty = (dy + (heart[i].row - 2.5) * step * pulse) * (1 - land)
        + step * (5 - heart[i].row) * (1 - appear) + size * (x - 2.5) * .115 * wave;
      const turn = (1 - appear) * (x - 2.5) * 24 - wave * 25;
      const flip = 75 * (1 - appear) + wave * 54;
      const scale = appear * (step * 5.9 / size * (1 + pulse) * (1 - land) + land);
      tile.style.transform = land === 1 ? "" :
        `translate3d(${tx}px,${ty}px,0) rotate(${turn}deg) rotateY(${flip}deg) scale(${scale})`;
    });
  }
  return { layout, paint };
}
