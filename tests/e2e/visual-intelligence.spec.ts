import { test, expect } from "./fixtures";
test("links the capacity gap to a simulated financial result without recording an approval", async ({
  page,
}) => {
  await page.goto("/resource-graph/#CF-028");
  const workspace = page.getByRole("region", { name: "Decision impact flow" });
  await expect(
    workspace.getByRole("button", { name: /Capacity gap/ }),
  ).toContainText("40 rooms");
  await workspace
    .getByRole("button", { name: "Preview resolution", exact: true })
    .click();
  await expect(
    workspace.getByRole("button", { name: /Capacity gap/ }),
  ).toContainText("0 rooms");
  await expect(
    workspace.getByRole("button", { name: /Net financial impact/ }),
  ).toContainText("7,200");
  await workspace.getByRole("button", { name: /Net financial impact/ }).click();
  await workspace.getByRole("link", { name: "Open related workspace" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "ROI & Savings",
  );
  await page.goto("/resource-graph/#CF-028");
  await workspace
    .getByRole("combobox", { name: "Alternative resolution" })
    .selectOption("2");
  await expect(
    workspace.getByRole("button", { name: "Preview resolution" }),
  ).toBeDisabled();
  await expect(workspace.getByText("Pending", { exact: false })).toBeVisible();
});
test("keeps the selected 3D floor, room plan and inspector synchronized", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/digital-twin/?floor=3");
  await expect(
    page.getByRole("combobox", { name: "Floor", exact: true }),
  ).toHaveValue("3");
  const scene = page.getByTestId("hotel-3d");
  await expect(scene).toHaveAttribute("data-state", /ready|unavailable/, {
    timeout: 20000,
  });
  await page
    .getByRole("group", { name: "Select floor", exact: true })
    .getByRole("button", { name: /Floor 4/ })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Floor", exact: true }),
  ).toHaveValue("4");
  await expect(
    page.getByRole("heading", { name: "Room 401", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "2D", exact: true }).click();
  await expect(scene).toHaveCount(0);
  await page.getByRole("button", { name: /402 ·/ }).click();
  await expect(
    page.getByRole("heading", { name: "Room 402", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(scene).toHaveAttribute("data-state", /ready|unavailable/, {
    timeout: 20000,
  });
  expect(errors).toEqual([]);
});
