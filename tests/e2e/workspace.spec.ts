import { test, expect } from "./fixtures";
import { pages } from "../../src/lib/nav";
test("approves the 40-room conflict and records its audit trail", async ({
  page,
}) => {
  await page.goto("/conflict-resolution/#CF-028");
  await expect(
    page.getByText("40 rooms", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm decision" })
    .click();
  await expect(
    page.getByText("Decision recorded", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("Approved · General Manager")).toBeVisible();
  await page.goto("/audit-logs/");
  await expect(
    page.getByRole("cell", { name: "Approved", exact: true }),
  ).toBeVisible();
});
test("persists French and switches to Arabic RTL", async ({ page }) => {
  await page.goto("/settings/");
  await page.locator('html[data-hydrated="true"]').waitFor();
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("fr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Paramètres",
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page
    .getByRole("combobox", { name: "Langue", exact: true })
    .selectOption("ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("الإعدادات");
});
test("opens command palette and executes the finite model", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('html[data-hydrated="true"]').waitFor();
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", { name: "Search pages or decisions" })
    .fill("Global Optimization");
  await page
    .getByRole("button", { name: "Global Optimization", exact: true })
    .click();
  await page.getByRole("button", { name: "Run demo optimization" }).click();
  await expect(page.getByText("Optimal", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Selected plan" }),
  ).toBeVisible();
});
test("validates and stages a CSV without claiming a source connection", async ({
  page,
}) => {
  await page.goto("/data-integrations/");
  await page
    .getByRole("button", { name: "Inspect", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.getByText("No backend endpoint configured.")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Spreadsheet import" }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "departments.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("id,date,amount\nFO,2026-10-01,120\nHK,2026-10-01,70"),
  });
  await page.getByRole("button", { name: "Stage validated records" }).click();
  await expect(page.getByText("Records staged on this device.")).toBeVisible();
});
test("exports financials and compares a floor closure", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Export report" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await downloading).suggestedFilename()).toContain("executive");
  await page.goto("/scenario-simulator/");
  await page
    .getByRole("combobox", { name: "Scenario", exact: true })
    .selectOption("Winter closure");
  await expect(
    page.getByText(
      "Demand exceeds service capacity. Review staged arrivals or coverage.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save scenario" }).click();
  await expect(
    page.getByRole("button", { name: "Load scenario" }),
  ).toBeVisible();
});
test("all workspaces render on mobile without document overflow", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Hotel in 3D", exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Digital Twin");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(page.url() + ": " + e.message));
  for (const item of pages) {
    await page.goto("/" + (item.id ? item.id + "/" : ""));
    // Static HTML may appear before the lazy workspace JavaScript has hydrated.
    // Complete its requests before leaving the route or inspecting client errors.
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("workspace-loading")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      item.title,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      item.title,
    ).toBeTruthy();
  }
  expect(errors).toEqual([]);
});
