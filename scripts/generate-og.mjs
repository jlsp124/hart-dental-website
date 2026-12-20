// Build the social card from the site's own type, photography and logo.
// Run after a root-path build with the Playwright Chromium shell installed.
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = path.join(root, "dist");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    const file = path.join(dist, url.pathname === "/" ? "index.html" : url.pathname);
    if (url.hostname !== "hart.test" || !file.startsWith(dist + path.sep)) return route.abort();
    return route.fulfill({ path: file });
  });
  await page.goto("https://hart.test/");
  await page.addStyleTag({ content: `
    body > :not(main), main > :not(.home-hero), .hero-copy .actions, .welcome { display: none; }
    .home-hero { width: 1100px; height: 630px; padding: 0; }
    .hero-copy .wordmark { width: 240px; margin-bottom: 55px; }
    .hero-copy p { font-size: 28px; max-width: 13em; text-wrap: balance; margin-top: 38px; }
  ` });
  await page.evaluate(async () => {
    const intro = document.querySelector(".hero-copy");
    intro.prepend(document.querySelector(".wordmark"));
    intro.querySelector("p").textContent = "Family dental care in Prince George, BC";
    await document.fonts.ready;
    await Promise.all([...intro.closest("section").querySelectorAll("img")].map(image => image.decode()));
  });
  await page.screenshot({ path: path.join(root, "public", "og-hart-dental.jpg"), type: "jpeg", quality: 92 });
} finally {
  await browser.close();
}
