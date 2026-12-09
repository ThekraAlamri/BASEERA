import { expect, test } from "@playwright/test";
import {
  defaults,
  normalize,
  palettes,
  tokens,
} from "../packages/accessibility-core";

test("core bounds settings and all palette pairs meet text contrast", () => {
  expect(
    normalize({ size: 999, letter: -5, palette: "invalid" as never }).size,
  ).toBe(200);
  expect(normalize({ line: Infinity }).line).toBe(defaults.line);
  expect(tokens(normalize({ size: 130 }))["--ba-size"]).toBe("130%");
  const luminance = (hex: string) =>
    [1, 3, 5].reduce((sum, position, index) => {
      const c = parseInt(hex.slice(position, position + 2), 16) / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][index] *
          (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
  const contrast = (a: string, b: string) => {
    const x = luminance(a),
      y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const [bg, ink, accent, soft] of Object.values(palettes)) {
    for (const surface of [bg, soft])
      for (const text of [ink, accent])
        expect(contrast(surface, text)).toBeGreaterThanOrEqual(4.5);
  }
});

test("landing preview, skip navigation and language switch", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Everyone Included.",
  );
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("button", { name: "Contrast", exact: true }).click();
  await expect(page.locator(".demo-content")).toHaveClass(/demo-contrast/);
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "تجربة تشمل الجميع",
  );
});

test("workspace saves settings, shortcuts work, text fits 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./#workspace");
  await page
    .getByLabel("Accessibility profile", { exact: true })
    .selectOption("lowVision");
  await expect(page.locator(".preview-article")).toHaveAttribute(
    "data-palette",
    "darkContrast",
  );
  for (let i = 0; i < 6; i++)
    await page.getByRole("button", { name: "Increase text" }).click();
  await expect(page.locator(".preview-article")).toHaveCSS("font-size", "32px");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.locator(".preview-article")).toHaveCSS("font-size", "32px");
  await page.getByRole("button", { name: "Shortcuts", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Shortcuts", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Alt+Shift+ArrowDown");
  await expect(page.locator(".preview-article")).toHaveCSS(
    "font-size",
    "30.4px",
  );
});

test("lab panels remain independent", async ({ page }) => {
  await page.goto("./#lab");
  const original = page.getByRole("article", { name: "Original article" });
  const modified = page.getByRole("article", { name: "Customized article" });
  await page.getByRole("button", { name: "Increase text" }).click();
  await expect(original).toHaveCSS("font-size", "16px");
  await expect(modified).toHaveCSS("font-size", "17.6px");
  await original.getByRole("button", { name: "Confirm choice" }).click();
  await expect(original.getByRole("status")).toContainText("Choice confirmed");
  await expect(modified.getByRole("status")).toBeEmpty();
});

test("scanner returns real axe issues and exports JSON", async ({ page }) => {
  await page.goto("./#scanner");
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(
    page.getByRole("heading", { name: "Audit report" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Images must have alternative text/),
  ).toBeVisible();
  await expect(page.getByText(/Form elements must have labels/)).toBeVisible();
  await expect(
    page.getByText(/Elements must meet minimum color contrast/),
  ).toBeVisible();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  expect((await pending).suggestedFilename()).toBe("baseera-audit.json");
});

test("SDK example applies and restores shared styling", async ({ page }) => {
  await page.goto("./sdk-example.html");
  await page.getByRole("button", { name: /Apply accessible palette/ }).click();
  await expect(page.locator("article")).toHaveCSS("font-size", "25.6px");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.locator("article")).toHaveCSS("font-size", "16px");
});

test("BASEERA pages pass selected automated accessibility checks", async ({
  page,
}) => {
  for (const route of [
    "#home",
    "#workspace",
    "#lab",
    "#scanner",
    "#extension",
    "#developers",
    "#about",
  ]) {
    await page.goto("./" + route);
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await page.evaluate(async () => {
      const axe = (window as typeof window & { axe: typeof import("axe-core") })
        .axe;
      const result = await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
        rules: { "frame-tested": { enabled: false } },
      });
      return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
    });
    expect(violations, route).toEqual([]);
  }
});

test("reader updates state on synthesis events and handles missing voices", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const events = new EventTarget();
    Object.assign(events, {
      getVoices: () => [
        { voiceURI: "test-en", name: "Test English", lang: "en-US" },
      ],
      cancel() {},
      pause() {},
      resume() {},
      speak(utterance: SpeechSynthesisUtterance) {
        utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
      },
    });
    Object.defineProperty(window, "speechSynthesis", { value: events });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
  await page.goto("./#workspace");
  const reader = page
    .locator(".control-section")
    .filter({ has: page.getByRole("heading", { name: "Voice reader" }) });
  await reader.getByRole("button", { name: "Read preview" }).click();
  await expect(reader.getByRole("status")).toHaveText("Reading aloud");
  await expect(reader.locator("mark")).not.toBeEmpty();
  await reader.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(reader.getByRole("status")).toHaveText("Paused");
  await reader.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(reader.getByRole("status")).toHaveText("Reading aloud");
  await reader.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(reader.getByRole("status")).toHaveText("Ready to read");
  await reader
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("ar");
  await reader.getByRole("button", { name: "Read preview" }).click();
  await expect(reader.getByRole("status")).toContainText(
    "No voice is available",
  );
});
