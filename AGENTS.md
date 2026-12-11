# Bulletproof React agent instructions

Work from this standalone repository root. Preserve unrelated changes. Explicit authorization is required to stage, commit, push, open a PR, discard work, or alter `.git`.

## Read for the work you are doing

- Frontend changes require [architecture rules](.agents/rules/frontend/architecture.md) and [code style](.agents/rules/frontend/code-style.md).
- API, OpenAPI, Orval and MSW work requires the [service contract rules](.agents/rules/shared/api-contract.md).
- Read [architecture](docs/architecture.md) for ownership, exceptions and extension points. For structural changes, use the installed [Feature-Sliced Design skill](.agents/skills/feature-sliced-design/SKILL.md) and its relevant references.
- Before editing library-specific code or configuration, use the matching guidance in [Agent skill routing](docs/agent-skills.md#route-by-task). Read the sections relevant to the work and follow the repository rules where examples differ.

## Work and verification

- [Initialization](docs/initialization.md) owns commands, onboarding, the public environment, real API setup and the minimal profile.
- [Dependency maintenance](docs/dependency-maintenance.md) owns Rev-dep, dependency upgrades and supply-chain policy. Use the pins and lockfile. Reserve release-age bypasses for explicitly approved work.
- [Testing](docs/testing.md) owns the Node, Chromium component, MSW and Playwright workflows. Install the pinned Chromium before running `pnpm check`.
- Keep project-owned executable tooling in TypeScript and use native CLIs where they cover the task.
- Generate route and API artifacts with their owning tools. Keep compiled output, caches and scratch fixtures out of the project distribution.
- Run `pnpm check` for acceptance and `pnpm test:e2e` for browser changes and after dependency upgrades. Browser checks enforce the accessibility and asset budgets. Follow the [deployment contract](docs/deployment.md) when changing startup, public variables or content security policy. Hooks are opt-in.
