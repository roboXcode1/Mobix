export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

let sessionExpired: (() => void) | null = null;
export function onSessionExpired(handler: (() => void) | null) {
  sessionExpired = handler;
}

const UNAVAILABLE = "This isn't available right now. Please try again later.";
const BY_STATUS: Record<number, string> = {
  400: "Some of the details aren't valid. Check them and try again.",
  403: "Your account doesn't have permission to do this.",
  404: UNAVAILABLE,
  405: UNAVAILABLE,
  409: "Someone else changed this at the same time. Reload the page and try again.",
  413: "This file is too large.",
  415: "This type of file can't be used.",
  429: "Too many requests. Wait a moment and try again.",
};
/** Messages the framework or the access guard writes for developers. */
const TECHNICAL = /^The value '.*' is(n't| not) valid|could not be converted|^The (dto|JSON)\b|^Forbidden\b/;

function readMessage(method: string, status: number, body: unknown): string {
  if (status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  if (body && typeof body === "object") {
    // ASP.NET model validation: { errors: { Field: ["message"] } }
    if ("errors" in body && body.errors && typeof body.errors === "object") {
      const messages = Object.values(body.errors as Record<string, string[]>).flat().filter((m) => !TECHNICAL.test(m));
      if (messages.length) return messages.join(" ");
    }
    if ("message" in body && typeof body.message === "string" && !TECHNICAL.test(body.message)) return body.message;
  }
  // Someone only loading a page has no details to check.
  if (status === 400 && method === "GET") return UNAVAILABLE;
  return BY_STATUS[status] ?? "Something went wrong. Please try again in a moment.";
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      cache: "no-store",
      headers: body === undefined || body instanceof FormData ? undefined : { "Content-Type": "application/json" },
      body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Non-JSON bodies only come from failures, which are handled below.
  }

  if (!response.ok) {
    const message = readMessage(method, response.status, data);
    // The API's session guard answers exactly "Unauthorized"; a wrong password has its own message.
    if (response.status === 401 && message === "Unauthorized") {
      sessionExpired?.();
      throw new ApiError(401, "Please log in to continue.");
    }
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const http = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T = void>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};
