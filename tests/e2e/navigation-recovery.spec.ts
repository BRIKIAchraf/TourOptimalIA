import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "./fixtures";
const chunks = join(process.cwd(), "out/_next/static/chunks");
const studio = readdirSync(chunks).find((name) => {
  if (!name.endsWith(".js")) return false;
  const code = readFileSync(join(chunks, name), "utf8");
  return (
    code.includes("Run demo optimization") &&
    code.includes("Model configuration") &&
    !code.includes("Executive Overview")
  );
});
if (!studio) throw Error("Optimization chunk not found in the static export");
test("shows a meaningful loading state while a workspace module is delayed", async ({
  page,
}) => {
  let release!: () => void, requested!: () => void;
  const hold = new Promise<void>((r) => {
      release = r;
    }),
    seen = new Promise<void>((r) => {
      requested = r;
    });
  await page.route("**/_next/static/chunks/" + studio, async (route) => {
    requested();
    await hold;
    await route.fallback();
  });
  await page.goto("/");
  await page.locator("html[data-hydrated=true]").waitFor();
  await page
    .getByRole("button", { name: "All workspaces", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Global Optimization", exact: true })
    .click();
  await seen;
  try {
    await expect(page.getByTestId("workspace-loading")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Global Optimization",
    );
  } finally {
    release();
  }
  await expect(
    page.getByRole("button", { name: "Run demo optimization" }),
  ).toBeVisible();
});
test("recovers a stale workspace chunk by reloading the current route once", async ({
  page,
}) => {
  let failed = false;
  await page.route("**/_next/static/chunks/" + studio, async (route) => {
    if (!failed) {
      failed = true;
      await route.fulfill({
        status: 404,
        contentType: "text/plain",
        body: "Retired deployment asset",
      });
      return;
    }
    await route.fallback();
  });
  await page.goto("/");
  await page.locator("html[data-hydrated=true]").waitFor();
  await page
    .getByRole("button", { name: "All workspaces", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Global Optimization", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Run demo optimization" }),
  ).toBeVisible({ timeout: 20000 });
  expect(failed).toBe(true);
  await expect(page).toHaveURL(/global-optimization/);
});
