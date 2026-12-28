export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3002";

const TOKEN_KEY = "accessToken";

export const getToken = () =>
  typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY);

export function setToken(token: string | null) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface Options {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_URL + path);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  });
  return url.toString();
}

/** Asks the API for a new access token using the httpOnly refresh cookie. */
let refreshing: Promise<string | null> | null = null;
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= fetch(API_URL + "/auth/refresh", { method: "POST", credentials: "include" })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = await res.json();
      setToken(data.accessToken);
      return data.accessToken as string;
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function send(path: string, { method = "GET", body, query }: Options) {
  const token = getToken();
  return fetch(buildUrl(path, query), {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/** JSON call to the API. On a 401 it refreshes the token once and retries. */
export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  let res = await send(path, options);

  if (res.status === 401 && !path.startsWith("/auth/")) {
    const token = await refreshAccessToken();
    if (token) res = await send(path, options);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new ApiError(res.status, message || `Request failed (${res.status})`);
  }
  return data as T;
}