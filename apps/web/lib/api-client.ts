import type { ApiResponse } from "@turventa/shared";
import { DEMO_WRITE_EVENT, isDashboardDemo } from "./dashboard-demo/state";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/** Fired on `window` when the API answers 402 (subscription run out). */
export const READ_ONLY_EVENT = "turventa:read-only";

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
}

/** In the dashboard demo only the agency dashboard's own endpoints are answered locally;
 * the public storefront, platform admin and sign-in calls keep going to the real API. */
function answeredByDemo(path: string): boolean {
  return isDashboardDemo() && !/^\/(public|admin|auth\/(login|register|forgot|reset))/.test(path);
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (answeredByDemo(path)) {
    // Loaded only when the demo is used, so it adds nothing to the normal dashboard.
    const { demoRequest, DemoNotFoundError, prepareDemo } = await import("./dashboard-demo/api");
    await prepareDemo();
    await new Promise((resolve) => setTimeout(resolve, 90));
    try {
      return demoRequest(path, options.method ?? "GET", options.body) as T;
    } catch (err) {
      if (err instanceof DemoNotFoundError) throw new ApiClientError(err.message, 404);
      throw err;
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!payload.success) {
    if (response.status === 402 && typeof window !== "undefined") {
      // The subscription has run out and the API refused a change: let the
      // dashboard switch to its read-only presentation and explain why.
      window.dispatchEvent(new CustomEvent(READ_ONLY_EVENT, { detail: payload.message }));
    }
    throw new ApiClientError(payload.message, response.status);
  }

  return payload.data;
}

/** For authenticated binary downloads (e.g. CSV export) that don't come back
 * as the usual ApiResponse<T> JSON envelope. Reads the filename from the
 * response's Content-Disposition header when present. */
async function downloadFile(path: string, token: string, fallbackFilename: string): Promise<void> {
  if (answeredByDemo(path)) {
    window.dispatchEvent(new CustomEvent(DEMO_WRITE_EVENT, { detail: "Dosya indirme demoda kapalıdır; gerçek hesabınızda CSV olarak iner." }));
    return;
  }
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    let message = "Dosya indirilemedi.";
    try {
      const payload = (await response.json()) as ApiResponse<unknown>;
      if (!payload.success) message = payload.message;
    } catch {
      // response wasn't JSON — keep the default message
    }
    throw new ApiClientError(message, response.status);
  }

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFilename;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function uploadImage(file: File, token: string): Promise<string> {
  if (isDashboardDemo()) {
    window.dispatchEvent(new CustomEvent(DEMO_WRITE_EVENT));
    return URL.createObjectURL(file);
  }
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/uploads`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const payload = (await response.json()) as ApiResponse<{ url: string }>;

  if (!payload.success) {
    throw new ApiClientError(payload.message, response.status);
  }

  return payload.data.url;
}

export const apiClient = {
  get: <T>(path: string, token?: string) => request<T>(path, { method: "GET", token }),
  post: <T>(path: string, body?: unknown, token?: string) =>
    request<T>(path, { method: "POST", body, token }),
  put: <T>(path: string, body?: unknown, token?: string) =>
    request<T>(path, { method: "PUT", body, token }),
  patch: <T>(path: string, body?: unknown, token?: string) =>
    request<T>(path, { method: "PATCH", body, token }),
  delete: <T>(path: string, token?: string, body?: unknown) => request<T>(path, { method: "DELETE", token, body }),
  upload: (file: File, token: string) => uploadImage(file, token),
  download: (path: string, token: string, fallbackFilename: string) =>
    downloadFile(path, token, fallbackFilename),
};
