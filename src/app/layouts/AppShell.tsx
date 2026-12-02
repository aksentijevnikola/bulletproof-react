import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, type PropsWithChildren } from "react";

import { ThemeControl } from "./ThemeControl";

export function AppShell({ children }: PropsWithChildren) {
  const router = useRouter();
  const content = useRef<HTMLElement>(null);

  useEffect(() => {
    const main = content.current;
    if (!main) return;
    const appName = document
      .querySelector('meta[name="application-name"]')
      ?.getAttribute("content");

    function presentPage(focus: boolean) {
      const heading = main?.querySelector("h1");
      if (!heading?.textContent) return;
      const title = appName ? heading.textContent + " | " + appName : heading.textContent;
      if (document.title !== title) document.title = title;
      if (focus) heading.focus({ preventScroll: true });
    }

    presentPage(false);
    const observer = new MutationObserver(() => presentPage(false));
    observer.observe(main, { childList: true, characterData: true, subtree: true });
    const unsubscribe = router.subscribe(
      "onRendered",
      ({ fromLocation, pathChanged, toLocation }) => {
        presentPage(!!fromLocation && pathChanged && !toLocation.hash);
      },
    );
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        tabIndex={0}
        className="bg-background sr-only rounded underline focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/" activeOptions={{ exact: true }} className="text-lg font-bold tracking-tight">
            Bulletproof <span className="text-primary">React</span>
          </Link>
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-4 text-sm">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className="py-2 [&.active]:font-semibold [&.active]:underline"
            >
              Home
            </Link>
            <Link to="/records" className="py-2 [&.active]:font-semibold [&.active]:underline">
              Sample records
            </Link>
          </nav>
          <ThemeControl />
        </div>
      </header>
      <main
        id="main"
        ref={content}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
