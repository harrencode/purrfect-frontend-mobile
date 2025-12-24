import { API_BASE_URL } from "../config/env";

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;

  const baseHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    baseHeaders["Authorization"] = `Bearer ${token}`;
  }

  console.log("[apiFetch] URL:", url);
  console.log("[apiFetch] Options:", { ...options, headers: baseHeaders });

  const response = await fetch(url, {
    ...options,
    headers: baseHeaders,
  });

  const text = await response.text();
  let data: any = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  console.log("[apiFetch] Status:", response.status, response.statusText);
  console.log("[apiFetch] Response body:", data);

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `${response.status} ${response.statusText}` ||
      "Request failed";
    throw new Error(message);
  }

  return data as T;
}
