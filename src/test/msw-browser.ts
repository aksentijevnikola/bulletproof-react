import { setupWorker } from "msw/browser";
import { HttpNetworkFrame } from "msw/experimental";
import { afterAll, afterEach, beforeAll } from "vite-plus/test";

import { handlers, resetMockData } from "@/shared/mocks";

export const worker = setupWorker(...handlers);

beforeAll(async () => {
  await worker.start({
    quiet: true,
    onUnhandledFrame({ frame }) {
      if (!(frame instanceof HttpNetworkFrame)) return;
      const { origin, pathname } = new URL(frame.data.request.url);
      if (origin !== location.origin || pathname === "/api" || pathname.startsWith("/api/")) {
        throw new Error(`Unhandled browser test request: ${frame.data.request.method} ${pathname}`);
      }
    },
  });
});

afterEach(() => {
  worker.resetHandlers();
  resetMockData();
});

afterAll(() => worker.stop());
