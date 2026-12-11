# Bulletproof React

React and Vite+ application shell with typed routes, Tailwind CSS, and a light, dark, or system theme. The default setup includes a sample API integration that runs locally with network mocks.

Use this repository as a starting point for downstream applications. Shell acceptance runs locally through the project CLI and covers the production build, browser behavior, accessibility regressions and asset budgets.

1. Use the Node.js and pnpm versions in `package.json` under `devEngines`.
2. Run `pnpm install --frozen-lockfile` from the project root.
3. Run `pnpm dev` and follow the local URL. Open **Sample records** to exercise the API example.

See [initialization](docs/initialization.md) for branding, commands, service setup and the minimal shell. See [testing](docs/testing.md) for pinned browsers and local acceptance, [architecture](docs/architecture.md) for ownership and [deployment](docs/deployment.md) for the static-host contract.

Coding agents start with [AGENTS.md](AGENTS.md) and use the [skill routing guide](docs/agent-skills.md#route-by-task) to choose guidance for each task.
