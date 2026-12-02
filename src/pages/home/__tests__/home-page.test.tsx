import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { HomePage } from "../index.ts";

describe("home page", () => {
  it("introduces a reusable application shell without product terminology", async () => {
    const root = createRootRoute();
    const home = createRoute({ getParentRoute: () => root, path: "/", component: HomePage });
    const router = createRouter({
      routeTree: root.addChildren([home]),
      history: createMemoryHistory(),
    });
    await render(<RouterProvider router={router} />);

    await expect
      .element(page.getByRole("heading", { name: "Build from a solid foundation" }))
      .toBeVisible();
    await expect.element(page.getByText(/typed routes and tested defaults/)).toBeVisible();
  });
});
