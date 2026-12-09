import { expect, test } from "@playwright/test";
import {
  applyToTab,
  siteKey,
  siteOrigin,
  siteSettings,
} from "../apps/extension/session";
import { normalize } from "../packages/accessibility-core";

test("SDK restores host properties and priority after repeated apply and preserves later host writes", async ({
  page,
}) => {
  await page.goto("./sdk-example.html?lang=ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const apply = page.getByRole("button", { name: "طبّق لوحة وصول ونصًا أكبر" });
  await apply.click();
  await apply.click();
  const article = page.locator("article");
  await expect(article).toHaveCSS("font-size", "25.6px");
  await article.evaluate((el) => {
    el.style.setProperty("--ba-ink", "#493122");
    el.style.setProperty("margin-top", "36px");
  });
  await page.getByRole("button", { name: "استعد تنسيق الموقع" }).click();
  await expect(article).toHaveAttribute("data-baseera-view", "host");
  await expect(article).toHaveAttribute("data-host-configuration", "unchanged");
  await expect(article).toHaveClass("host-card");
  expect(
    await article.evaluate((el) => [
      el.style.getPropertyValue("--ba-size").trim(),
      el.style.getPropertyPriority("--ba-size"),
      el.style.getPropertyValue("--ba-bg").trim(),
      el.style.getPropertyValue("--ba-ink").trim(),
      el.style.marginTop,
    ]),
  ).toEqual(["100%", "important", "#f1f4ff", "#493122", "36px"]);
});

test("extension adapter restores previous document state after partial failure and scopes saved settings to origin", async () => {
  const previous = normalize({ size: 125 });
  let pageSettings = previous;
  let count = 1;
  let failOnce = true;
  const host = "https://example.com";
  const original = globalThis.chrome;
  Object.defineProperty(globalThis, "chrome", {
    configurable: true,
    value: {
      scripting: {
        executeScript: async () => [{ documentId: "current" }],
        removeCSS: async () => {
          count = 0;
        },
        insertCSS: async () => {
          count++;
        },
      },
      storage: {
        local: {
          get: async (key: string) =>
            key === siteKey(host)
              ? { [key]: { enabled: true, settings: previous } }
              : {},
        },
      },
      tabs: {
        sendMessage: async (
          _id: number,
          message: { type: string; value: typeof previous },
          options: { documentId: string },
        ) => {
          expect(options.documentId).toBe("current");
          if (message.type === "apply") {
            pageSettings = message.value;
            if (failOnce) {
              failOnce = false;
              return { ok: false };
            }
          }
          if (message.type === "reset") pageSettings = undefined!;
          return { ok: true, origin: host, settings: pageSettings };
        },
      },
    },
  });
  try {
    expect(siteOrigin("chrome://extensions/")).toBeUndefined();
    expect(siteOrigin(host + "/path")).toBe(host);
    expect(await siteSettings(host)).toEqual({
      enabled: true,
      settings: previous,
    });
    expect(await siteSettings("https://other.example")).toBeUndefined();
    await expect(
      applyToTab(1, host, normalize({ size: 150 })),
    ).rejects.toThrow();
    expect(pageSettings).toEqual(previous);
    expect(count).toBe(1);
    await applyToTab(1, host, normalize({ size: 150 }));
    await applyToTab(1, host, normalize({ size: 150 }));
    expect(count).toBe(1);
    await applyToTab(1, host);
    expect(count).toBe(0);
    expect(pageSettings).toBeUndefined();
  } finally {
    Object.defineProperty(globalThis, "chrome", {
      configurable: true,
      value: original,
    });
  }
});

test("scanner localizes actual results, preserves technical IDs and neutralizes supplied scripts", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("baseera.language", "ar"),
  );
  let probe = 0;
  await page.route("**/phase-e-isolation-probe", (route) => {
    probe++;
    return route.abort();
  });
  await page.goto("./#scanner");
  const source = page.getByRole("textbox", { name: "شيفرة HTML للفحص" });
  await source.fill(" ");
  await expect(page.getByRole("button", { name: "ابدأ الفحص" })).toBeDisabled();
  await source.fill(
    '<html lang="ar"><head><title>فحص</title></head><body><main><h1>مثال</h1><img src="/phase-e-isolation-probe"><script>fetch("/phase-e-isolation-probe")</script><p>محتوى',
  );
  await page.getByRole("button", { name: "ابدأ الفحص" }).click();
  await page.getByText("صورة بلا بديل نصي").click();
  await expect(page.getByText("image-alt", { exact: true })).toBeVisible();
  await expect(page.getByText(/أضف وصفًا ينقل معنى الصورة/)).toBeVisible();
  await expect(page.locator("iframe.audit-frame")).toHaveAttribute(
    "sandbox",
    "allow-scripts",
  );
  expect(probe).toBe(0);
  const next = page.waitForEvent("download");
  await page.getByRole("button", { name: "تصدير JSON" }).click();
  expect((await next).suggestedFilename()).toBe("baseera-audit.json");
  await source.fill(
    '<!doctype html><html lang="en"><head><title>Title</title></head><body><main><h1>Valid page</h1><p>Text</p></main></body></html>',
  );
  await expect(
    page.getByRole("heading", { name: "تقرير التدقيق" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "ابدأ الفحص" }).click();
  await expect(
    page.getByText("لم تكشف الفحوص المنفذة أي مخالفات."),
  ).toBeVisible();
});

