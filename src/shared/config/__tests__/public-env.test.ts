import { describe, expect, it } from "vite-plus/test";

import { parsePublicEnv } from "../public-env";

describe("public environment", () => {
  it("uses same-origin requests and mode-specific defaults", () => {
    expect(parsePublicEnv({}, true)).toEqual({
      VITE_API_BASE_URL: "",
      VITE_MOCK_MODE: "on",
      VITE_MOCK_SCENARIO: "success",
    });
    expect(parsePublicEnv({ VITE_API_BASE_URL: "", VITE_MOCK_MODE: "on" }, false)).toEqual({
      VITE_API_BASE_URL: "",
      VITE_MOCK_MODE: "off",
      VITE_MOCK_SCENARIO: "success",
    });
  });

  it.each([
    ["https://api.example.test/", "https://api.example.test"],
    ["https://api.example.test/service/v2///", "https://api.example.test/service/v2"],
    ["http://127.0.0.1:8080/service/", "http://127.0.0.1:8080/service"],
  ])("normalizes %s", (provided, expected) => {
    expect(parsePublicEnv({ VITE_API_BASE_URL: provided }, true).VITE_API_BASE_URL).toBe(expected);
  });

  it.each([
    "ftp://example.test",
    "//example.test/service",
    "https:example.test",
    "https:///example.test",
    "https://name:private-value@example.test",
    "https://@example.test",
    "https://example.test?",
    "https://example.test?token=private-value",
    "https://example.test#",
    "https://example.test#private-value",
    "https://example.test\\service",
    " https://example.test",
    "https://example.test/service/../v2",
    "https://example.test/service/.%2e/v2",
  ])("rejects unsupported base configuration at the public field", (value) => {
    expect(() => parsePublicEnv({ VITE_API_BASE_URL: value }, true)).toThrowError(
      /^Invalid public environment\. VITE_API_BASE_URL: Use an absolute HTTP\(S\) URL without credentials, a query, a fragment, or dot path segments, or leave it empty\.$/,
    );
  });

  it.each([null, false, 42, { secret: "private-value" }])(
    "rejects a non-string API URL without exposing its input",
    (value) => {
      expect(() => parsePublicEnv({ VITE_API_BASE_URL: value }, true)).toThrowError(
        /^Invalid public environment\. VITE_API_BASE_URL: Use an absolute HTTP\(S\) URL without credentials, a query, a fragment, or dot path segments, or leave it empty\.$/,
      );
    },
  );

  it("reports each invalid mock field without disclosing provided values", () => {
    expect(() =>
      parsePublicEnv(
        {
          VITE_MOCK_MODE: "private-mode",
          VITE_MOCK_SCENARIO: "private-scenario",
        },
        false,
      ),
    ).toThrowError(
      /^Invalid public environment\. VITE_MOCK_MODE: Use "on" or "off"\. VITE_MOCK_SCENARIO: Use success, empty, server-error, validation-error, or retry-once\.$/,
    );
  });
});
