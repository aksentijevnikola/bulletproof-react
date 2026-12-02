import type { Page } from "@playwright/test";

export const productionURL = "http://127.0.0.1:4179";

export async function captureCspViolations(page: Page) {
  const violations: string[] = [];
  await page.exposeFunction("recordCspViolation", (directive: string) =>
    violations.push(directive),
  );
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      void Reflect.get(window, "recordCspViolation")(event.violatedDirective);
    });
  });
  return violations;
}
