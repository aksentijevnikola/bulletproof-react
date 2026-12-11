# Testing

The pinned Node.js and pnpm versions in `package.json` and the project CLI define the verification environment. Use the same commands on Windows, Linux and macOS with compatible browser prerequisites.

| Command                                         | Runs                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                     | All application tests in Vite+'s bundled Vitest                                                                           |
| `pnpm test --project node`                      | Node unit and transport contract tests                                                                                    |
| `pnpm test --project browser`                   | Headless Chromium component and route integration tests                                                                   |
| `pnpm exec vp test watch --project browser`     | Browser tests affected by edits. Use `--project node` for fast unit feedback or omit the filter for both projects.        |
| `node --test "scripts/*.test.ts"`               | Native Node tests for repository tooling                                                                                  |
| `pnpm check`                                    | Uncached format, lint, type, architecture, dependency, generation and build gates, then all application and tooling tests |
| `pnpm test:e2e`                                 | Playwright development and production profiles. Run `pnpm build` or `pnpm check` first.                                   |
| `pnpm test:e2e:dev`, `pnpm test:e2e:production` | One Playwright profile                                                                                                    |

Install the pinned Chromium with `pnpm exec playwright install chromium` before running Browser Mode or `pnpm check`. Add `--with-deps` on Linux when system libraries need installation. Use `pnpm exec playwright install chromium firefox webkit` to run the full Playwright matrix and add `--with-deps` on Linux when needed. The provider and E2E runner use the same Playwright pin and browser binaries. On Windows the CI workflow installs Chromium for the quality gate. On Ubuntu it installs all three engines and their system libraries before the gate, then runs the E2E matrix and registry audit.

## Application tests

- Put environment-independent `*.test.ts` files in a `__tests__` directory. Use Node Mode for pure logic and Fetch contracts. The MSW Node helper starts an empty server so transport tests declare each response and treat unhandled traffic as an error. Use `server.boundary()` for concurrent per-test overrides.
- Put React `*.test.tsx` files in a `__tests__` directory. Browser Mode runs in Chromium through the Vitest Playwright provider and reuses the application's Vite transforms, including React Compiler.
- Route tests use the same handlers as development, with a separate service worker lifecycle in `src/test/msw-browser.ts`. The Browser Mode Vite project serves the worker, and the helper resets handler overrides and fixture data after each test. Run tests that share browser fixture state sequentially within their file. Separate browser files are isolated. Use a controlled response to exercise request cancellation and overlapping reads and writes.
- Native ESM namespace exports are sealed in Browser Mode. Exercise real modules where practical. When a module mock is necessary, use the documented `vi.mock` behavior, including `{ spy: true }` for observing exports. Spying on mutable browser APIs remains supported.

### Browser Mode APIs

| API                                                           | Responsibility                                                                                                          |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `render` from `vitest-browser-react`                          | Mounts React into the browser document and exposes the render result. The renderer unmounts after each test.            |
| `page` from `vite-plus/test/browser`                          | Locates elements in the document. Chain locators to scope queries to a section, form or row.                            |
| Locator actions and `userEvent` from `vite-plus/test/browser` | Drive browser interactions. Await actions such as clicking, filling, tabbing and keyboard input.                        |
| `expect.element(locator)` from `vite-plus/test`               | Retries a browser-visible assertion against the locator until it passes or times out. Use ordinary `expect` for values. |

Await rendering and assertions. Query by role and accessible name or by label. Use test IDs when a stable semantic locator is unavailable. Assert the observable result and keep clicks, submissions and other side effects outside retrying assertions. Use a fresh provider or state fixture when a test needs one.

## Playwright

The E2E config uses distinct development and production origins. The development fixtures run three Vite servers on separate strict ports and use `--bypass-lock` so they can run together. Files named `production.spec.ts` or ending in `-production.spec.ts` target the built preview. Chromium runs the full suite, axe checks and the home asset budgets. Firefox and WebKit run the `@compat` cases for navigation, keyboard, theme, recovery and API-ready mock flows. Run `pnpm test:e2e --project=chromium` for Chromium alone. Browser Mode exercises individual React behaviors. E2E exercises the built or served application, including CSP and startup before React mounts.

[Vite+ test runner](https://viteplus.dev/guide/test), [Vitest Browser Mode](https://vitest.dev/guide/browser/), [React renderer](https://vitest.dev/api/browser/react), [module mocking](https://vitest.dev/guide/mocking/modules) and [MSW for Vite](https://mswjs.io/guides/integrations/vite).
