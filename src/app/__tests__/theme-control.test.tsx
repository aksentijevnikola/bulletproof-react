import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { ThemeControl } from "../layouts/ThemeControl.tsx";
import { ThemeProvider } from "../theme-provider.tsx";

describe("theme control", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove("light", "dark");
  });

  it("selects and persists a light theme", async () => {
    await render(
      <ThemeProvider>
        <ThemeControl />
      </ThemeProvider>,
    );

    const control = page.getByRole("combobox", { name: "Theme" });
    await expect.element(control).toHaveValue("system");
    await control.selectOptions("light");

    await expect.element(control).toHaveValue("light");
    await expect.element(document.documentElement).toHaveClass("light");
    expect(localStorage.getItem("bulletproof-react-theme")).toBe("light");
  });

  it("uses the system theme when a stored preference is invalid", async () => {
    localStorage.setItem("bulletproof-react-theme", "unexpected");
    await render(
      <ThemeProvider>
        <ThemeControl />
      </ThemeProvider>,
    );
    await expect.element(page.getByRole("combobox", { name: "Theme" })).toHaveValue("system");
  });

  it("keeps the session usable when storage reads and writes throw", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    await render(
      <ThemeProvider>
        <ThemeControl />
      </ThemeProvider>,
    );

    const control = page.getByRole("combobox", { name: "Theme" });
    await control.selectOptions("light");
    await expect.element(document.documentElement).toHaveClass("light");
    await control.selectOptions("dark");

    await expect.element(control).toHaveValue("dark");
    await expect.element(document.documentElement).toHaveClass("dark");
  });

  it("pairs system-theme subscriptions with cleanup across Strict Mode and unmount", async () => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    vi.spyOn(window, "matchMedia").mockReturnValue(media);
    const subscribe = vi.spyOn(media, "addEventListener");
    const unsubscribe = vi.spyOn(media, "removeEventListener");
    const { unmount } = await render(
      <StrictMode>
        <ThemeProvider>
          <ThemeControl />
        </ThemeProvider>
      </StrictMode>,
    );

    expect(subscribe.mock.calls.length).toBeGreaterThan(1);
    await unmount();
    expect(unsubscribe.mock.calls).toEqual(subscribe.mock.calls);
  });
});
