# Initialize an application

## Choose a starting configuration

The repository is API-ready. Install the [prerequisites](#prerequisites), run `pnpm install --frozen-lockfile` from the project root, and run `pnpm dev`. The sample demonstrates a Query-backed list, a sortable table and a validated rename form using local mocks. For a product without a service, derive the [minimal configuration](#derive-the-minimal-configuration).

## Prerequisites

Use the exact Node.js and pnpm versions in `package.json` under `devEngines`. The same pnpm commands work from any shell that can resolve those executables. Project tooling uses Node.js, TypeScript and package CLIs.

| Platform | Prerequisites and execution evidence                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows  | Playwright supports Windows 11 and newer. The shell was verified on Windows 11 x64.                                                                                                                    |
| Linux    | Use a [Playwright-supported distribution](https://playwright.dev/docs/intro#system-requirements) and install the browser system libraries. The shell was verified on Debian 12 x64. CI targets Ubuntu. |
| macOS    | Intended support on macOS 14 or later with matching runtime and browser binaries for the machine architecture. Native shell verification is pending.                                                   |

Install the pinned browser revisions as described in [testing](testing.md) before running the browser-based gates. Use `--with-deps` on Linux when the Playwright system libraries are missing.

## Set project identity

1. Set the package name in `package.json`. In `index.html`, set the initial title, `application-name` and description. Navigation, rename and startup recovery derive their title suffix from `application-name`.
2. Replace `public/favicon.svg`, including its accessible name. Update the home link in `src/app/layouts/AppShell.tsx`, the heading and introduction in `src/pages/home/ui/HomePage.tsx`, and the project names in `README.md` and `AGENTS.md`. Preserve upstream copyright and notices.
3. Set the same project-specific theme key in `public/startup.js`, `src/app/theme-provider.tsx`, `src/app/__tests__/theme-control.test.tsx` and `e2e/production.spec.ts`.
4. Update the expected brand and home heading in browser and application tests. Update the introduction assertion in `src/pages/home/__tests__/home-page.test.tsx`. The shared startup recovery uses generic copy. If you change it in `index.html`, update `e2e/support/startup-failure.ts` and the title checks in `e2e/production.spec.ts`.
5. Search the application, public assets, manifest, docs and tests for the original package name, brand, theme key and home heading. Run `pnpm format` and the [verification commands](#commands). Check the initial document and rendered titles, favicon, stored theme, and recovery link in the preview.

## Connect an API

1. Replace `openapi/sample-records.yaml` with the service team's OpenAPI file and point `orval.config.ts` at it. Run `pnpm api:gen` and inspect the output.
2. Replace the sample façade, page slices, routes, navigation and tests as a unit. Keep the Fetch adapter's status, content-type, runtime validation and cancellation rules. Update the allowed importers in `.rev-dep.config.jsonc` for the new façade and generator paths. Adapt the mocks to the new contract if they still serve development or tests.
3. Set the public environment described below. Test the real service with mocks off and test error, cancellation and malformed-response cases. Keep credentials on the service side.

| Public variable      | Values                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`  | Empty uses same-origin `/api`. An absolute HTTP(S) URL can include a service prefix. Use HTTPS in production. Credentials, queries, fragments and dot path segments are invalid. |
| `VITE_MOCK_MODE`     | `on` or `off`. Defaults to `on` on the local development server. Production always disables mocks.                                                                               |
| `VITE_MOCK_SCENARIO` | `success`, `empty`, `server-error`, `validation-error` or `retry-once`.                                                                                                          |

Use `.env.example` as the template. The demo accepts a local `?mock=<scenario>` override and keeps renames for the session. `VITE_*` values are public. See [deployment](deployment.md) for runtime hosting and worker lifecycle.

## Derive the minimal configuration

Apply these steps in a separate copy with its own installation. Copy the project sources, manifest, lockfile and configuration. Start without build output, caches, `.git` or `node_modules`. Keep the existing core unit and browser tests.

1. Remove `src/pages/records/`, `src/pages/record-detail/` and the three `src/app/routes/records*.tsx` modules. Remove the records link in `AppShell.tsx` and the CTA and now-unused Router import in `HomePage.tsx`.
2. Remove `src/shared/api/`, `src/shared/config/`, `src/shared/mocks/`, `src/shared/ui/LoadingState/`, `src/app/no-browser-mocks.ts`, `openapi/`, `mocks/`, `orval.config.ts`, `.env.example` and the MSW patch listed in `pnpm-workspace.yaml`. Keep the production asset guard and `src/shared/ui/ErrorState/`.
3. In `src/app/App.tsx`, remove the Query import, client and provider. Call `createAppRouter()` with no argument. In `src/app/router.tsx`, remove the Query import, context option and `createQueryClient` function. In `src/app/routes/__root.tsx`, replace `createRootRouteWithContext<{ queryClient: QueryClient }>()` with `createRootRoute` and remove the Query type import. In `mount-application.tsx`, remove the env import and mock-start branch and make the mount function synchronous. Remove the mount call's `await` from `main.tsx`. Keep the dynamic application import, recovery, React boundaries, theme and `__LOCAL_DEV_SERVER__` diagnostic guard.
4. Remove `src/app/__tests__/routes.test.tsx`, `src/test/`, `e2e/api-startup.spec.ts`, `e2e/mock-isolation.spec.ts`, `e2e/records.spec.ts`, `e2e/records-production.spec.ts`, `scripts/check-generated-api.ts`, `scripts/check-generated-api.test.ts` and `scripts/check-msw-worker.ts`. In the Playwright config, replace the three development server entries and their helper with one development server using `pnpm dev --host 127.0.0.1 --port 4175 --strictPort`, `url: baseURL` and `reuseExistingServer: false`. Keep the profile selection, production preview, browser projects and reporter settings. In `e2e/production.spec.ts`, set `javascriptGzip` to `100_000`, `stylesheetGzip` to `4_000` and `largestJavaScript` to `320_000`.
5. In `vite.config.ts`, remove the MSW and env parser imports, both worker plugin registrations, the `parsePublicEnv` call, test env overrides and generated worker/API ignore paths. Remove the Node Vitest project, whose tests belong to the API example. Keep the Chromium Vitest project, native Node tooling tests, production-mode guard, route verification and code splitting, React Compiler, Tailwind, lint and format. Remove `orval.config.ts` from `tsconfig.node.json`.
6. In `package.json`, delete the `#browser-mocks` import map and `msw` worker setting. Remove scripts with the `api:` and `msw:` prefixes, and their dependencies in the Vite+ `quality` task. Remove the Router/Query composition and all `@tanstack/react-table` and `@tanstack/table-core` skill IDs from `intent.skills`. Keep the Router core, search params, React bindings and plugin entries. Remove `@tanstack/react-query`, `@tanstack/react-form`, `@tanstack/react-table`, `zod`, `msw` and `orval` from direct dependencies. In `pnpm-workspace.yaml`, remove `msw: false`, the `patchedDependencies` block and the Table skill decision. Keep the release-age policy.
7. In `.rev-dep.config.jsonc`, remove the worker and browser mock dev entries, generated API unused-export exception, and both private API importer rules. Drop unused exceptions reported by the config linter. Keep the core detectors and route tree exception. In `.gitignore`, remove the API-generated-source comment and the `.env.example` exception. Remove the MSW, Orval, Zod, Query, Form and Table skill folders and their lock entries. Retain `feature-sliced-design`, `playwright-best-practices`, `pnpm`, `tanstack-router`, `vite` and `vitest`. Update `THIRD_PARTY_NOTICES.md` to cover the retained guides. Remove the service contract rules and API-specific references in `AGENTS.md` and the frontend rules. Update the README and the architecture, command, testing, deployment, dependency and skill docs for the core-only setup. Keep the startup assets, axe gate, pinned browser matrix and advisory gate.
8. Run `pnpm install --lockfile-only`, then `pnpm install --frozen-lockfile` in the derived project. Install the [Playwright browsers](testing.md). Run `pnpm route:gen` and inspect the root and home entries. Run `pnpm format`, `pnpm check`, `pnpm test:e2e` and `pnpm audit:check`.

The minimal shell has no application-defined public environment fields or API runtime. When adding a service later, introduce a schema for its public settings and apply it in the build and browser before issuing requests.

## Commands

| Command                                                            | Use                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| `pnpm dev`, `pnpm build`, `pnpm preview`                           | Start development, create a type-checked production build, or preview it |
| `pnpm format`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`  | Format and verify source                                                 |
| `pnpm fsd:check`, `pnpm deps:check`                                | Verify FSD boundaries and dependency governance                          |
| `pnpm route:gen`, `pnpm route:check`                               | Generate the route tree or verify it without writing                     |
| `pnpm api:gen`, `pnpm api:check`, `pnpm msw:gen`, `pnpm msw:check` | Generate or verify the API-ready client and worker                       |
| `pnpm check`, `pnpm audit:check`                                   | Run the combined quality gate and registry advisory check                |
| `pnpm prepare-vite-hooks`                                          | Opt in to the local pre-commit dispatcher                                |

Run `pnpm check` from the root after installing Chromium. See [testing](testing.md) for application, tooling and E2E commands and prerequisites. Run `pnpm route:gen` after route changes and review the generated diff. The build rejects stale route source or output before creating assets. Opt-in hooks use staged format and lint checks plus full TypeScript and Steiger.

## Editors

The project CLI is the sole verification interface. The VS Code workspace settings and extension recommendations are optional. Oxc reads `vite.config.ts` for formatting and linting. VS Code can use the workspace TypeScript 7.

Local verification is sufficient for shell acceptance. The [CI workflow](../.github/workflows/ci.yml) runs on pushes and pull requests. See [dependency maintenance](dependency-maintenance.md) for package updates, Rev-dep exploration and the MSW patch.
