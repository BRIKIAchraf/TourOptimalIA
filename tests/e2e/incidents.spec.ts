import { test, expect } from "./fixtures";
test("explains a localized problem and previews each action without approving execution", async ({
  page,
}) => {
  await page.goto("/decision-center/#CF-028");
  await page
    .getByRole("button", { name: "Incident analysis", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Decision Center",
  );
  await expect(
    page.getByRole("heading", { name: "Cause and evidence" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Consequences without intervention" }),
  ).toBeVisible();
  const progress = page.getByRole("progressbar", {
    name: "Action plan progress",
  });
  await page
    .getByRole("button", { name: "Inspect affected room 103", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Inspect room", exact: true }),
  ).toHaveValue("103");
  await page
    .getByRole("button", { name: "Preview step 2", exact: true })
    .click();
  await expect(progress).toHaveAttribute("value", "2");
  await expect(page.locator(".scene-problem-label")).toContainText("20");
  await page
    .getByRole("button", { name: "Preview step 3", exact: true })
    .click();
  await expect(progress).toHaveAttribute("value", "3");
  await expect(page.locator(".incident-bottom .facts")).toContainText("€7,200");
  await expect(
    page.getByText("Decision status · Pending", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Review for approval", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Decision Approvals",
  );
  await expect(
    page.getByRole("button", { name: "Approve", exact: true }),
  ).toBeEnabled();
});
test("selects another solution and keeps infeasible plans from advancing", async ({
  page,
}) => {
  await page.goto("/decision-center/#CF-028");
  await page
    .getByRole("button", { name: "Incident analysis", exact: true })
    .click();
  await page
    .locator(".solution-choice")
    .filter({ hasText: "Add an agency team" })
    .click();
  await expect(page.locator(".incident-plan-heading")).toContainText(
    "Add an agency team",
  );
  await page
    .getByRole("button", { name: "Preview step 3", exact: true })
    .click();
  await expect(page.locator(".incident-bottom .facts")).toContainText("€6,550");
  await page
    .getByRole("link", { name: "Review for approval", exact: true })
    .click();
  await page
    .getByText("Alternatives and decision details", { exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: "Add an agency team", exact: true }),
  ).toBeChecked();
  await page.goto("/decision-center/#CF-028");
  await page
    .getByRole("button", { name: "Incident analysis", exact: true })
    .click();
  await page
    .locator(".solution-choice")
    .filter({ hasText: "Keep original plan" })
    .click();
  await expect(
    page.getByRole("button", { name: "Preview step 1", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("progressbar", { name: "Action plan progress" }),
  ).toHaveAttribute("value", "0");
  await page
    .getByRole("combobox", { name: "Problem", exact: true })
    .selectOption("CF-027");
  await expect(page.locator(".incident-zone")).toContainText(
    "Laundry and HVAC zones",
  );
  await expect(page.locator(".incident-plan-heading")).toContainText(
    "Shift laundry cycles",
  );
});
