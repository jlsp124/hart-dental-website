import { test, expect } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "no-preference" } });

test("pausing finishes the nearest scene without moving the page", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const story = page.locator("[data-story]");
  const photo = story.locator(".panorama");
  const intro = story.locator(".team-intro .intro");
  const mark = story.locator(".story-mark");
  const seek = (fraction: number) => story.evaluate((track, fraction) => {
    const stage = track.querySelector<HTMLElement>(".story-stage")!;
    const start = track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    scrollTo({ top: start + fraction * (track.getBoundingClientRect().height - stage.offsetHeight), behavior: "instant" });
    return scrollY;
  }, fraction);
  for (const fraction of [.22, .72, .61, .12]) {
    const y = await seek(fraction);
    if (fraction === .72) {
      await expect(intro).toHaveCSS("opacity", "1");
      await expect(mark.locator("i").first()).toHaveCSS("transform", "none");
    } else if (fraction === .12) {
      await expect(photo).toHaveCSS("opacity", "1");
      await expect(mark).toHaveCSS("opacity", "0");
    } else {
      await expect(photo).toHaveCSS("opacity", "0");
      await expect(intro).toBeHidden();
      await expect(mark).toHaveCSS("--warm", "100%");
      await expect.poll(() => mark.locator("i").evaluateAll(tiles =>
        tiles.every(el => (el as HTMLElement).style.transform.includes("rotateY(0deg)"))
      )).toBe(true);
    }
    expect(await page.evaluate(() => scrollY)).toBe(y);
  }
  await seek(.65);
  await page.locator("#services").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator(".care-group").first()).toBeInViewport();
});

test("wheel scrolling slows down, reverses and yields to navigation and zoom", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Exercise fine pointer input once.");
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(400, 540);
  await page.mouse.wheel(0, 160);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(120);
  const positions = await page.evaluate(async () => {
    const wheel = (deltaY: number) => window.dispatchEvent(new WheelEvent("wheel", {deltaY, cancelable: true}));
    const frame = () => new Promise<number>(resolve => requestAnimationFrame(() => resolve(scrollY)));
    wheel(360);
    const first = await frame();
    const second = await frame();
    wheel(-100);
    const reverse = await frame();
    return { first, second, reverse };
  });
  expect(positions.first).toBeGreaterThan(120);
  expect(positions.second).toBeGreaterThan(positions.first);
  expect(positions.second).toBeLessThan(390);
  expect(positions.reverse).toBeLessThan(positions.second);
  await page.locator("[aria-controls=panel-services]").click();
  const panel = page.locator("#panel-services");
  await expect(panel).toBeVisible();
  const native = await panel.evaluate(el => {
    const send = (node: Element, options: WheelEventInit) => node.dispatchEvent(new WheelEvent("wheel", {
      cancelable: true, bubbles: true, deltaY: 120, ...options
    }));
    return [send(el, {}), send(document.body, { ctrlKey:true }), send(document.body, {deltaX: 200})];
  });
  expect(native).toEqual([true, true, true]);
  await page.keyboard.press("Escape");
  await page.emulateMedia({reducedMotion: "reduce"});
  await expect(page.locator("html")).toHaveClass(/motion-off/);
  expect(await page.evaluate(() => window.dispatchEvent(new WheelEvent("wheel", {deltaY: 120, cancelable:true})))).toBe(true);
});

test("the phone and menu controls highlight without changing their hit areas", async ({ page }, testInfo) => {
  await page.goto("/");
  const desktop = testInfo.project.name === "desktop-1440";
  const controls = desktop ? [".nav-phone", ".nav-trigger"] : [".mobile-call", ".nav-toggle"];
  const highlight = desktop ? "rgb(255, 238, 215)" : "rgb(255, 158, 52)";
  for (const selector of controls) {
    const control = page.locator(selector).first();
    const before = await control.boundingBox();
    if (testInfo.project.name === "mobile-390") {
      await page.keyboard.press("Tab");
      await control.focus();
    } else {
      await control.hover();
    }
    await expect(control).toHaveCSS("background-color", highlight);
    expect(await control.boundingBox()).toEqual(before);
  }
  const menu = page.locator(controls[1]).first();
  await menu.click();
  await page.mouse.move(1, 1);
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toHaveCSS("background-color", highlight);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveCSS("background-color", highlight);
});

for (const cores of [8, 2]) {
  test(`continuous trackpad input stays damped with ${cores} cores`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "Fine pointer input only.");
    await page.addInitScript(value => Object.defineProperty(navigator, "hardwareConcurrency", { value }), cores);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    if (cores === 2) await expect(page.locator("html")).toHaveClass(/motion-lite/);
    // One continuous 400px gesture, small enough to stay below the coasting limit.
    const consumed = await page.evaluate(() => [20, 50, 80, 100, 80, 50, 20].every(deltaY =>
      !window.dispatchEvent(new WheelEvent("wheel", { deltaY, cancelable: true }))
    ));
    expect(consumed).toBe(true);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(170);
    await page.waitForTimeout(180);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(181);
  });
}
