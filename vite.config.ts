import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { createRouterPluginContext } from "@tanstack/router-plugin";
import { tanStackRouterCodeSplitter, tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { msw } from "msw/vite";
import { defineConfig, lazyPlugins } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

import { verifyRouteTree } from "./scripts/route-tree.ts";
import { parsePublicEnv } from "./src/shared/config/public-env.ts";

const generatedPaths = [
  ".agents/**",
  ".vite-hooks/_/**",
  "dist/**",
  "test-results/**",
  "playwright-report/**",
  "mocks/mockServiceWorker.js",
  "src/app/routeTree.gen.ts",
  "src/shared/api/generated/**",
];

export default defineConfig(({ command, isPreview }) => {
  const localDev = command === "serve" && !isPreview && !process.env.VITEST;
  return {
    define: {
      __LOCAL_DEV_SERVER__: localDev,
      "process.env.TSS_INLINE_CSS_ENABLED": "false",
      "import.meta.env.TSS_INLINE_CSS_ENABLED": "false",
    },
    build: {
      license: { fileName: "licenses.md" },
    },
    preview: {
      headers: {
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'none'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; worker-src 'none'",
      },
    },
    fmt: {
      ignorePatterns: generatedPaths,
      overrides: [{ files: [".rev-dep.config.jsonc"], options: { trailingComma: "none" } }],
    },
    lint: {
      ignorePatterns: generatedPaths,
      plugins: ["react", "typescript", "oxc", "jsx-a11y"],
      rules: {
        "react/exhaustive-deps": "error",
        "react/rules-of-hooks": "error",
        "react/error-boundaries": "error",
        "react/immutability": "error",
        "react/purity": "error",
        "react/set-state-in-effect": "error",
        "react/set-state-in-render": "error",
        "react/static-components": "error",
        "react/unsupported-syntax": "error",
        "react/use-memo": "error",
        "react/void-use-memo": "error",
        "vite-plus/prefer-vite-plus-imports": "error",
        "typescript/consistent-type-imports": [
          "error",
          { disallowTypeAnnotations: true, fixStyle: "inline-type-imports" },
        ],
      },
      options: { reportUnusedDisableDirectives: "error", typeAware: true, typeCheck: true },
      jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    },
    staged: {
      "*.{js,jsx,ts,tsx,json,css,md}": "vp fmt --check",
      "*.{js,jsx,ts,tsx}": "vp lint",
    },
    run: {
      cache: false,
      tasks: {
        quality: {
          dependsOn: [
            "format:check",
            "fsd:check",
            "deps:check",
            "lint",
            "api:check",
            "msw:check",
            "build",
          ],
          command: 'vp run test && node --test "scripts/*.test.ts"',
        },
      },
    },
    test: {
      env: { VITE_MOCK_MODE: "off", VITE_MOCK_SCENARIO: "success" },
      projects: [
        {
          test: {
            name: "node",
            environment: "node",
            env: { VITE_API_BASE_URL: "http://api.example.test" },
            include: ["src/**/__tests__/**/*.test.ts"],
          },
        },
        {
          plugins: [msw({ mode: "worker-only" })],
          test: {
            env: { VITE_API_BASE_URL: "" },
            include: ["src/**/__tests__/**/*.test.tsx"],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: "chromium", name: "browser" }],
            },
          },
        },
      ],
    },
    resolve: { tsconfigPaths: true },
    plugins: lazyPlugins(() => {
      if (isPreview) return [];
      const routeContext = createRouterPluginContext();
      return [
        ...(localDev
          ? [msw({ mode: "worker-only" }), tanstackRouter({ autoCodeSplitting: true })]
          : []),
        {
          name: "verify-production-inputs",
          apply: "build",
          async configResolved(config) {
            if (!config.isProduction) {
              throw new Error(
                "Production builds require NODE_ENV=production. Remove development overrides and rebuild.",
              );
            }
            parsePublicEnv(config.env, false);
            routeContext.routesByFile = await verifyRouteTree(config.root);
          },
        },
        ...(command === "build" ? [tanStackRouterCodeSplitter({}, routeContext)] : []),
        react(),
        babel({ presets: [reactCompilerPreset()] }),
        tailwindcss(),
      ];
    }),
  };
});
