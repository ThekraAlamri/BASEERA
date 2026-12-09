import { expect, test } from "@playwright/test";
import {
  normalize,
  tokens,
  validPalette,
  palettes,
} from "../packages/accessibility-core";

test("language and route changes preserve the unsaved draft; Save persists it", async ({
  page,
}) => {
  await page.goto("./#workspace");
  await page
    .getByLabel("Accessibility profile", { exact: true })
    .selectOption("reading");
  await page.getByRole("button", { name: "Increase text" }).click();
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "مساحة عمل",
  );
  const preview = page.locator(".preview-article").last();
  await expect(preview).toHaveCSS("font-size", "20.8px");
  await expect(preview).toHaveAttribute("data-view", "reading");
  await expect(preview).toHaveAttribute("data-palette", "calm");
  expect(
    await page.evaluate(() => localStorage.getItem("baseera.preferences")),
  ).toBeNull();
  await page.goto("./#lab");
  await expect(preview).toHaveCSS("font-size", "20.8px");
  await page.getByRole("button", { name: "حفظ", exact: true }).click();
  await page.reload();
  await expect(preview).toHaveCSS("font-size", "20.8px");
});

test("global dialog settings, focus restoration, keyboard shortcuts and editing isolation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("./#scanner");
  const editor = page.locator("#source");
  await editor.focus();
  await page.keyboard.press("Alt+Shift+A");
  const dialog = page.getByRole("dialog", { name: "Accessibility options" });
  await expect(dialog).toBeHidden();
  const launch = page.getByRole("button", { name: "Accessibility options" });
  await launch.focus();
  await page.keyboard.press("Alt+Shift+A");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Close", exact: true }),
  ).toBeFocused();
  await dialog.getByRole("button", { name: "Increase text" }).click();
  await dialog
    .getByLabel("Colors and contrast", { exact: true })
    .selectOption("darkContrast");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(launch).toBeFocused();
  await expect(page.getByRole("main")).toHaveCSS("font-size", "17.6px");
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-theme",
    "darkContrast",
  );
  await page.keyboard.press("Alt+Shift+ArrowUp");
  await expect(page.getByRole("main")).toHaveCSS("font-size", "19.2px");
  await page.goto("./#workspace");
  await expect(page.locator(".preview-article")).toHaveCSS(
    "font-size",
    "19.2px",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("custom palettes prevent low contrast and preserve a valid palette", async ({
  page,
}) => {
  expect(validPalette(["#fff", "x", "", ""])).toBe(false);
  expect(
    normalize({ customColors: ["#ffffff", "#ffffff", "#000000", "#ffffff"] })
      .customColors,
  ).toBeUndefined();
  const colors = ["#fffafa", "#121212", "#242424", "#f0f0f0"] as const;
  expect(tokens(normalize({ customColors: colors }))["--ba-bg"]).toBe(
    colors[0],
  );
  await page.goto("./#workspace");
  await page.getByText("Palette preview and custom colors").click();
  const editor = page.locator(".palette-tools");
  await editor.getByLabel("Text", { exact: true }).fill("#ffffff");
  await expect(
    editor.getByRole("button", { name: "Apply custom colors" }),
  ).toBeDisabled();
  await editor.getByLabel("Text", { exact: true }).fill("#000000");
  await expect(
    editor.getByRole("button", { name: "Apply custom colors" }),
  ).toBeEnabled();
  await editor.getByRole("button", { name: "Apply custom colors" }).click();
  await expect(page.locator(".preview-article")).toHaveCSS(
    "color",
    "rgb(0, 0, 0)",
  );
  await expect(
    editor.getByRole("button", { name: "Restore palette" }),
  ).toBeVisible();
  await editor.getByRole("button", { name: "Restore palette" }).click();
  await expect(page.locator(".preview-article")).toHaveCSS(
    "color",
    "rgb(24, 33, 59)",
  );
  expect(Object.values(palettes).every(validPalette)).toBe(true);
});

test("homepage comparison is independent and expanded controls operate the shared engine", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByText("More preview tools", { exact: true }).click();
  await page.getByRole("button", { name: "Compare original" }).click();
  const original = page.getByRole("article", { name: "Original preview" });
  const customized = page.getByRole("article", { name: "Customized preview" });
  await page.getByRole("button", { name: "Increase preview text" }).click();
  await expect(original).toHaveCSS("font-size", "16px");
  await expect(customized).toHaveCSS("font-size", "17.6px");
  await page.getByRole("button", { name: "Reading layout" }).click();
  await expect(customized).toHaveClass(/demo-reading/);
  await page.getByRole("button", { name: "Focus view" }).click();
  await expect(customized.locator("img")).toBeHidden();
  await expect(original.locator("img")).toBeVisible();
  await page.getByRole("button", { name: "Reset preview" }).click();
  await expect(original).toHaveCount(0);
  await expect(customized).toHaveCSS("font-size", "16px");
});

