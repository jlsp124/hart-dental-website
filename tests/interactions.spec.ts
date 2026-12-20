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
  await expect(page.locator(".shutters")).toBeHidden();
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
