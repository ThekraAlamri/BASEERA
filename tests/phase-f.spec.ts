import { expect, test } from "@playwright/test";
import { normalize } from "../packages/accessibility-core";

test("invalid stored palette types fall back without disrupting valid preferences", () => {
  const raw = JSON.parse('{"size":150,"palette":{"toString":123}}');
  expect(normalize(raw)).toMatchObject({ size: 150, palette: "default" });
});
test("scanner releases the audit document while keeping the actual report available", async ({
  page,
}) => {
  await page.goto("./#scanner");
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(
    page.getByRole("heading", { name: "Audit report" }),
  ).toBeVisible();
  await expect(page.locator("iframe.audit-frame")).toHaveAttribute(
    "srcdoc",
    "",
  );
  await expect(
    page.getByText(/Images must have alternative text/),
  ).toBeVisible();
});