test("Arabic table confines horizontal scrolling and the paragraph guide works independently", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem("baseera.language", "ar");
    localStorage.setItem(
      "baseera.preferences",
      JSON.stringify({ size: 200, readingGuide: true }),
    );
  });
  await page.goto("./#lab");
  const custom = page.getByRole("article", { name: "المقال المخصص" });
  const region = custom.getByRole("region", {
    name: "جدول المحطات القابل للتمرير",
  });
  await expect(region).toHaveAttribute("tabindex", "0");
  await expect(
    region.getByRole("table", { name: "محطات مقترحة" }),
  ).toBeVisible();
  await expect(
    region.getByRole("rowheader", { name: "الكورنيش" }),
  ).toBeVisible();
  expect(
    await region.evaluate((node) => node.scrollWidth > node.clientWidth),
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  const next = custom.getByRole("button", { name: "الفقرة التالية" });
  await next.click();
  await expect(next).toBeFocused();
  await expect(custom.locator(".guided-paragraph")).toContainText(
    "الكورنيش مكشوف",
  );
  await expect(
    page
      .getByRole("article", { name: "المقال الأصلي" })
      .locator(".guided-paragraph"),
  ).toHaveCount(0);
});

test("Arabic speech follows locale, filters network voices and advances sentence progress", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("baseera.language", "ar");
    const bus = new EventTarget();
    let utterance: SpeechSynthesisUtterance;
    let chosen: string;
    Object.assign(bus, {
      getVoices: () => [
        {
          lang: "ar-SA",
          voiceURI: "remote",
          name: "Remote Arabic",
          localService: false,
        },
        {
          lang: "ar-OM",
          voiceURI: "local",
          name: "Local Arabic",
          localService: true,
        },
      ],
      cancel() {},
      speak(item: SpeechSynthesisUtterance) {
        utterance = item;
        chosen = item.voice?.voiceURI ?? "";
        item.onstart?.(new Event("start") as SpeechSynthesisEvent);
      },
    });
    Object.defineProperty(window, "speechSynthesis", { value: bus });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.assign(window, {
      chosenVoice: () => chosen,
      nextSentence: () =>
        utterance.onend?.(new Event("end") as SpeechSynthesisEvent),
    });
  });
  await page.goto("./#workspace");
  await expect(page.getByRole("option", { name: "Remote Arabic" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "اقرأ المعاينة" }).click();
  const progress = page.getByRole("progressbar", { name: "تقدّم قراءة الجمل" });
  await expect(progress).toHaveAttribute("value", "1");
  expect(
    await page.evaluate(() =>
      (window as unknown as { chosenVoice(): string }).chosenVoice(),
    ),
  ).toBe("local");
  expect(
    await page.evaluate(() => CSS.highlights.has("baseera-sentence")),
  ).toBe(true);
  await page.evaluate(() =>
    (window as unknown as { nextSentence(): void }).nextSentence(),
  );
  await expect(progress).toHaveAttribute("value", "2");
  await page.getByRole("button", { name: "إيقاف", exact: true }).click();
  await expect(progress).toHaveCount(0);
});

test("open widget and color tools pass selected mobile axe rules", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./#about");
  await page.getByRole("button", { name: "Accessibility options" }).click();
  const dialog = page.getByRole("dialog", { name: "Accessibility options" });
  await dialog.getByText("Palette preview and custom colors").click();
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () =>
    (
      await (
        window as typeof window & { axe: typeof import("axe-core") }
      ).axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
        rules: { "frame-tested": { enabled: false } },
      })
    ).violations.map((result) => [
      result.id,
      result.nodes.map((node) => node.target),
    ]),
  );
  expect(violations).toEqual([]);
});

test("adaptable routes and home comparison fit 320px at 200% in Arabic", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addInitScript(() => {
    localStorage.setItem("baseera.language", "ar");
    localStorage.setItem(
      "baseera.preferences",
      JSON.stringify({ size: 200, palette: "darkContrast" }),
    );
  });
  await page.goto("./#home");
  await page.getByText("المزيد من أدوات المعاينة", { exact: true }).click();
  await page.getByRole("button", { name: "قارن بالأصل" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await expect(
    page.getByRole("article", { name: "المعاينة المخصصة" }),
  ).toHaveCSS("font-size", "32px");
  for (const route of ["scanner", "extension", "developers", "about"]) {
    await page.goto(`./#${route}`);
    await expect(page.locator(`.page-${route}`)).toHaveCSS("font-size", "32px");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      route,
    ).toBe(320);
  }
});
