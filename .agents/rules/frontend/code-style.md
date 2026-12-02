# Frontend code style

- Use strict TypeScript and explicit type imports. Avoid `any` and unnecessary enums.
- Use native controls, real headings, labels, landmarks, visible focus and responsive layouts. Keep shared components where routes reuse them. Apply Tailwind utilities with the semantic colors in `src/app/styles.css`.
- React Compiler owns routine memoization. Add manual memoization only for a measured or API-required reason. Use effects to synchronize external systems.
- Validate untrusted API data through generated Zod schemas and validate form input before mutation.
- Use the [verification commands](../../../docs/initialization.md#commands).
- Follow the [testing guide](../../../docs/testing.md) for native browser interactions and retryable assertions.
