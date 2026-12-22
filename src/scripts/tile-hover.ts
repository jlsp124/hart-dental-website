// The outer grid tile follows the scroll choreography. Its face can lift
// independently without changing either its hit area or the logo geometry.
export function trackTiles(mark: HTMLElement, enabled: () => boolean) {
  const host = mark.closest<HTMLElement>(".story-scenes") ?? mark;
  const tiles = [...mark.querySelectorAll("i")];
  function release() {
    if (!mark.classList.contains("tracking")) return;
    mark.classList.remove("tracking");
    for (const tile of tiles) {
      tile.classList.remove("lifted");
      tile.style.removeProperty("--lift");
    }
  }

  function follow(event: PointerEvent) {
    if (!enabled() || +getComputedStyle(mark).opacity < .8) return;
    // Read the actual positions together, including the tilted footer and
    // the heart where tiles extend far outside their final grid.
    const boxes = tiles.map(tile => tile.getBoundingClientRect());
    mark.classList.add("tracking");
    tiles.forEach((tile, i) => {
      const { left, top, width, height } = boxes[i];
      const unit = Math.max(width, height, 1);
      const x = (event.clientX - left - width / 2) / unit;
      const y = (event.clientY - top - height / 2) / unit;
      const t = Math.max(0, 1 - Math.hypot(x, y) / 2.05);
      const lift = t * t * (3 - 2 * t);
      tile.classList.toggle("lifted", lift > .14);
      if (!lift) {
        tile.style.removeProperty("--lift");
        return;
      }
      tile.style.setProperty("--lift",
        `translate3d(${-x * lift * 15}%,${-(25 + y * 19) * lift}%,${44 * lift}px) ` +
        `rotateX(${(y * 26 - 12) * lift}deg) rotateY(${-x * 26 * lift}deg) scale(${1 + .105 * lift})`);
    });
  }

  host.addEventListener("pointermove", follow);
  host.addEventListener("pointerdown", follow);
  host.addEventListener("pointerleave", release);
  host.addEventListener("pointercancel", release);
  host.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") release(); });
  window.addEventListener("scroll", release, { passive: true });
  window.addEventListener("resize", release);
  return release;
}
