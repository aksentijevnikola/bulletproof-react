type ApiFailure =
  | { kind: "http" | "unexpected-status"; status: number }
  | { kind: "content-type" | "decoding" | "validation" | "network" | "identifier" };

export class ApiError extends Error {
  readonly failure: ApiFailure;

  constructor(failure: ApiFailure, options?: ErrorOptions) {
    super(
      "status" in failure
        ? `API request failed with HTTP ${failure.status} (${failure.kind})`
        : `API request failed (${failure.kind})`,
      options,
    );
    this.name = "ApiError";
    this.failure = failure;
  }
}

// Orval passes its operation contract as a type argument. Only the façade parses the raw success response.
export async function fetchApi<_Contract>(url: string, options: RequestInit): Promise<Response> {
  const signal = options.signal;
  signal?.throwIfAborted();

  let response: Response;
  try {
    response = await fetch(url, options);
  } catch (cause) {
    signal?.throwIfAborted();
    throw new ApiError({ kind: "network" }, { cause });
  }
  signal?.throwIfAborted();
  if (!response.ok) {
    throw new ApiError({ kind: "http", status: response.status });
  }
  return response;
}

export function requireResponseStatus(response: Response, expected: number) {
  if (response.status !== expected) {
    throw new ApiError({ kind: "unexpected-status", status: response.status });
  }
}

export async function readJsonResponse<T>(
  response: Response,
  expectedStatus: number,
  schema: { parse: (value: unknown) => T },
  signal?: AbortSignal | null,
): Promise<T> {
  signal?.throwIfAborted();
  requireResponseStatus(response, expectedStatus);

  const mediaType = response.headers.get("content-type")?.split(";", 1)[0]?.trim();
  if (!mediaType || !/^application\/(?:json|[a-z\d!#$%&'*+.^_`|~-]+\+json)$/i.test(mediaType)) {
    throw new ApiError({ kind: "content-type" });
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (cause) {
    signal?.throwIfAborted();
    throw new ApiError({ kind: "decoding" }, { cause });
  }

  signal?.throwIfAborted();
  try {
    return schema.parse(body);
  } catch (cause) {
    throw new ApiError({ kind: "validation" }, { cause });
  }
}
