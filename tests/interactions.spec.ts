import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("desktop menus pair links with photos and close cleanly", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Desktop panels only.");
  await page.goto("/");
  const nav = page.locator("[data-nav]");
  const services = nav.getByRole("button", { name: "Services", exact: true });
  const practice = nav.getByRole("button", { name: "Our practice" });
  const panel = nav.locator("#panel-services");
  await services.focus();
  await page.keyboard.press("Enter");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".menu-group a")).toHaveCount(14);
  await page.keyboard.press("Tab");
  await expect(panel.locator(".menu-group a").first()).toBeFocused();
  await panel.getByRole("link", { name: "Dental implants" }).focus();
  await expect(panel.locator("img").nth(1)).toHaveClass(/active/);
  for (const img of await panel.locator("img").all()) {
    await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.keyboard.press("Escape");
  await expect(services).toBeFocused();
  await expect(panel).toBeHidden();
  await services.click();
  await practice.click();
  await expect(panel).toBeHidden();
  await expect(nav.getByRole("link", { name: "Meet the team" })).toBeVisible();
  await expect.poll(() => nav.locator(".practice-menu img").evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.mouse.click(15, 890);
  await expect(practice).toHaveAttribute("aria-expanded", "false");
  await services.click();
  await expect(panel).toBeVisible();
  await panel.getByRole("link", { name: "Dental Emergencies" }).click();
  await expect(page).toHaveURL(/dental-emergencies-prince-george\/?$/);
  await expect(page.locator("#service a").first()).toHaveAttribute("href", "tel:+12509625351");
});

test("service stack, reviews and questions respond to visitors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("link", { name: "Our services", exact: true }).click();
  const groups = page.locator(".care-group");
  await groups.nth(1).locator("summary").click();
  await expect(groups.first()).not.toHaveAttribute("open", "");
  await expect(page.locator(".care-card").nth(1)).toHaveAttribute("data-position", "0");
  await expect(groups.nth(1).getByRole("link", { name: "Dental Implants" })).toBeVisible();
  const notes = page.locator("[data-notes]");
  await notes.getByRole("button", { name: "Next review" }).click();
  await expect(notes.locator("blockquote:visible")).toContainText("considerate");
  await notes.getByRole("button", { name: "Previous review" }).click();
  await expect(notes.locator("blockquote:visible")).toContainText("warm and welcoming");
  await page.getByRole("link", { name: "What to expect" }).click();
  await expect(page).toHaveURL(/become-patient\/?$/);
  const first = page.locator("#questions details").first();
  await first.locator("summary").click();
  await expect(first.locator("p")).toBeVisible();
  await expect(first.locator("p")).toContainText("250-962-5351");
  expect(errors).toEqual([]);
});

test("motion follows system settings and explicit tab overrides", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveClass(/motion-off/);
  await expect(page.locator(".team-story")).not.toHaveClass(/playing/);
  await expect(page.locator(".team-intro .intro")).toBeVisible();
  await page.getByRole("button", { name: "Motion on" }).click();
  await expect(html).toHaveClass(/motion-on/);
  await page.getByRole("contentinfo").getByRole("link", { name: "New patients" }).click();
  await expect(page).toHaveURL(/become-patient\/?$/);
  await page.waitForLoadState("load");
  await expect(html).toHaveClass(/motion-on/);
  expect(await page.evaluate(() => sessionStorage.getItem("hart-dental:motion"))).toBe("motion-on");
  await page.getByRole("button", { name: "Motion off" }).click();
  await expect(html).toHaveClass(/motion-off/);
  expect(await page.evaluate(() => sessionStorage.getItem("hart-dental:motion"))).toBeNull();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(html).toHaveClass(/motion-on/);
});

test("booking link opens the form below the header and respects email preference", async ({ page }) => {
  await page.goto("/");
  await page.locator(".hero-copy .button").click();
  await expect(page).toHaveURL(/contact-us\/?#request/);
  await expect(page.locator("#request h2")).toBeInViewport();
  await expect.poll(() => page.evaluate(() => document.querySelector("#request h2")!.getBoundingClientRect().top >= document.querySelector("header")!.getBoundingClientRect().bottom)).toBe(true);
  await page.locator("[name=contactPreference]").selectOption("email");
  await expect(page.locator("input[name=email]")).toHaveJSProperty("required", true);
  await page.locator("[name=contactPreference]").selectOption("phone");
  await expect(page.locator("input[name=email]")).toHaveJSProperty("required", false);
});

test("new patient and treatment information is accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const url of ["/become-patient", "/services/dental-emergencies-prince-george"]) {
    await page.goto(url);
    await page.locator("#questions summary").first().click();
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map(item => item.id), url).toEqual([]);
  }
});

