import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { env } from "@/shared/config";

import { App } from "./App";
import "./styles.css";

export async function mountApplication(root: HTMLElement) {
  if (__LOCAL_DEV_SERVER__ && env.VITE_MOCK_MODE === "on") {
    const { startBrowserMocks } = await import("#browser-mocks");
    await startBrowserMocks();
  }

  createRoot(root, {
    onCaughtError(error, info) {
      if (__LOCAL_DEV_SERVER__ && import.meta.env.DEV)
        console.error("Uncaught application error", error, info.componentStack);
      else console.error("Uncaught application error");
    },
  }).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
