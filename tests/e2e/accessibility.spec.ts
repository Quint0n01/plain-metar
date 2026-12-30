import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  for (const path of ["/", "/FAOR", "/ZZZZ"]) {
    test(`${path} is accessible in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (path === "/FAOR") {
        await expect(page.getByText("Not decoded yet").first()).toBeVisible();
      }

      const { violations } = await new AxeBuilder({ page }).analyze();
      const problems = violations.flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id}: ${node.html}`),
      );
      expect(problems).toEqual([]);
    });
  }
}
