# Agent guidance

Start with [AGENTS.md](../AGENTS.md). [CLAUDE.md](../CLAUDE.md) delegates to it. The frontend rules cover App, Pages and Shared code. The service contract rules cover the browser API, mock and generated-code boundary. Read the rules linked for the task, then the relevant architecture and library guidance.

## Vendored skills

The canonical checkout provides the ten vendored skills below. `skills-lock.json` records the upstream Git commits or local source and the content hash. The two local TanStack guides come from this repository. Use the installed package types and linked upstream documentation to confirm examples, especially Form's current validation APIs.

| Skill folders                         | Use                                                                                          |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `feature-sliced-design`               | Layer ownership and public API boundaries                                                    |
| `vite`, `pnpm`                        | Toolchain configuration, lockfile and install policy                                         |
| `vitest`, `playwright-best-practices` | Vitest and Playwright tests. Use [testing](testing.md) for the project's Browser Mode setup. |
| `msw`, `orval`, `zod`                 | Network mocks, client generation and boundary validation                                     |
| `tanstack-form`, `tanstack-query`     | Form ownership, cache keys, loading and mutations                                            |

Run `pnpm dlx skills@1.9.1 list --json` to list the project skills. Every retained skill should show `tracked`. Restore from the same project revision for an offline copy. To recover an upstream-vendored folder from its recorded commit, use `pnpm dlx skills@1.9.1 install --frozen-lockfile --dry-run` in a disposable checkout, then remove `--dry-run` and verify the result. Copy a missing local guide from the project source revision. Review each changed skill and lock entry before adopting updates. Normal application development uses the vendored copies and needs no skill CLI or service connection.

Use TanStack Router for search parameters.

## Package skills

Use `pnpm permissions list` to inspect pnpm build and skill decisions. The project declines automatic links from the Router, Router plugin and Table packages. This keeps the checked-in skill directory reproducible. Review new requests individually.

For read-only discovery, run `pnpm dlx @tanstack/intent@0.5.6 list --json`. The canonical manifest selects five documents from Router, Router/Query integration, the Router plugin and Table v9. The minimal configuration retains the React Router bindings and the Router plugin documents. Migration guidance stays outside that catalog. These documents travel with the pinned packages. Check the package version and the skill's own metadata when applying it. Open the selected `SKILL.md` under the installed package for offline use. Use [TanStack Intent list](https://tanstack.com/intent/latest/docs/cli/intent-list) for the catalog options.
