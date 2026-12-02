const mockScenarios = [
  "success",
  "empty",
  "server-error",
  "validation-error",
  "retry-once",
] as const;

function normalizeBaseUrl(value: unknown): string | undefined {
  if (value === undefined || value === "") return "";
  if (typeof value !== "string") return;

  const authority = /^https?:\/\/([^/]+)/i.exec(value)?.[1];
  if (
    authority &&
    !authority.includes("@") &&
    !/[\s\\?#]/u.test(value) &&
    !/\/(?:\.|%2e){1,2}(?=\/|$)/i.test(value) &&
    !Array.from(value).some((character) => character.charCodeAt(0) < 32)
  ) {
    try {
      return new URL(value).href.replace(/\/+$/, "");
    } catch {
      // Report an invalid public field without exposing its value.
    }
  }
}

export function parsePublicEnv(input: Record<string, unknown>, development: boolean) {
  const base = normalizeBaseUrl(input.VITE_API_BASE_URL);
  const mode =
    input.VITE_MOCK_MODE === undefined ? (development ? "on" : "off") : input.VITE_MOCK_MODE;
  const requestedScenario = input.VITE_MOCK_SCENARIO;
  const scenario =
    requestedScenario === undefined
      ? "success"
      : mockScenarios.find((item) => item === requestedScenario);
  const validMode = mode === "on" || mode === "off";

  if (base === undefined || !validMode || scenario === undefined) {
    const guidance = [];
    if (base === undefined)
      guidance.push(
        "VITE_API_BASE_URL: Use an absolute HTTP(S) URL without credentials, a query, a fragment, or dot path segments, or leave it empty.",
      );
    if (!validMode) guidance.push('VITE_MOCK_MODE: Use "on" or "off".');
    if (scenario === undefined)
      guidance.push(
        "VITE_MOCK_SCENARIO: Use success, empty, server-error, validation-error, or retry-once.",
      );
    throw new Error(`Invalid public environment. ${guidance.join(" ")}`);
  }

  return {
    VITE_API_BASE_URL: base,
    VITE_MOCK_MODE: development ? mode : ("off" as const),
    VITE_MOCK_SCENARIO: scenario,
  };
}
