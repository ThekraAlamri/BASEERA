import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("packaged extension popup applies, reads, and resets via Chromium API adapters", async ({
  page,
}) => {
  const archive = "dist/baseera-extension.zip";
  await page.route("**/__extension/**", async (route) => {
    const file = new URL(route.request().url()).pathname.split(
      "/__extension/",
    )[1];
    const types: Record<string, string> = {
      "popup.html": "text/html",
      "popup.js": "text/javascript",
      "popup.css": "text/css",
      "icons/baseera-32.png": "image/png",
    };
    if (!types[file]) {
      await route.abort();
      return;
    }
    await route.fulfill({
      contentType: types[file],
      body: execFileSync("unzip", ["-p", archive, file]),
    });
  });
  await page.addInitScript(() => {
    const calls: { type: string; value?: unknown }[] = [];
    Object.assign(window, {
      extensionCalls: calls,
      chrome: {
        tabs: {
          query: async () => [{ id: 1 }],
          sendMessage: async (_: number, message: { type: string }) => {
            calls.push({ type: message.type, value: message });
            return message.type === "read"
              ? { text: "Selected phrase", language: "en" }
              : { ok: true };
          },
        },
        scripting: {
          executeScript: async () => undefined,
          insertCSS: async () => calls.push({ type: "insertCSS" }),
          removeCSS: async () => calls.push({ type: "removeCSS" }),
        },
        storage: { local: { get: async () => ({}), set: async () => {} } },
        tts: {
          getVoices: async () => [{ lang: "en", voiceName: "Test voice" }],
          speak: async (
            text: string,
            settings: { onEvent: (event: { type: string }) => void },
          ) => {
            calls.push({ type: "speak", value: text });
            settings.onEvent({ type: "start" });
          },
          stop: () => calls.push({ type: "stop" }),
        },
      },
    });
  });
  await page.goto("./__extension/popup.html");
  await expect
    .poll(() =>
      page
        .locator("h1 img")
        .evaluate((node: HTMLImageElement) => node.naturalWidth),
    )
    .toBe(32);
  await page.getByLabel("Profile").selectOption("lowVision");
  await expect(page.getByLabel("Text size (%)")).toHaveValue("145");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Applied to this tab.");
  await page.getByRole("button", { name: "Read selection" }).click();
  await expect(page.getByRole("status")).toHaveText("Reading aloud.");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Stopped.");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByLabel("Text size (%)")).toHaveValue("100");
  await expect(page.getByRole("status")).toHaveText("Defaults restored.");
});
