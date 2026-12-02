import { expect, test } from "@playwright/test";

import { expectAccessible } from "./support/accessibility.ts";
import { expectStartupFailure } from "./support/startup-failure.ts";

for (const theme of ["light", "dark"] as const) {
  test("shell and not-found accessibility in " + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Build from a solid foundation" }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.goto("/missing");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expectAccessible(page);
  });
}

test("startup recovery accessibility", async ({ page }) => {
  await page.route("**/src/app/mount-application.tsx", (route) => route.abort());
  await page.goto("/");
  await expectStartupFailure(page);
  await expectAccessible(page);
});
