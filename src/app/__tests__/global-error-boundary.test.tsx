import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { GlobalErrorBoundary } from "../App";

function BrokenRender(): never {
  throw new Error("Private render failure");
}

it("shows the application recovery action after a descendant render fails", async () => {
  const caught: unknown[] = [];
  await render(
    <GlobalErrorBoundary>
      <BrokenRender />
    </GlobalErrorBoundary>,
    {
      createRootOptions: {
        onCaughtError: (error) => {
          caught.push(error);
        },
      },
    },
  );
  await expect
    .element(page.getByRole("heading", { name: "The application could not continue" }))
    .toBeVisible();
  await expect.element(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  await expect.element(page.getByText("Private render failure")).not.toBeInTheDocument();
  expect(caught).toContainEqual(new Error("Private render failure"));
});
