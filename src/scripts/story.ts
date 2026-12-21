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
  const team = track.querySelector<HTMLElement>(".team-intro")!;
  const photo = track.querySelector<HTMLElement>(".panorama")!;
  const mark = track.querySelector<HTMLElement>(".story-mark")!;
  const header = document.querySelector<HTMLElement>("[data-header]")!;
  // One position for each of the 32 tiles. At the midpoint they form a
  // heart, then the same pieces travel into the practice's original mark.
  const heart = [".##..##.", "########", "########", ".######.", "..####..", "...##..."]
    .flatMap((line, row) => [...line].flatMap((cell, col) => cell === "#" ? [{ col, row }] : []));
  const tiles = [...mark.querySelectorAll("i")].map(tile => ({
    tile, x: +tile.style.getPropertyValue("--col"), y: +tile.style.getPropertyValue("--row"),
    dx: 0, dy: 0
  }));
  let pinned = false;
  let distance = 1;
  let top = 0;
  let size = 0;
  let step = 0;
  let previousTime = 0;
  let tick = 0;
  let gutter = 0;
  let previous = -1;

  function layout(enabled: boolean) {
    previous = -1;
    cancelAnimationFrame(tick);
    tick = 0;
    track.classList.remove("playing");
    mark.style.removeProperty("--warm");
    mark.style.removeProperty("--tile-radius");
    if (!enabled) {
      photo.style.removeProperty("clip-path");
      tiles.forEach(({ tile }) => tile.style.removeProperty("transform"));
      return;
    }
    const bar = header.offsetHeight;
    const available = innerHeight - bar;
    if (innerWidth > 760) track.classList.add("playing");
    pinned = track.classList.contains("playing") && stage.offsetHeight <= available;
    track.classList.toggle("playing", pinned);
    top = bar + (pinned ? (available - stage.offsetHeight) * .36 : 0);
    track.style.setProperty("--stage-top", top + "px");
    distance = Math.max(track.offsetHeight - stage.offsetHeight, 1);
    gutter = innerWidth <= 760 ? 2 : 5.65;
    const frame = scene.getBoundingClientRect();
    const box = mark.getBoundingClientRect();
    size = box.width;
    step = pinned ? Math.min(frame.height * .124, frame.width * .076) : size / 6;
    tiles.forEach((t, i) => {
      const { col, row } = heart[i];
      t.dx = (pinned ? frame.left + frame.width / 2 : box.left + size / 2) + (col - 3.5) * step - box.left - (t.x + .5) * size / 6;
      t.dy = (pinned ? frame.top + frame.height / 2 : box.top + size / 2) + (row - 2.5) * step - box.top - (t.y + .5) * size / 6;
    });
  }

  function paint() {
    const trackBox = track.getBoundingClientRect();
    if (trackBox.bottom < 0 || trackBox.top > innerHeight) return;
    const opening = phase(scrollY, 0, Math.max(160, scrollY + trackBox.top - top));
    const inset = gutter * (1 - opening);
    photo.style.clipPath = `inset(0 ${inset}% round ${(1 - opening) * 2.2}vw)`;
    // Keep compact or zoomed layouts in normal reading order.
    const target = pinned ? clamp((top - trackBox.top) / distance)
      : phase(mark.getBoundingClientRect().top, innerHeight * .85, innerHeight * .18) * phase(scrollY, 0, 170);
    // Blend small wheel steps. Anchor links and large jumps stay immediate.
    const now = performance.now();
    const elapsed = Math.max(0, Math.min(48, now - previousTime));
    const delta = target - previous;
    const p = previous < 0 || Math.abs(delta) > .4 || Math.abs(delta) < .0005
      ? target : previous + delta * (1 - Math.exp(-elapsed / 56));
    previousTime = now;
    if (p !== target && !tick) tick = requestAnimationFrame(() => {
      tick = 0;
      paint();
    });
    if (p === previous) return;
    previous = p;
    const heartPose = pinned ? 1 - phase(p, .53, .8)
      : phase(p, 0, .32) * (1 - phase(p, .62, 1));
    mark.style.setProperty("--warm", heartPose * 100 + "%");
    mark.style.setProperty("--tile-radius", 61 * (1 - heartPose) + "%");
    if (!pinned) {
      // Small windows show the same heartbeat in place below the photograph.
      const pulse = Math.sin(Math.PI * phase(p, .3, .62)) * .09;
      tiles.forEach(({ tile, x, dx, dy }, i) => {
        const tx = dx * heartPose + (heart[i].col - 3.5) * step * pulse;
        const ty = dy * heartPose + (heart[i].row - 2.5) * step * pulse;
        const flip = (x - 2.5) * 16 * Math.sin(heartPose * Math.PI);
        tile.style.transform = heartPose === 0 ? "" :
          `translate(${tx}px,${ty}px) rotateY(${flip}deg) scale(${1 + pulse})`;
      });
      return;
    }
    const copy = phase(p, .57, .87);
    const show = phase(p, .135, .285);
    stage.style.setProperty("--photo-opacity", String(1 - phase(p, .035, .27)));
    stage.style.setProperty("--mark-opacity", String(show));
    stage.style.setProperty("--copy-in", String(copy));
    team.classList.toggle("arrived", copy > 0);
    const pulse = Math.sin(Math.PI * phase(p, .33, .50)) * .085;
    tiles.forEach(({ tile, x, y, dx, dy }, i) => {
      const delay = (x + 5 - y) / 10;
      const appear = phase(p, .115 + delay * .075, .295 + delay * .07);
      const land = phase(p, .465 + delay * .07, .765 + delay * .13);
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
