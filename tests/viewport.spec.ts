import { test, expect } from "@playwright/test";

test("the opening photo never slides back down as the headline scrolls up", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const positions = await page.locator(".team-story.playing").evaluate(async track => {
    const photo = track.querySelector(".panorama")!;
    const stage = track.querySelector(".story-stage")!;
    const start = track.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
    const result = [];
    for (let i = 0; i <= 12; i++) {
      window.scrollTo({ top: start * i / 12, behavior: "instant" });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      result.push(photo.getBoundingClientRect().top);
    }
    return result;
  });
  expect(positions[0] - positions[12]).toBeGreaterThan(30);
  expect(positions.every((y, i) => !i || y <= positions[i - 1] + 1)).toBe(true);
});

test("key sections fit below the header with the longest service list open", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const sizes = [page.viewportSize()!];
  if (info.project.name === "mobile-390") sizes.push({ width: 375, height: 667 });
  if (info.project.name === "desktop-1440") sizes.push({ width: 1280, height: 720 });
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const [path, sections] of [
      ["/", "#services, .visit-block, .patient-notes, .closing-cta"],
      ["/services", ".directory"],
      ["/our-team", ".dentists, .team-category"],
      ["/become-patient", ".intro-hero, .section-pad:has(.steps), .questions"],
      ["/contact-us", ".contact-details, #request"]
    ]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      if (path === "/") await page.locator(".care-group").nth(1).locator("summary").click();
      const heights = await page.locator(sections).evaluateAll(nodes => {
        const available = innerHeight - document.querySelector("header")!.getBoundingClientRect().height;
        return nodes.map(el => ({ name: el.className, excess: el.getBoundingClientRect().height - available }));
      });
      expect(heights.length).toBeGreaterThan(0);
      for (const {name, excess} of heights) {
        expect(excess, `${size.width}×${size.height} ${path} ${name}`).toBeLessThanOrEqual(1);
      }
    }
  }
});

test("the strip uses the clinic's weekday and links to hours and emergency care", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2025-04-14T01:00:00Z")); // Sunday evening in Prince George
  await page.goto("/");
  const hours = page.locator(".office-strip [data-hours]");
  await expect(hours).toContainText("Sun · Closed");
  await expect(hours).toHaveAttribute("href", /contact-us\/?#hours$/);
  await page.clock.setFixedTime(new Date("2025-04-14T16:00:00Z"));
  await page.reload();
  await expect(hours).toContainText("Mon · 9 am–5 pm");
  await expect(page.locator(".office-strip").getByRole("link", { name: "Dental emergencies" }))
    .toHaveAttribute("href", /services\/dental-emergencies-prince-george\/?$/);
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
  await expect(hours).not.toBeInViewport();
  await expect(page.locator("header")).toBeInViewport({ ratio: 1 });
});
