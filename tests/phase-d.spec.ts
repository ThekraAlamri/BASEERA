import { expect, test } from "@playwright/test";
import {
  defaults,
  normalize,
  recommendExperience,
} from "../packages/accessibility-core";

test("adaptive recommendations are deterministic, preserve limits, and resolve conflicts", () => {
  const base = normalize({
    size: 180,
    word: 0.3,
    customColors: ["#fffafa", "#151515", "#222222", "#eeeeee"],
  });
  const forward = recommendExperience(
    [
      "spacing",
      "simple",
      "distractionFree",
      "distinguishableColors",
      "contrast",
      "largeText",
    ],
    base,
  );
  const reverse = recommendExperience(
    [
      "largeText",
      "contrast",
      "distinguishableColors",
      "distractionFree",
      "simple",
      "spacing",
    ],
    base,
  );
  expect(forward).toEqual(reverse);
  expect(forward.settings).toMatchObject({
    size: 180,
    word: 0.3,
    paragraph: 0.65,
    view: "focus",
    readingGuide: true,
    palette: "darkContrast",
  });
  expect(forward.settings.customColors).toBeUndefined();
  expect(
    recommendExperience(["distinguishableColors"], base).settings.palette,
  ).toBe("mono");
  expect(recommendExperience([], base).settings).toEqual(base);
  expect(recommendExperience(["listen", "keyboard"]).settings).toEqual(
    defaults,
  );
});

test("users can preview, adjust, apply, restore and manage a local custom profile", async ({
  page,
}) => {
  await page.goto("./#home");
  const start = page.getByRole("button", {
    name: "Personalize your experience",
  });
  await start.click();
  const dialog = page.getByRole("dialog", {
    name: "BASEERA Adaptive Experience Engine",
  });
  await expect(
    dialog.getByRole("heading", { name: "Choose your preferences" }),
  ).toBeFocused();
  await expect(dialog.getByRole("checkbox")).toHaveCount(9);
  for (const choice of [
    "I prefer larger text.",
    "I prefer stronger contrast.",
    "I prefer keyboard navigation.",
    "I prefer listening to content.",
  ])
    await dialog.getByRole("checkbox", { name: choice, exact: true }).check();
  await dialog.getByRole("button", { name: "Review recommendation" }).click();
  await expect(dialog.getByText(/140% to make it easier/)).toBeVisible();
  await dialog.getByRole("button", { name: "Open live preview" }).click();
  const article = dialog.getByRole("article", {
    name: "Recommended Muttrah preview",
  });
  await expect(article).toHaveCSS("font-size", "22.4px");
  await expect(article.getByRole("img")).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Read preview" }),
  ).toBeVisible();
  await expect(dialog.getByText("Alt+Shift+A", { exact: true })).toBeVisible();
  await dialog.getByRole("slider", { name: /Preview text size/ }).fill("160");
  await expect(article).toHaveCSS("font-size", "25.6px");
  await article.getByRole("button", { name: "Confirm choice" }).click();
  await expect(article.getByRole("status")).toContainText("Choice confirmed");
  await dialog.getByRole("button", { name: "Save custom profile" }).click();
  await expect(
    dialog.getByText("Custom profile saved on this browser."),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("baseera.preferences")),
  ).toBeNull();
  await dialog.getByRole("button", { name: "Apply to my experience" }).click();
  await expect(start).toBeFocused();
  await expect(
    page.getByRole("article", { name: "Customized preview" }),
  ).toHaveCSS("font-size", "25.6px");
  await start.click();
  await dialog
    .getByRole("button", { name: "Restore previous settings" })
    .click();
  await expect(
    page.getByRole("article", { name: "Customized preview" }),
  ).toHaveCSS("font-size", "16px");
  await page.reload();
  await start.click();
  await dialog.getByRole("button", { name: "Load saved profile" }).click();
  await expect(
    page.getByRole("article", { name: "Customized preview" }),
  ).toHaveCSS("font-size", "25.6px");
  await start.click();
  await dialog.getByRole("button", { name: "Remove saved profile" }).click();
  await expect(
    dialog.getByRole("button", { name: "Load saved profile" }),
  ).toHaveCount(0);
});

test("Arabic personalization stays optional and fits a narrow viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() =>
    localStorage.setItem("baseera.language", "ar"),
  );
  await page.goto("./#workspace");
  await page.getByRole("button", { name: "خصّص تجربتك" }).click();
  const dialog = page.getByRole("dialog", {
    name: "محرك بصيرة للتجربة الرقمية التكيفية",
  });
  await dialog.getByRole("checkbox", { name: "أفضّل نصًا أكبر." }).check();
  await dialog.getByRole("button", { name: "راجع التوصية" }).click();
  await dialog.getByRole("button", { name: "افتح المعاينة الحية" }).click();
  const preview = dialog.getByRole("article", {
    name: "معاينة مطرح الموصى بها",
  });
  await expect(preview).toHaveCSS("font-size", "22.4px");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () => {
    const axe = (window as typeof window & { axe: typeof import("axe-core") })
      .axe;
    const report = await axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
  });
  expect(violations).toEqual([]);
  await dialog.getByRole("button", { name: "تخطَّ التخصيص" }).click();
  await expect(page.locator(".preview-article")).toHaveCSS("font-size", "16px");
});

test("guided demo is optional, survives local navigation and opens real tools", async ({
  page,
}) => {
  await page.goto("./#home");
  await page.getByRole("button", { name: "Start guided demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Explore the challenge" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("button", { name: "Open personalization" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open personalization" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("link", { name: "Go to this tool" }).click();
  await expect(page).toHaveURL(/#workspace$/);
  await page.getByRole("button", { name: "Increase text" }).click();
  await expect(page.locator(".preview-article")).toHaveCSS(
    "font-size",
    "17.6px",
  );
  for (let i = 0; i < 5; i++)
    await page.getByRole("button", { name: "Next step" }).click();
  await expect(
    page.getByRole("heading", { name: "Run an accessibility scan" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Go to this tool" }).click();
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(
    page.getByRole("heading", { name: "Audit report" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit guided demo" }).click();
  await expect(page.getByRole("button", { name: "Next step" })).toHaveCount(0);
});