test("home uses the real team photograph and both marks match the original tiles", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".panorama img")).toHaveAttribute("src", /hart-team-hero/);
  await expect(page.getByText(/accepting new patients/i)).toHaveCount(0);
  const marks = page.locator("[data-mark]");
  await expect(marks).toHaveCount(2);
  for (const mark of await marks.all()) {
    const result = await mark.evaluate(node => {
      const layout = Array(36).fill(".");
      const corners: Record<string, string> = {};
      for (const tile of node.querySelectorAll("i")) {
        const slot = 6 * Number(tile.style.getPropertyValue("--row")) + Number(tile.style.getPropertyValue("--col"));
        layout[slot] = tile.classList.contains("amber") ? "o" : "g";
        const style = getComputedStyle(tile);
        const radii = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
        const round = radii.map((value, index) => parseFloat(value) ? ["nw","ne","se","sw"][index] : "").join("");
        if (round) corners[slot] = round;
      }
      return { layout: layout.join("").match(/.{6}/g), corners };
    });
    expect(result.layout).toEqual(["gggooo", "g.go.o", "ggoooo", "oooogg", "o.og.g", "oooggg"]);
    expect(result.corners).toEqual({ 2: "ne", 3: "nw", 12: "sw", 17: "se", 18: "nw", 23: "ne", 32: "se", 33: "sw" });
  }
  await page.goto("/our-team");
  await expect(page.locator(".dentists h2")).toHaveText(["Dr. Jas Pahal", "Dr. Logan Ozcan", "Dr. Mandy"]);
  await expect(page.locator(".monogram")).toHaveText(["LO", "M"]);
  await expect(page.getByAltText("Portrait of Mandy, hygienist")).toHaveCount(1);
});

test("short windows keep the menu in view and hovering never rewraps service text", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "Exercise desktop hover and resized windows once.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const nav = page.locator("[data-nav]");
  await expect(nav.locator(".nav-trigger .roll-line, .nav-links > a .roll-line")).toHaveCount(4);
  for (const name of ["services", "practice"]) {
    const panel = nav.locator("#panel-" + name);
    await nav.locator("[aria-controls=panel-" + name + "]").click();
    for (const [width, height] of [[1121,455], [1440,515], [1920,640], [1280,315]]) {
      await page.setViewportSize({width, height});
      await expect.poll(() => panel.evaluate(node => Math.ceil(node.getBoundingClientRect().bottom))).toBeLessThanOrEqual(height);
      const last = panel.locator("a").last();
      await last.focus();
      await expect(last).toBeInViewport({ratio: .98});
      if (height >= 455) expect(await panel.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    }
    await page.keyboard.press("Escape");
  }
  await page.goto("/services");
  for (const width of [781, 900, 1080, 1160]) {
    await page.setViewportSize({width, height: 840});
    const link = page.locator(".directory").getByRole("link", { name: /periodontics/i });
    await page.mouse.move(0, 0);
    await link.scrollIntoViewIfNeeded();
    const before = await link.locator("small").boundingBox();
    await link.hover();
    await expect(link).toHaveCSS("color", "rgb(168, 71, 8)");
    const after = await link.locator("small").boundingBox();
    expect(after?.width).toBe(before?.width);
    expect(after?.height).toBe(before?.height);
  }
});

test("the heart gets its own viewport and reversing restores the photograph", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const track = page.locator("[data-story]");
  await expect(track).toHaveClass(/playing/);
  const seek = (progress: number) => track.evaluate((el, progress) => {
    const stage = el.querySelector<HTMLElement>(".story-stage")!;
    const start = el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
    scrollTo({top: start + progress * (el.getBoundingClientRect().height - stage.offsetHeight), behavior: "instant"});
  }, progress);
  await seek(.41);
  await expect(page.locator(".story-mark")).toHaveCSS("opacity", "1");
  await expect(page.locator(".panorama")).toHaveCSS("opacity", "0");
  await expect(page.locator(".story-mark")).toHaveCSS("--warm", "100%");
  await expect(page.locator(".team-intro .intro")).toBeHidden();
  await expect(page.locator(".hero-copy")).not.toBeInViewport();
  await expect(page.locator(".shortcuts")).not.toBeInViewport();
  await expect(page.locator("#services")).not.toBeInViewport();
  const center = await page.locator(".story-mark i").evaluateAll(tiles => {
    const boxes = tiles.map(tile => tile.getBoundingClientRect());
    const x = Math.min(...boxes.map(b => b.left)) + Math.max(...boxes.map(b => b.right));
    const y = Math.min(...boxes.map(b => b.top)) + Math.max(...boxes.map(b => b.bottom));
    return Math.max(Math.abs(x - innerWidth), Math.abs(y - innerHeight - document.querySelector("header")!.offsetHeight)) / 2;
  });
  expect(center).toBeLessThan(3);
  await seek(.98);
  await expect(page.locator(".team-intro .intro")).toHaveCSS("opacity", "1");
  await expect(page.locator(".story-mark i").first()).toHaveCSS("transform", "none");
  await page.evaluate(() => scrollTo({top: 0, behavior: "instant"}));
  await expect(page.locator(".panorama")).toHaveCSS("opacity", "1");
  await expect(page.locator(".story-mark")).toHaveCSS("opacity", "0");
});
