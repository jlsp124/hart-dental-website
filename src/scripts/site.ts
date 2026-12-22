const root = document.documentElement;
root.classList.remove("no-js", "preparing");
root.classList.add("js");

const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
const nav = document.querySelector<HTMLElement>("[data-nav]");
const mobileNav = window.matchMedia("(max-width: 1120px)");
const pageContent = [...document.querySelectorAll<HTMLElement>("main, .site-footer, .office-strip")];
let navScrollY = 0;

const closeNav = (restoreFocus = false) => {
  if (!toggle || !nav || toggle.getAttribute("aria-expanded") !== "true") return;
  toggle.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
  document.body.classList.remove("nav-open");
  document.body.style.removeProperty("--nav-scroll-offset");
  pageContent.forEach((element) => { element.inert = false; });
  window.scrollTo({ top: navScrollY, behavior: "instant" });
  if (restoreFocus) toggle.focus({ preventScroll: true });
};

toggle?.addEventListener("click", () => {
  if (!nav || !mobileNav.matches) return;
  if (toggle.getAttribute("aria-expanded") === "true") {
    closeNav(true);
    return;
  }
  fitMenu();
  navScrollY = window.scrollY;
  document.body.style.setProperty("--nav-scroll-offset", `-${navScrollY}px`);
  document.body.classList.add("nav-open");
  pageContent.forEach((element) => { element.inert = true; });
  toggle.setAttribute("aria-expanded", "true");
  nav.classList.add("is-open");
  nav.scrollTop = 0;
  nav.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
});

// Keep the drawer in place while the next document loads. Closing it on
// pagehide avoids a flash of the previous page and resets it for Back.
nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  if (link.origin !== location.origin || link.pathname === location.pathname) closeNav();
}));
mobileNav.addEventListener("change", () => { if (!mobileNav.matches) closeNav(); });
document.addEventListener("keydown", (event) => {
  if (!toggle || !nav || toggle.getAttribute("aria-expanded") !== "true") return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeNav(true);
  } else if (event.key === "Tab") {
    const links = [...nav.querySelectorAll<HTMLAnchorElement>("a[href]")];
    const last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === toggle && last) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      toggle.focus();
    }
  }
});

window.addEventListener("pagehide", () => closeNav());

import "./appointment";
import { fitMenu } from "./navigation";
import "./motion";
import "./service-petals";
