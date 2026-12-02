import { expect, type Page } from "@playwright/test";

export async function expectStartupFailure(page: Page) {
  const heading = page.getByRole("heading", { name: "The application could not start" });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.getByRole("link", { name: "Reload page" })).toBeVisible();
}
