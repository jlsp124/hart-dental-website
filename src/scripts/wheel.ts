// Dampen vertical mouse-wheel input only. Touch, keyboard, zoom, in-page
// links, form controls and independently scrolling menus stay native.
export function wheelMomentum() {
  const fine = matchMedia("(any-pointer: fine)");
  let enabled = false;
  let frame = 0;
  let position = 0;
  let target = 0;
  let lastTime = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function glide(time: number) {
    frame = 0;
    // Hand over immediately if a link, scrollbar or script moved the page.
    if (Math.abs(scrollY - position) > 1) return;
    const elapsed = Math.min(48, Math.max(1, time - lastTime));
    lastTime = time;
    position += (target - position) * (1 - Math.exp(-elapsed / 62));
    if (Math.abs(target - position) < 1) position = target;
    window.scrollTo({ top: position, behavior: "instant" });
    if (position !== target) frame = requestAnimationFrame(glide);
  }

  function wheel(event: WheelEvent) {
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || event.deltaMode === WheelEvent.DOM_DELTA_PAGE ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) || document.body.classList.contains("nav-open") ||
        (event.target instanceof Element && event.target.closest(
          ".nav-panel, input, select, textarea, [contenteditable], [role='dialog']"
        ))) {
      stop();
      return;
    }

    const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
    const limit = document.documentElement.scrollHeight - innerHeight;
    const y = scrollY;
    if ((delta < 0 && y <= 0) || (delta > 0 && y >= limit)) {
      stop();
      return;
    }

    event.preventDefault();
    if (!frame || Math.abs(y - position) > 1 || delta * (target - position) < 0) {
      // On reversal discard leftover momentum in the old direction.
      position = target = y;
      lastTime = performance.now() - 12;
    }
    // A burst can coast for at most half a screen after the last tick.
    const travel = Math.min(520, innerHeight * .5);
    const pending = Math.max(-travel, Math.min(travel, target - position + delta * .75));
    target = Math.min(limit, Math.max(0, position + pending));
    if (!frame) frame = requestAnimationFrame(glide);
  }

  function update() {
    stop();
    if (enabled && fine.matches) window.addEventListener("wheel", wheel, { passive: false });
    else window.removeEventListener("wheel", wheel);
  }
  fine.addEventListener("change", update);
  for (const type of ["pointerdown", "keydown", "focusin", "pagehide", "blur", "resize"]) {
    window.addEventListener(type, stop, { capture: true, passive: true });
  }
  return (on: boolean) => {
    enabled = on;
    update();
  };
}
