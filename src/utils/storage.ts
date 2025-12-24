import AsyncStorage from "@react-native-async-storage/async-storage";
import { User } from "../types";

const AUTH_KEY = "auth";

type StoredAuth = {
  token: string | null;
  user: User | null;
};

export async function saveAuth(token: string, user: User) {
  const payload: StoredAuth = { token, user };
  try {
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn("Failed to save auth", e);
  }
}

export async function loadAuth(): Promise<StoredAuth> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_KEY);

    // Nothing stored yet
    if (!raw || raw === "undefined" || raw === "null") {
      return { token: null, user: null };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.warn("Failed to parse stored auth, clearing it", e);
      await AsyncStorage.removeItem(AUTH_KEY);
      return { token: null, user: null };
    }

    // Defensive shape check
    if (!parsed || typeof parsed !== "object") {
      return { token: null, user: null };
    }

    return {
      token: parsed.token ?? null,
      user: parsed.user ?? null,
    };
  } catch (e) {
    console.warn("Unexpected error loading auth", e);
    return { token: null, user: null };
  }
}

export async function clearAuth() {
  try {
    await AsyncStorage.removeItem(AUTH_KEY);
  } catch (e) {
    console.warn("Failed to clear auth", e);
  }
}
