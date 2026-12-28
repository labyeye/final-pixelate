export function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Counts saves, so a list that was being read during a save knows its rows may be old (see lib/load-list.ts).
export const writes = { count: 0, pending: 0 };

export async function apiFetch(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = {
    ...getAuthHeaders(),
    ...((init.headers as Record<string, string>) || {}),
  };
  if (["GET", "HEAD"].includes((init.method ?? "GET").toUpperCase())) return fetch(url, { ...init, headers });

  writes.count++;
  writes.pending++;
  try {
    return await fetch(url, { ...init, headers });
  } finally {
    writes.count++;
    writes.pending--;
  }
}
