// Server only: the browser goes through the /api rewrite in next.config.ts instead.
const API_URL = process.env.API_URL ?? "http://localhost:5274";

/** Reads public data while rendering on the server. Null when it's missing or the API can't be reached. */
export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}/api${path}`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}