test("scanner cancels a pending scan and source changes or navigation discard stale results", async ({
  page,
}) => {
  let release!: () => void;
  let markRequested!: () => void;
  const networkGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = new Promise<void>((resolve) => {
    markRequested = resolve;
  });
  await page.route(/\/audit-frame[.-]/, async (route) => {
    markRequested();
    await networkGate;
    await route.continue();
  });
  await page.goto("./#scanner");
  await page.getByRole("button", { name: "Run scan" }).click();
  await requested;
  await page.getByRole("button", { name: "Cancel scan" }).click();
  await expect(page.getByText("Scan cancelled.")).toBeVisible();
  await page.getByRole("button", { name: "Run scan" }).click();
  await page.locator("#source").fill("<main><h1>New source</h1></main>");
  await page.getByRole("button", { name: "Run scan" }).click();
  await page.goto("./#lab");
  await expect(page.locator("main.page-lab")).toBeVisible();
  release();
  await expect(page.getByRole("heading", { name: "Audit report" })).toHaveCount(
    0,
  );
  await page.goto("./#scanner");
  await expect(page.locator("main.page-scanner")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Audit report" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(
    page.getByRole("heading", { name: "Audit report" }),
  ).toBeVisible();
});

test("voice diagnostics show capability and use real event names without playing remote voices", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeUtterance extends EventTarget {}
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: FakeUtterance,
    });
    const bus = Object.assign(new EventTarget(), {
      current: undefined as EventTarget | undefined,
      getVoices: () => [
        {
          name: "Arabic local",
          lang: "ar-OM",
          localService: true,
          voiceURI: "ar",
        },
        {
          name: "English remote",
          lang: "en-US",
          localService: false,
          voiceURI: "remote",
        },
      ],
      speak(item: EventTarget) {
        this.current = item;
        item.dispatchEvent(new Event("start"));
      },
      pause() {
        this.current?.dispatchEvent(new Event("pause"));
      },
      resume() {
        this.current?.dispatchEvent(new Event("resume"));
      },
      cancel() {
        this.current = undefined;
      },
    });
    Object.defineProperty(window, "speechSynthesis", { value: bus });
  });
  await page.goto("./voice-diagnostics.html");
  await expect(page.getByText(/Speech synthesis available/)).toBeVisible();
  await expect(page.getByText(/English remote/)).toBeVisible();
  await expect(page.locator("#play")).toBeDisabled();
  await page.locator("#language").selectOption("ar");
  await page.locator("#play").click();
  await expect(page.locator("#events")).toContainText("start");
  await page.locator("#pause").click();
  await expect(page.locator("#events")).toContainText("pause");
  await page.locator("#resume").click();
  await expect(page.locator("#events")).toContainText("resume");
  await page.locator("#stop").click();
  await expect(page.locator("#events")).toContainText("stop requested");
});

test("malformed custom profiles stay inert and guided exit preserves the current draft", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("baseera.adaptive.profile", "{broken");
    localStorage.setItem("baseera.preferences", JSON.stringify({ size: 130 }));
  });
  await page.goto("./#home");
  await page
    .getByRole("button", { name: "Personalize your experience" })
    .click();
  await expect(
    page.getByRole("button", { name: "Load saved profile" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Start guided demo" }).click();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("button", { name: "Exit guided demo" }).click();
  await expect(page.locator(".demo-content")).toHaveCSS("font-size", "20.8px");
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("baseera.preferences") ?? "{}").size,
    ),
  ).toBe(130);
});
