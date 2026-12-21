// Size both menu types from the rendered header and the visible viewport,
// including when the browser toolbar or on-screen keyboard takes up space.
const header = document.querySelector<HTMLElement>("[data-header]")!;
function fitMenu() {
  const viewport = window.visualViewport;
  const height = Math.min(innerHeight, viewport?.height ?? innerHeight);
  header.style.setProperty("--visible-height", Math.floor(height) + "px");
  header.style.setProperty("--bar-height", Math.ceil(header.getBoundingClientRect().height) + "px");
  const focused = header.querySelector<HTMLElement>(".nav-panel.expanded a:focus, .primary-nav.is-open a:focus");
  if (focused) focused.scrollIntoView({ block: "nearest", behavior: "instant" });
}
fitMenu();
new ResizeObserver(fitMenu).observe(header);
window.visualViewport?.addEventListener("resize", fitMenu);
window.addEventListener("resize", fitMenu);

const triggers = [...document.querySelectorAll<HTMLButtonElement>(".nav-trigger")];
const panels = triggers.map((button) => document.getElementById(button.getAttribute("aria-controls")!)!);
let active = -1;

function collapse() {
  if (active < 0) return;
  const panel = panels[active];
  triggers[active].setAttribute("aria-expanded", "false");
  panel.inert = true;
  panel.classList.remove("expanded");
  // Keep the closing edge visible but take its links out of the tab order immediately.
  const hide = () => { if (panel.inert) panel.hidden = true; };
  Promise.allSettled(panel.getAnimations().map(animation => animation.finished)).then(hide);
  active = -1;
}

triggers.forEach((button, index) => {
  button.addEventListener("click", () => {
    const closing = index === active;
    collapse();
    if (closing) return;
    const panel = panels[index];
    active = index;
    button.setAttribute("aria-expanded", "true");
    fitMenu();
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.inert = false;
    // Establish the folded state in the same frame, including rapid reversals.
    void panel.offsetWidth;
    panel.classList.add("expanded");
  });
});

function outside(event: Event) {
  if (active !== -1 && event.target instanceof Node && !triggers[active].parentElement?.contains(event.target)) collapse();
}
document.addEventListener("pointerdown", outside);
document.addEventListener("focusin", outside);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && active !== -1) {
    triggers[active].focus();
    collapse();
  }
});
window.matchMedia("(max-width: 1120px)").addEventListener("change", collapse);
window.addEventListener("pagehide", collapse);
const images = [...document.querySelectorAll(".menu-images img")];
document.querySelectorAll<HTMLElement>("[data-photo]").forEach((group) => {
  const preview = () => images.forEach((image, index) => image.classList.toggle("active", String(index) === group.dataset.photo));
  group.addEventListener("pointerenter", preview);
  group.addEventListener("focusin", preview);
});
