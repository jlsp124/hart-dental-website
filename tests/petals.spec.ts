import { test, expect } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "no-preference" } });

test("the Services menu is usable during the petal animation", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator("[data-nav]");
  const desktop = page.viewportSize()!.width > 1120;
  const opener = page.locator(desktop ? "[aria-controls=panel-services]" : "[data-nav-toggle]");
  const link = nav.getByRole("link", { name: desktop ? "All dental services" : "Services", exact: true });
  // Inspect the first frame, before any timers or animation promises can resolve.
  const firstFrame = await opener.evaluate((button, desktop) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error("Missing menu opener");
    button.click();
    button.click();
    button.click();
    const menu = document.querySelector<HTMLElement>(desktop ? "#panel-services" : "[data-nav]")!;
    const anchor = menu.querySelector<HTMLAnchorElement>(desktop ? ".text-link" : ".nav-direct")!;
    const rect = anchor.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    const drops = menu.getAnimations({subtree: true}).filter(a => a instanceof CSSAnimation && a.animationName === "petal-drop");
    return {
      ready: !menu.inert && anchor.contains(hit),
      count: drops.length,
      duration: Math.max(...drops.map(a => Number(a.effect!.getComputedTiming().endTime)))
    };
  }, desktop);
  expect(firstFrame.ready).toBe(true);
  expect(firstFrame.count).toBeGreaterThanOrEqual(9);
  expect(firstFrame.duration).toBeLessThan(300);
  await link.click();
  await expect(page).toHaveURL(/\/services\/?$/);
  await expect(page.locator(".directory > .petals")).toHaveCount(3);
  await expect(page.locator(".directory a")).toHaveCount(14);
  await page.emulateMedia({reducedMotion: "reduce"});
  await opener.click();
  expect(await nav.evaluate(node => node.getAnimations({subtree: true}).length)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("the tile directly under the pointer lifts immediately and resets", async ({ page }) => {
  await page.goto("/");
  const mark = page.locator(".kinetic-mark");
  await mark.evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}));
  await expect(mark).toHaveCSS("--gather", "0");
  const tiles = mark.locator("i");
  const move = async (index: number) => {
    const tile = tiles.nth(index);
    const box = (await tile.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    expect(await tile.evaluate(el => {
      const face = getComputedStyle(el, "::before");
      return face.transform !== "none" && face.transitionDuration === "0s" && !el.getAnimations().length;
    })).toBe(true);
  };
  await move(0);
  await move(31);
  await expect(tiles.first()).not.toHaveClass(/lifted/);
  await page.mouse.move(1, 1);
  await expect(mark.locator(".lifted")).toHaveCount(0);
});

test("a slow team photo shows a local loader without covering actions", async ({ page }) => {
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*hart-team-hero*", async route => {
    if (route.request().resourceType() === "image") await delayed;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const loader = page.locator(".photo-loader");
  try {
    await expect(loader).toBeVisible();
    await expect(loader.locator("i")).toHaveCount(32);
    await page.locator(".hero-copy .button").click({ trial: true });
  } finally {
    release();
  }
  await expect(loader).toHaveCount(0);
  await expect(page.locator(".panorama img")).toBeVisible();
});

test("low power uses one heart and keeps the page usable if the photo fails", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", {value: 2}));
  await page.route("**/*hart-team-hero*", route => route.abort());
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-lite/);
  await expect(page.locator(".photo-missing .photo-loader")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.locator("[data-story]").evaluate(el => {
    const stage = el.querySelector<HTMLElement>(".story-stage")!;
    const start = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    scrollTo({top: start + .41 * (el.getBoundingClientRect().height - stage.offsetHeight), behavior: "instant"});
  });
  await expect(page.locator(".heart-shape")).toHaveCSS("opacity", "1");
  await expect(page.locator(".story-mark")).toHaveCSS("opacity", "0");
  await expect(page.locator(".story-mark i[style*=transform], .waiting")).toHaveCount(0);
  const group = page.locator(".care-group").nth(1);
  await group.locator("summary").click();
  await expect(group.getByRole("link", { name: "Dental Implants" })).toBeVisible();
  await expect(page.locator(".care-card").nth(1)).toHaveAttribute("data-position", "0");
});

test("the petal trail lands beside the heading and can be reversed", async ({ page }) => {
  await page.goto("/");
  const petals = page.locator(".patient-notes .petals");
  const position = (fraction: number) => petals.evaluate((el, fraction) => {
    scrollTo({top: el.getBoundingClientRect().top + scrollY - innerHeight * fraction, behavior: "instant"});
  }, fraction);
  await position(.5);
  await expect(petals.locator("i[style*=transform]")).toHaveCount(0);
  await position(.9);
  await expect(petals.locator("i[style*=transform]")).toHaveCount(3);
  await page.emulateMedia({reducedMotion: "reduce"});
  await expect(page.locator(".petals i[style*=transform]")).toHaveCount(0);
});
