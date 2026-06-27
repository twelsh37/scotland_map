import { expect, test } from "@playwright/test";

test("loads the route map and opens a marker popup", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  await page.goto("/");

  await expect(page.getByRole("heading", { name: /Inverness to Shieldaig route photo map/i })).toBeVisible();
  await expect(page.locator(".route-map")).toBeVisible();

  await page.locator(".route-photo-marker").first().click();
  await expect(page.getByText("Loch Luichart").last()).toBeVisible();
  await expect(page.getByText(/A loch view on the westbound road/i)).toBeVisible();

  await expect(page.locator(".route-photo-marker-stack")).toHaveCount(4);
  await page.locator(".leaflet-marker-icon", { has: page.locator(".route-photo-marker-stack") }).first().click({ force: true });
  await expect(page.locator(".route-photo-marker-stack")).toHaveCount(0);
  await expect(page.locator(".route-photo-marker")).toHaveCount(22);
  await expect(page.locator('.leaflet-marker-icon[title="Loch Torridon"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Loch Torridon Shore"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Loch Torridon Hills"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Cairngorms View"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Stob Dearg"]')).toHaveCount(1);
  await expect(
    page.locator('.leaflet-marker-icon[title="Glen Coe Approach to Buachaille Etive Mor"]'),
  ).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="River Brann West"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="River Brann East"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Truck and Loch Tulla View"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Loch Tulla View"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Tummel Bridge"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Tummel Bridge East"]')).toHaveCount(1);
  await expect(page.locator('.leaflet-marker-icon[title="Tummel Bridge Stone"]')).toHaveCount(1);

  expect(consoleErrors).toEqual([]);
});
