import { heart } from "../data/heart";

// A reversible, scroll-driven transition from the reception photo to the
// original 32 tiles. All distances below are relative to the actual layout.
const clamp = (t: number) => Math.max(0, Math.min(t, 1));
const smooth = (t: number) => t * t * (3 - 2 * t);
function phase(t: number, a: number, b: number) {
  return smooth(clamp((t - a) / (b - a)));
}

// The stops are complete poses. Only the tiles settle here, never the page.
const photoEnd = .055;
const heartStart = .32;
const heartEnd = .52;
const heartCenter = (heartStart + heartEnd) / 2;
const introReady = .91;
function restingPose(progress: number) {
  if (progress < .19) return Math.min(progress, photoEnd);
  if (progress < .68) return Math.max(heartStart, Math.min(progress, heartEnd));
  return Math.max(progress, introReady);
}

export function teamStory(track: HTMLElement) {
  const stage = track.querySelector<HTMLElement>(".story-stage")!;
  const scene = track.querySelector<HTMLElement>(".story-scenes")!;
  const cue = track.querySelector<HTMLElement>('[data-petals="cue"]')!;
  const team = track.querySelector<HTMLElement>(".team-intro")!;
  const photo = track.querySelector<HTMLElement>(".panorama")!;
  const mark = track.querySelector<HTMLElement>(".story-mark")!;
  const headline = document.querySelector<HTMLElement>(".hero-copy")!;
  const strip = document.querySelector<HTMLElement>(".office-strip");
  const header = document.querySelector<HTMLElement>("[data-header]")!;
  const tiles = [...mark.querySelectorAll("i")].map(tile => ({
    tile, x: +tile.style.getPropertyValue("--col"), y: +tile.style.getPropertyValue("--row"),
    dx: 0, dy: 0
  }));
  let lite = false;
  let gap = 0;
  let distance = 1;
  let top = 0;
  let size = 0;
  let step = 0;
  let gutter = 0;
  let input = -1;
  let pose = -1;
  let lastOpening = -1;
  let pause = 0;
  let tick = 0;

  function cancelSettle() {
    clearTimeout(pause);
    cancelAnimationFrame(tick);
  }

  function layout(enabled: boolean, lightweight: boolean) {
    input = pose = lastOpening = -1;
    cancelSettle();
    lite = lightweight;
    track.classList.toggle("playing", enabled);
    top = header.offsetHeight;
    const height = Math.max(1, innerHeight - top);
    // Size against the small viewport so hiding a mobile toolbar doesn't re-crop the photo.
    const above = top + headline.offsetHeight + (strip?.offsetHeight ?? 0);
    photo.style.setProperty("--photo-room", `max(80px, 100svh - ${above}px - min(40px, 3.5svh))`);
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
    // Let the browser pin the photo in normal scroll order. Leave some travel
    // even on tall phones, where the centre is close to the starting position.
    const limit = top + headline.offsetHeight * .72;
    track.style.setProperty("--frame-top", `min(${limit}px, 50svh + ${(top - photo.offsetHeight) / 2}px)`);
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
      if (!lite && gap >= 108) {
        cue.style.opacity = String(1 - phase(opening, .06, .82));
      }
      if (!lite) photo.style.clipPath = `inset(0 ${gutter * (1 - opening)}% round ${(1 - opening) * 2.2}vw)`;
    }
    const next = clamp((top - trackBox.top) / distance);
    if (next === input) return;
    cancelSettle();

    // After a pause, continue from the visible pose. Gradually remove its
    // offset by the next landmark so a reversal never jumps or locks.
    let progress = next;
    if (input !== pose) {
      const forward = next > input;
      let edge = forward ? 1 : 0;
      if (forward ? input < heartCenter : input > heartCenter) edge = heartCenter;
      const remaining = clamp(1 - (next - input) / (edge - input));
      progress += (pose - input) * remaining;
    }
    input = next;
    render(progress);
    const end = restingPose(next);
    if (Math.abs(end - progress) < .0001) return;
    pause = window.setTimeout(() => {
      if (lite) return render(end);
      const start = performance.now();
      const duration = Math.min(280, 145 + Math.abs(end - progress) * 480);
      function settle(time: number) {
        const t = clamp((time - start) / duration);
        render(t === 1 ? end : progress + (end - progress) * smooth(t));
        if (t < 1) tick = requestAnimationFrame(settle);
      }
      tick = requestAnimationFrame(settle);
    }, 105);
  }

  function render(p: number) {
    if (p === pose) return;
    pose = p;
    // Finish the last tile before introducing any type, even on stacked layouts.
    const copy = phase(p, .775, introReady);
    const show = phase(p, .10, .245);
    const pulse = Math.sin(Math.PI * phase(p, heartStart, heartEnd)) * .085;
    photo.style.setProperty("--photo-opacity", String(1 - phase(p, photoEnd, .235)));
    team.style.setProperty("--copy-in", String(copy));
    team.classList.toggle("arrived", copy > 0);

    // Keep the same scroll positions when dropping to a single SVG.
    if (lite) {
      stage.style.setProperty("--heart-show", String(show * (1 - phase(p, heartEnd, .68))));
      stage.style.setProperty("--beat", String(1 + pulse));
      mark.style.setProperty("--mark-opacity", String(phase(p, .595, .765)));
      return;
    }
    mark.style.setProperty("--mark-opacity", String(show));
    const heartPose = 1 - phase(p, .55, .765);
    mark.style.setProperty("--warm", heartPose * 100 + "%");
    mark.style.setProperty("--tile-radius", 61 * (1 - heartPose) + "%");
    tiles.forEach(({ tile, x, y, dx, dy }, i) => {
      const delay = (x + 5 - y) / 10;
      const appear = phase(p, .095 + delay * .06, heartStart - (1 - delay) * .055);
      const land = phase(p, heartEnd + delay * .035, .71 + delay * .065);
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
