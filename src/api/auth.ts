import { AuthResponse } from "../types";
import { apiFetch } from "./client";

export async function loginRequest(
  email: string,
  password: string
): Promise<AuthResponse> {
  const params = new URLSearchParams({
    username: email,        // backend expects `username`
    password,
    latitude: "",           // match web shape for now
    longitude: "",
  });

  return apiFetch<AuthResponse>("/auth/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(), // form-encoded body
  });
}

