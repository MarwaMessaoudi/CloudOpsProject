import type { Paginated } from "./types";

export type { Application, Project, Role, Server, User } from "./types";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:3002";

const TOKEN_KEY = "accessToken";

export const getToken = () =>
  typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY);

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type PageResult<T> = Paginated<T>;

type Query = Record<string, string | number | boolean | undefined | null>;
type ApiMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

interface Options {
  method?: ApiMethod;
  body?: unknown;
  query?: Query;
  headers?: HeadersInit;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_URL + path);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

/** Gets a new access token through the secure, httpOnly refresh cookie. */
let refreshing: Promise<string | null> | null = null;
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const session = (await response.json()) as { accessToken: string };
        setToken(session.accessToken);
        return session.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

async function send(path: string, options: Options) {
  const { method = "GET", body, query, signal } = options;
  const headers = new Headers(options.headers);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(buildUrl(path, query), {
    method,
    credentials: "include",
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });
}

/** JSON API call with one access-token refresh and retry on 401. */
export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401 && !path.startsWith("/auth/")) {
    const token = await refreshAccessToken();
    if (token) response = await send(path, options);
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new ApiError(response.status, message || `Request failed (${response.status})`);
  }
  return data as T;
}

function apiMethod(method: string): ApiMethod {
  switch (method) {
    case "GET":
    case "POST":
    case "PATCH":
    case "PUT":
    case "DELETE":
      return method;
    default:
      throw new TypeError(`Unsupported API method: ${method}`);
  }
}

/** Compatibility helper for existing screens that pass a RequestInit object. */
export function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = apiMethod((init.method ?? "GET").toUpperCase());
  const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
  return api<T>(path, {
    method,
    body,
    headers: init.headers,
    signal: init.signal ?? undefined,
  });
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error";
}
