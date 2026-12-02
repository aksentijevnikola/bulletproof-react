# Dependency maintenance

Use the Node.js and pnpm pins in `package.json`. CI and clean verification use `pnpm install --frozen-lockfile`. Review `package.json`, `pnpm-lock.yaml` and `pnpm-workspace.yaml` together when dependencies change. Align Vite+, its Vite core alias and the browser provider with bundled Vitest. Keep `playwright` and `@playwright/test` on the same exact version and install that version's browser binaries before testing. The TypeScript peer exception is limited to `tsconfck@3.1.6` and TypeScript 7. The install-script policy allows `esbuild` and disables the MSW script. Generate the MSW worker explicitly and review any pending package-provided skills independently.

Keep the direct Router generator pin aligned with the version requested by `@tanstack/router-plugin`. Before proposing Router, Orval or MSW updates, regenerate the owned artifacts, inspect the diff and run all parity checks. Verify package-provided skill changes with `pnpm permissions list` and the [skill inventory](agent-skills.md).

The exact `msw@3.0.8` patch handles denied `localStorage` access in the shipped ESM and IIFE cookie stores. On an MSW upgrade, install the unpatched candidate in a disposable copy and run the Chromium test named “mocked records remain available without browser storage.” Run the worker-registration and API isolation tests, `pnpm msw:check` and the full gates. Regenerate the worker when its installed bytes change. After the unpatched candidate passes, remove the exact patch entry and file together, reconcile the lockfile, and verify a frozen install. If the underlying defect persists, review a separately versioned patch before adopting that candidate.

## Maturity window

The lockfile and new resolutions use pnpm's strict 24-hour release-age policy for direct and transitive dependencies. Registry packages need publication times. Normal discovery uses `pnpm outdated`. Use `pnpm upgrade:interactive` for selected packages or `pnpm upgrade:latest` for a reviewed full update. The updater writes the manifest and lockfile and installs the chosen versions in one operation. `pnpm outdated:fresh` compares candidates inside the maturity window. `pnpm upgrade:latest:fresh` bypasses the window for one full update and requires explicit approval. A normal frozen install still rejects immature versions unless an exact exception was approved. Frozen installs depend on the registry or a valid pnpm verification cache. Keep the lockfile frozen in automation and investigate verification failures.

For a security fix inside the release-age window, prefer a reviewed exact `package@version` entry in `minimumReleaseAgeExclude`. Record the advisory, expected expiry, approver, and cleanup in the change review. Remove it after maturity. Pruning helps remove obsolete entries during resolution. The checked-in policy starts with no exceptions. Keep the package update focused and rerun the gates.

## Advisory gate

Run `pnpm audit:check` against the lockfile. CI runs the same read-only pnpm command on Ubuntu. It includes production, development and optional dependencies. Unresolved high and critical advisories fail the gate. The JSON severity totals report lower-severity findings for review. Run `pnpm audit --json --audit-level info` for their individual advisories. A registry or network error fails the gate and emits a pnpm error instead of advisory totals. Resolve connectivity and rerun it. Audit results reflect advisories available from the registry at the time of the scan.

Prefer upgrading, replacing or removing an affected package. An advisory exception requires maintainer approval for the exact GHSA with a written scope, evidence, owner and expiry. Remove the exception at expiry or when the fix lands. Use a checked-in explanation alongside any exact `audit.ignore` entry and treat expiry review as an owner responsibility. No ignores are configured. Do not run audit fixes automatically.

Run `pnpm check`, `pnpm test:e2e` and `pnpm audit:check` after dependency changes. Regenerate and review any derived outputs whose owning generator changed. [pnpm dependency resolution](https://pnpm.io/settings/dependency-resolution) and [pnpm audit](https://pnpm.io/cli/audit).

## Supported dependency upgrades

Maintainers initiate updates with the Vite+ commands above and review the resulting pnpm lockfile. The shell uses this workflow for dependency proposals. Keep GitHub Actions pinned to reviewed commit SHAs.

Review the exact patch and any policy exception alongside the dependency diff. Remove the TypeScript peer allowance when the Steiger graph supports TypeScript 7 without it and a frozen install, TypeScript and FSD checks pass. The Vite+ core still uses the deprecated Yuku split packages. Adopt a supported Vite+ release with the consolidated Yuku dependency when it passes the aligned toolchain gates.

## Dependency graph

`pnpm deps:check` runs the pinned Rev-dep CLI with telemetry off and config linting on. The same command runs within `pnpm check` in CI. Rev-dep owns import resolution, cycles, package usage, reachability, export usage, production dependency classification and private API imports. Steiger owns Feature-Sliced Design.

Production starts at the module loaded by `index.html`, `src/app/main.tsx`. Development roots include external runners and configurations, test entry points, the ambient Vite declaration, and the service worker and its browser bootstrap. The application TS config supplies `@/*` aliases. Package conditions resolve `#browser-mocks` to a dependency-free sentinel for the production graph. For development reachability, inspect the `development` condition separately. Rev-dep follows literal dynamic imports and generated route and API edges.

The config scopes unused-export ignores to generator-owned output. The package check reads Vite config and the Tailwind stylesheet for non-TypeScript package usage. Exact unused-package exceptions cover ambient types, the Vite compatibility package, the compiler preset and the Playwright provider and framework peers loaded through Vite+. Vendored agent skills contain independent test packages outside the shell graph. CLI dependencies are discovered from script binaries. The generated API rule permits generator internals and the operation façade. The raw Fetch adapter is restricted to the generator, the façade, the public error export and its contract test. Oxlint enforces ordinary type imports in first-party code. Rev-dep applies the private-module rules to resolved import edges.

For local investigation with telemetry disabled, use:

```sh
pnpm exec cross-env REV_DEP_TELEMETRY_OFF=true rev-dep node-modules unused --tsconfig-json tsconfig.app.json
pnpm exec cross-env REV_DEP_TELEMETRY_OFF=true rev-dep resolve --tsconfig-json tsconfig.app.json --entry-points src/app/main.tsx --module msw/browser
pnpm exec cross-env REV_DEP_TELEMETRY_OFF=true rev-dep config run --list-all-issues
```

Add `--condition-names development,import,default` to the resolve command to inspect the development graph. Exploratory commands infer roots and can include vendored projects. Use the configured check for acceptance. Review findings and edit sources explicitly. The gate uses neither autofix nor a findings snapshot. [Rev-dep configuration](https://rev-dep.com/docs/config-based-checks/config-file-structure) and [exploratory toolkit](https://rev-dep.com/docs/exploratory-toolkit/overview).
