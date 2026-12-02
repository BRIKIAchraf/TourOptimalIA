import { test, expect } from "./fixtures";
test("home leads to a clear decision, preserves the chosen solution and records approval", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await expect(
    nav.getByRole("link", { name: "Global Optimization", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".priority-item")).toHaveCount(3);
  await page
    .getByRole("link", { name: "Resolve this problem", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Understand the problem", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".guide-capacity")).toContainText("40 rooms");
  await expect(page.getByTestId("hotel-3d")).toHaveCount(0);
  await page
    .getByRole("button", { name: "See the solutions", exact: true })
    .click();
  await page
    .getByRole("button", { name: /Alternative Add an agency team/ })
    .click();
  await page
    .getByRole("button", { name: "View the action plan", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Authorize agency coverage",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "See the expected result", exact: true })
    .click();
  await expect(page.locator(".guide-result-heading")).toContainText("€6,550");
  await expect(page.locator(".guide-result-flow")).toContainText("0 rooms");
  await page
    .getByRole("link", { name: "Review for approval", exact: true })
    .click();
  await expect(page.locator(".approval-summary")).toContainText(
    "Add an agency team",
  );
  await expect(page.locator(".approval-summary")).toContainText("€6,550");
  await expect(
    page.getByRole("heading", {
      name: "Root cause & constraints",
      exact: true,
    }),
  ).not.toBeVisible();
  await page
    .getByText("Alternatives and decision details", { exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: "Add an agency team", exact: true }),
  ).toBeChecked();
  await page
    .getByText("Alternatives and decision details", { exact: true })
    .click();
  await page.getByText("Review the action plan", { exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Authorize agency coverage",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm decision", exact: true })
    .click();
  await expect(
    page.getByText("Decision recorded", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Hotel priorities", exact: true })
    .click();
  await expect(page.locator(".priority-item")).toHaveCount(2);
});
test("infeasible solutions cannot be approved and switching problems resets the journey", async ({
  page,
}) => {
  await page.goto("/decision-center/#CF-028");
  await page
    .getByRole("button", { name: "See the solutions", exact: true })
    .click();
  await page
    .getByRole("button", { name: /Infeasible Keep original plan/ })
    .click();
  await page
    .getByRole("button", { name: "View the action plan", exact: true })
    .click();
  await expect(
    page.getByText("Choose a feasible solution before requesting approval.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "See the expected result", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Review for approval", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".guide-result-flow")).toContainText("40 rooms");
  await page
    .getByRole("combobox", { name: "Problem", exact: true })
    .selectOption("CF-027");
  await expect(
    page.getByRole("heading", { name: "Understand the problem", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".guide-capacity")).toContainText("80 kW");
});
test("financial detail and advanced workspaces stay accessible on demand", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Financial details", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Department performance", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Back to priorities", exact: true })
    .click();
  await expect(page.locator(".priority-item")).toHaveCount(3);
  await page
    .getByRole("button", { name: "All workspaces", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Global Optimization", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Run demo optimization", exact: true }),
  ).toBeVisible();
});
test("French and Arabic journeys fit a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings/");
  await page.locator('html[data-hydrated="true"]').waitFor();
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("fr");
  await page.goto("/decision-center/#CF-028");
  await expect(
    page.getByRole("heading", { name: "Comprendre le problème", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Voir les solutions", exact: true })
    .click();
  await expect(page.locator(".guide-options")).toContainText("Recommandée");
  await page
    .getByRole("button", { name: "Voir le plan d’action", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Voir le résultat attendu", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Voir le résultat", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  await page.goto("/settings/");
  await page
    .getByRole("combobox", { name: "Langue", exact: true })
    .selectOption("ar");
  await page.goto("/decision-center/#CF-027");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { name: "فهم المشكلة", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});
test("optional 3D previews the selected plan without approving execution", async ({
  page,
}) => {
  await page.goto("/decision-center/#CF-028");
  await page
    .getByRole("button", { name: "Show the problem in 3D", exact: true })
    .click();
  await expect(page.getByTestId("hotel-3d")).toHaveAttribute(
    "data-state",
    /ready|unavailable/,
    { timeout: 20000 },
  );
  await expect(page.locator(".guide-map-preview")).toContainText("40 rooms");
  await page
    .getByRole("combobox", { name: "Action plan progress", exact: true })
    .selectOption("3");
  await expect(page.locator(".guide-map-preview")).toContainText("0 rooms");
  await expect(page.getByText("Pending", { exact: true })).toBeVisible();
});
