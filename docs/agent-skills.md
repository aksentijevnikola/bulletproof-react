# Agent guidance

Start with [AGENTS.md](../AGENTS.md). [CLAUDE.md](../CLAUDE.md) points to the same instructions. Read the rules linked for the task, then use the table below to choose library guidance. Check examples against the installed package types and existing project code.

## Route by task

| When you work on                                                | Read                                                                                                                             |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Layer ownership, slice boundaries or structural changes         | [Architecture](architecture.md) and [Feature-Sliced Design](../.agents/skills/feature-sliced-design/SKILL.md)                    |
| Vite configuration, plugins, development server or build        | [Vite](../.agents/skills/vite/SKILL.md)                                                                                          |
| Dependency pins, package scripts, catalogs, patches or lockfile | [Dependency maintenance](dependency-maintenance.md) and [pnpm](../.agents/skills/pnpm/SKILL.md)                                  |
| Unit tests or Chromium component tests                          | [Testing](testing.md) and [Vitest](../.agents/skills/vitest/SKILL.md). Use this project's `vite-plus/test` imports.              |
| E2E, browser compatibility, accessibility or asset budgets      | [Testing](testing.md) and [Playwright Best Practices](../.agents/skills/playwright-best-practices/SKILL.md)                      |
| Network mocks, handlers or worker lifecycle                     | [Service contract rules](../.agents/rules/shared/api-contract.md) and [MSW](../.agents/skills/msw/SKILL.md)                      |
| OpenAPI changes, request or schema generation                   | [Service contract rules](../.agents/rules/shared/api-contract.md) and [Orval](../.agents/skills/orval/SKILL.md)                  |
| Schema parsing or runtime validation                            | [Zod](../.agents/skills/zod/SKILL.md)                                                                                            |
| Form state, submission or field validation                      | [TanStack Form](../.agents/skills/tanstack-form/SKILL.md). Check the current validation signatures in the installed types.       |
| Query keys, cache, mutations or invalidation                    | [TanStack Query](../.agents/skills/tanstack-query/SKILL.md)                                                                      |
| Route definitions, navigation, layouts or route params          | `@tanstack/router-core#router-core` and `@tanstack/react-router#react-router`                                                    |
| URL search params and validation                                | `@tanstack/router-core#router-core/search-params`. Use TanStack Router for URL search state.                                     |
| Query-backed route loaders and preloading                       | `@tanstack/router-core#router-core`, `@tanstack/react-router#compositions/router-query` and the relevant TanStack Query sections |
| Route generation, plugin configuration or code splitting        | `@tanstack/router-plugin#router-plugin` and the [route commands](initialization.md#commands)                                     |
| Table v9 setup, columns or rendering                            | `@tanstack/table-core#core` and `@tanstack/react-table#getting-started`                                                          |
| Table v9 sorting, subscriptions or controlled state             | `@tanstack/table-core#table-state` and `@tanstack/react-table#table-state`                                                       |

Use package guidance for current Router and Table work. The [vendored Router guide](../.agents/skills/tanstack-router/SKILL.md) is an offline overview. The [vendored Table guide](../.agents/skills/tanstack-table/SKILL.md) covers v8 and can help read legacy code. This project uses Table v9 with `useTable` and `FlexRender`. Follow the v9 guides when editing it.

## Package skills

[`package.json`](../package.json) lists the selected `package#skill` IDs under `intent.skills`. After a frozen install, read the matching `SKILL.md` in the installed package's `skills/` directory. Use the core package resolved by the React adapter when inspecting transitive skills. The guides travel with the installed packages. Their examples can target an earlier release, so check the installed types for exact APIs.

For read-only discovery, run `pnpm dlx @tanstack/intent@0.5.6 list --json`. To locate a selected guide, run `pnpm dlx @tanstack/intent@0.5.6 load '@tanstack/react-table#table-state' --path`. These commands are optional and can fetch the CLI on first use. The package allowlist covers the application guides and their selected core prerequisites. It keeps migration and other framework guides outside normal routing. [TanStack Intent CLI](https://tanstack.com/intent/latest/docs/cli/intent-list)

`pnpm permissions list` shows pnpm's separate build and skill-link decisions. The project declines automatic links from the Router, Router plugin and Table packages. Agents can read the installed guides directly. Review changes to both policies during dependency upgrades.

## Vendored skills

The API-ready checkout has twelve vendored guides in `.agents/skills`. [`skills-lock.json`](../skills-lock.json) records their upstream revisions and content hashes. Review changed files and lock entries together, including version compatibility and attribution in [Third-party notices](../THIRD_PARTY_NOTICES.md). Keep the upstream files intact so they can be verified against their recorded source.

Run `pnpm dlx skills@1.9.1 list --json` to check the local inventory. A `tracked` result means the guide appears in the skill lock. Use `git ls-files -- .agents/skills` to check which files Git tracks. For offline recovery, restore from the same project revision. To recover upstream copies, run `pnpm dlx skills@1.9.1 install --frozen-lockfile --dry-run` in a disposable copy first. The CLI is optional for application work.
