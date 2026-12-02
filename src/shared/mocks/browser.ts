import { setupWorker } from "msw/browser";
import { HttpNetworkFrame } from "msw/experimental";

import { getMockApiUrl, handlers } from "./handlers";

export async function startBrowserMocks() {
  const worker = setupWorker(...handlers);
  const api = getMockApiUrl();

  await worker.start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame({ frame }) {
      if (!(frame instanceof HttpNetworkFrame)) return;

      const { method, url } = frame.data.request;
      const { origin, pathname } = new URL(url);
      // Let the dev server handle document navigations and assets.
      if (
        origin === api.origin &&
        (pathname === api.pathname || pathname.startsWith(`${api.pathname}/`))
      ) {
        throw new Error(`Unhandled mock API request: ${method}`);
      }
    },
  });
}
