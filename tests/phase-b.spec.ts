import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

const sizes = [320, 375, 768, 1024, 1440, 1920];
const routes = [
  "home",
  "workspace",
  "lab",
  "scanner",
  "extension",
  "developers",
  "about",
];

test("mobile menu follows its trigger in natural keyboard order", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./#home");
  const header = page.getByRole("banner");
  const trigger = header.getByRole("button", {
    name: /^(Open|Close) navigation$/,
  });
  const nav = header.getByRole("navigation", { includeHidden: true });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    nav.getByRole("link", { name: "Home", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("main").getByRole("link", { name: "Try BASEERA" }),
  ).toBeFocused();
  await trigger.focus();
  await page.keyboard.press("Space");
  await nav.getByRole("link", { name: "Home", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(nav).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();
});

test("Arabic menu keeps direction, keyboard focus, and navigation after switching", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./#home");
  const header = page.getByRole("banner");
  await header.getByRole("button", { name: "Switch to Arabic" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await page.keyboard.press("Tab");
  await expect(
    header.getByRole("button", { name: "فتح التنقل" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    header.getByRole("link", { name: "الرئيسية", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    header.getByRole("link", { name: "أدوات الوصول", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#workspace$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(
    header.getByRole("navigation", { includeHidden: true }),
  ).toBeHidden();
});

test("branding is named, loads, and provides a system high-contrast mark", async ({
  page,
  request,
}) => {
  await page.goto("./");
  const brand = page
    .getByRole("banner")
    .getByRole("link", { name: /BASEERA.*Home/ });
  const mark = brand.locator("img");
  await expect(mark).toHaveAttribute("alt", "");
  await expect
    .poll(() => mark.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBeGreaterThan(0);
  const favicon = page.locator('link[rel="icon"]');
  expect(
    (
      await request.get(
        await favicon.evaluate((node: HTMLLinkElement) => node.href),
      )
    ).ok(),
  ).toBe(true);
  await page.emulateMedia({ forcedColors: "active" });
  await expect
    .poll(() => mark.evaluate((node: HTMLImageElement) => node.currentSrc))
    .toContain("high-contrast.svg");
});

for (const lang of ["en", "ar"]) {
  test(`all pages reflow at six widths in ${lang}`, async ({ page }) => {
    await page.addInitScript(
      (locale) => localStorage.setItem("baseera.language", locale),
      lang,
    );
    await page.goto("./");
    const header = page.getByRole("banner");
    const nav = header.getByRole("navigation", { includeHidden: true });
    const menu = header.getByRole("button", {
      name: lang === "en" ? "Open navigation" : "فتح التنقل",
    });
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        await page.goto(`./#${route}`);
        await expect(page.locator(`.page-${route}`)).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${lang} ${width}px ${route}`,
        ).toBeLessThanOrEqual(width);
      }
      if (width >= 1440) {
        await expect(nav).toBeVisible();
        await expect(menu).toBeHidden();
      } else {
        await expect(nav).toBeHidden();
        await expect(menu).toBeVisible();
      }
    }
  });

  test(`workspace and lab reflow at 200% text in ${lang}`, async ({ page }) => {
    await page.addInitScript((locale) => {
      localStorage.setItem("baseera.language", locale);
      localStorage.setItem(
        "baseera.preferences",
        JSON.stringify({ size: 200 }),
      );
    }, lang);
    await page.setViewportSize({ width: 320, height: 800 });
    for (const route of ["workspace", "lab"]) {
      await page.goto(`./#${route}`);
      await expect(page.locator(".preview-article").last()).toHaveCSS(
        "font-size",
        "32px",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320);
    }
  });
}

test("homepage keeps functional preview and all primary entry points", async ({
  page,
}) => {
  await page.goto("./");
  const main = page.getByRole("main");
  for (const route of [
    "workspace",
    "lab",
    "scanner",
    "extension",
    "developers",
  ]) {
    expect(
      await main.locator(`a[href="#${route}"]`).count(),
      route,
    ).toBeGreaterThan(0);
  }
  await main.getByRole("button", { name: "Focus view" }).click();
  await expect(main.locator(".demo-content img")).toBeHidden();
  await main.getByRole("button", { name: "Larger text" }).click();
  await expect(main.locator(".demo-content img")).toBeVisible();
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Accessibility statement" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Accessibility statement" }),
  ).toBeFocused();
});

test("production extension manifest refers to packaged PNGs at each declared size", () => {
  const archive = "dist/baseera-extension.zip";
  const manifest = JSON.parse(
    execFileSync("unzip", ["-p", archive, "manifest.json"], {
      encoding: "utf8",
    }),
  );
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.permissions).toEqual([
    "activeTab",
    "scripting",
    "storage",
    "tts",
  ]);
  expect(manifest.host_permissions).toBeUndefined();
  expect(Object.keys(manifest.icons)).toEqual(["16", "32", "48", "128"]);
  for (const [size, file] of Object.entries<string>(manifest.icons)) {
    const png = execFileSync("unzip", ["-p", archive, file]);
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      Number(size),
      Number(size),
    ]);
  }
  expect(manifest.action.default_icon).toEqual({
    16: manifest.icons[16],
    32: manifest.icons[32],
    48: manifest.icons[48],
  });
});

test("Arabic pages pass selected WCAG checks, including expanded mobile navigation", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("baseera.language", "ar"),
  );
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of routes) {
    await page.goto(`./#${route}`);
    await expect(page.locator(`.page-${route}`)).toBeVisible();
    const menu = page.getByRole("button", { name: "فتح التنقل" });
    await menu.click();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await page.evaluate(async () => {
      const result = await (
        window as typeof window & { axe: typeof import("axe-core") }
      ).axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
        rules: { "frame-tested": { enabled: false } },
      });
      return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
    });
    expect(violations, route).toEqual([]);
    await page.keyboard.press("Escape");
  }
});

test("design tokens support text, control and focus contrast with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const ratios = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const lightness = (token: string) => {
      const hex = style.getPropertyValue(token).trim();
      return [1, 3, 5].reduce((sum, offset, index) => {
        const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return (
          sum +
          [0.2126, 0.7152, 0.0722][index] *
            (value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4)
        );
      }, 0);
    };
    const contrast = (a: string, b: string) => {
      const [x, y] = [lightness(a), lightness(b)].sort((a, b) => b - a);
      return (x + 0.05) / (y + 0.05);
    };
    return [
      ["primary action", contrast("--surface", "--brand"), 4.5],
      ["muted text", contrast("--muted", "--canvas"), 4.5],
      ["lavender text", contrast("--brand-dark", "--soft"), 4.5],
      ["teal text", contrast("--teal", "--teal-soft"), 4.5],
      ["dark surface text", contrast("--on-dark-muted", "--ink"), 4.5],
      ["control boundary", contrast("--control-line", "--surface"), 3],
      ["light focus", contrast("--focus", "--canvas"), 3],
      ["dark focus", contrast("--focus-dark", "--ink"), 3],
    ] as const;
  });
  for (const [name, ratio, min] of ratios)
    expect(ratio, name).toBeGreaterThanOrEqual(min);
  const action = page
    .getByRole("main")
    .getByRole("link", { name: "Try BASEERA" });
  await expect(action).toHaveCSS("transition-duration", "0s");
  await action.focus();
  await expect(action).toHaveCSS("outline-style", "solid");
  await expect(action).toBeInViewport();
});
