import { allowWrite, cancelledResponse, trackWrite } from "@/lib/action-flow";

export function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("auth_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Counts saves, so a list that was being read during a save knows its rows may be old (see lib/load-list.ts).
export const writes = { count: 0, pending: 0 };

export type ApiInit = RequestInit & {
  /** Not something the person decided on just now (reading a file into a form, a chat reply): no confirm, no result modal. */
  quiet?: boolean;
  /** First step of a longer action: report the result after the next request. */
  more?: boolean;
};

/** fetch with the login. Anything that changes data asks for a confirm first; a cancel comes back as status 499. */
export async function apiFetch(
  url: string,
  { quiet, more, ...init }: ApiInit = {},
): Promise<Response> {
  const headers = {
    ...getAuthHeaders(),
    ...((init.headers as Record<string, string>) || {}),
  };
  const method = (init.method ?? "GET").toUpperCase();
  if (["GET", "HEAD"].includes(method)) return fetch(url, { ...init, headers });
  if (!quiet && !(await allowWrite(method))) return cancelledResponse();

  writes.count++;
  writes.pending++;
  try {
    const send = () => fetch(url, { ...init, headers });
    return await (quiet ? send() : trackWrite(method, !!more, send));
  } finally {
    writes.count++;
    writes.pending--;
  }
}
