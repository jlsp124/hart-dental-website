// The target never moves. Each petal follows a slightly different arc in
// the open space above its label and returns along that arc on scroll-up.
export function petalGuides() {
  const guides = [...document.querySelectorAll<HTMLElement>('[data-petals="guide"]')].map(target => ({
    target,
    belowPhoto: !!target.closest(".split"),
    divider: target.parentElement?.classList.contains("directory"),
    pieces: [...target.querySelectorAll("i")],
    previous: -1
  }));

  function paint() {
    const height = innerHeight;
    const width = document.documentElement.clientWidth;
    const positions = guides.map(({ target }) => target.getBoundingClientRect());
    guides.forEach((guide, i) => {
      const { top, right } = positions[i];
      const rise = guide.divider ? Math.min(64, width * .04 + 10)
        : guide.belowPhoto && width <= 760 ? Math.min(26, height * .027)
        : Math.min(width <= 760 ? 51 : 140, width * .079 + 18, height * .19);
      const span = Math.min(420, width * .38, width - right - 28);
      const progress = Math.min(1, Math.max(0, (height + rise - top) / (height * .43 + rise)));
      if (progress === guide.previous) return;
      guide.previous = progress;
      guide.pieces.forEach((piece, index) => {
        if (progress === 0 || progress === 1) {
          piece.style.removeProperty("transform");
          return;
        }
        const t = Math.max(0, Math.min(1, progress * 1.36 - index * .18));
        const swing = Math.sin(Math.PI * t);
        const x = span * ((1 - t) ** 2 + swing * (1 - t) * .33);
        const y = -rise * (1 - t * t) * (.87 + index * .045);
        const angle = (index === 1 ? -1 : 1) * ((1 - t) * 145 + swing * 45);
        piece.style.transform = `translate(${x}px,${y}px) rotate(${angle}deg) scale(${1 + 1.35 * swing})`;
      });
    });
  }

  function reset() {
    guides.forEach(guide => {
      guide.previous = -1;
      guide.pieces.forEach(piece => piece.style.removeProperty("transform"));
    });
  }
  return { paint, reset };
}
