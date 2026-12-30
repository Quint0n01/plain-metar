import { expect, test, type Page } from "@playwright/test";

async function search(page: Page, text: string) {
  await page.goto("/");
  await page.getByLabel("Airport code").fill(text);
  await page.getByRole("button", { name: "Show weather" }).click();
}

test("finds an airport, also with small letters", async ({ page }) => {
  await search(page, "faor");

  await expect(page).toHaveURL("/FAOR");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Johannesburg",
  );
  await expect(
    page.getByText("Wind from the north-west (310°) at 9 knots"),
  ).toBeVisible();
});

test("explains what's wrong with a search", async ({ page }) => {
  await search(page, "Paris");

  await expect(page).toHaveURL("/");
  await expect(page.getByText(/^An airport code has three/)).toBeVisible();
});

test("an address with small letters goes to the right page", async ({
  page,
}) => {
  await page.goto("/engm");

  await expect(page).toHaveURL("/ENGM");
  await expect(
    page.getByText("-2 °C, with a dew point of -5 °C"),
  ).toBeVisible();
});

test("says so when there's no report", async ({ page }) => {
  await page.goto("/ZZZZ");

  await expect(
    page.getByRole("heading", { name: "No report found" }),
  ).toBeVisible();
});

test("says so when the weather service is broken", async ({ page }) => {
  await page.goto("/DOWN");

  await expect(
    page.getByText("The weather service doesn't answer."),
  ).toBeVisible();
});

test("finds an airport by its airline code", async ({ page }) => {
  await search(page, "jnb");

  await expect(page).toHaveURL("/FAOR");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Johannesburg",
  );
});

test("shows what's going to change apart from the weather now", async ({
  page,
}) => {
  await page.goto("/FAOR");

  const section = (name: string | RegExp) =>
    page
      .locator("section")
      .filter({ has: page.getByRole("heading", { level: 2, name }) });

  await expect(section("Now")).toContainText("Scattered clouds");
  await expect(section("Now")).not.toContainText("Thunderstorm");
  await expect(section(/^At times/)).toContainText("Thunderstorm with rain");
  await expect(section("Remarks")).toContainText("TEST");
});
