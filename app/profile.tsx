import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { API_BASE_URL } from "../src/config/env";
import { useAuthContext } from "../src/context/AuthContext";

type User = {
  first_name?: string;
  last_name?: string;
  email?: string;
  profile_photo_url?: string;
  preferred_species?: string;
  preferred_size?: string;
  temperament?: string;
  activity_level?: string;
  min_age?: number | null;
  max_age?: number | null;
};

type PreferencesState = {
  preferred_species: string;
  preferred_size: string;
  temperament: string;
  activity_level: string;
  min_age: string;
  max_age: string;
};

type PasswordFormState = {
  current_password: string;
  new_password: string;
  new_password_confirm: string;
};

export default function ProfileScreen() {
  const { token } = useAuthContext();

  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [loadingPreferences, setLoadingPreferences] = useState(false);
  const [prefSuccess, setPrefSuccess] = useState("");
  const [prefError, setPrefError] = useState("");

  const [passwordForm, setPasswordForm] = useState<PasswordFormState>({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [preferences, setPreferences] = useState<PreferencesState>({
    preferred_species: "any",
    preferred_size: "any",
    temperament: "any",
    activity_level: "any",
    min_age: "",
    max_age: "",
  });

  // Use token from AuthContext instead of localStorage
  const getAuthHeaders = (): HeadersInit => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  };


  // Load current user on mount / when token changes
  useEffect(() => {
    if (!token) {
      setLoadingUser(false);
      return;
    }

    async function fetchUser() {
      setLoadingUser(true);
      try {
        const res = await fetch(`${API_BASE_URL}/users/me`, {
          headers: getAuthHeaders(),
        });

        if (!res.ok) {
          throw new Error("Failed to load user profile");
        }

        const data: User = await res.json();
        setUser(data);

        // Map backend enum values to local state
        setPreferences({
          preferred_species: data.preferred_species || "any",
          preferred_size: data.preferred_size || "any",
          temperament: data.temperament || "any",
          activity_level: data.activity_level || "any",
          min_age:
            typeof data.min_age === "number" ? String(data.min_age) : "",
          max_age:
            typeof data.max_age === "number" ? String(data.max_age) : "",
        });
      } catch (err) {
        console.error(err);
        setPrefError("Unable to load your profile right now.");
      } finally {
        setLoadingUser(false);
      }
    }

    fetchUser();
  }, [token]);

  const handlePreferenceChange = (
    field: keyof PreferencesState,
    value: string
  ) => {
    setPreferences((prev) => ({
      ...prev,
      [field]: value,
    }));
    setPrefError("");
    setPrefSuccess("");
  };

  const handleSavePreferences = async () => {
    if (!token) return;

    setLoadingPreferences(true);
    setPrefError("");
    setPrefSuccess("");

    // Build payload – send values or null if empty for ages
    const payload = {
      preferred_species: preferences.preferred_species || null,
      preferred_size: preferences.preferred_size || null,
      temperament: preferences.temperament || null,
      activity_level: preferences.activity_level || null,
      min_age:
        preferences.min_age === "" ? null : Number(preferences.min_age),
      max_age:
        preferences.max_age === "" ? null : Number(preferences.max_age),
    };

    try {
      const res = await fetch(`${API_BASE_URL}/users/preferences`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to update preferences");
      }

      const updatedUser: User = await res.json();
      setUser(updatedUser);
      setPrefSuccess("Preferences updated successfully.");
    } catch (err: any) {
      console.error(err);
      setPrefError(err.message || "Something went wrong while saving.");
    } finally {
      setLoadingPreferences(false);
    }
  };

  const handlePasswordInputChange = (
    field: keyof PasswordFormState,
    value: string
  ) => {
    setPasswordForm((prev) => ({
      ...prev,
      [field]: value,
    }));
    setPasswordError("");
    setPasswordSuccess("");
  };

  const handleChangePassword = async () => {
    if (!token) return;

    setChangingPassword(true);
    setPasswordError("");
    setPasswordSuccess("");

    try {
      const res = await fetch(`${API_BASE_URL}/users/change-password`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(passwordForm),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to change password");
      }

      setPasswordSuccess("Password changed successfully.");
      setPasswordForm({
        current_password: "",
        new_password: "",
        new_password_confirm: "",
      });
    } catch (err: any) {
      console.error(err);
      setPasswordError(
        err.message || "Something went wrong while updating."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  // Build safe profile photo URL (handles relative paths)
  const rawProfileUrl = user?.profile_photo_url;
  const profileImage =
    rawProfileUrl && typeof rawProfileUrl === "string"
      ? rawProfileUrl.startsWith("http")
        ? rawProfileUrl
        : `${API_BASE_URL}${rawProfileUrl}`
      : "https://placehold.co/128x128?text=PF";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerIconWrapper}>
          <Ionicons name="person-outline" size={20} color="#020617" />
        </View>
        <View>
          <Text style={styles.headerLabel}>Your Profile</Text>
          <Text style={styles.headerTitle}>Account & Preferences</Text>
        </View>
      </View>

      {/* Main grid: Profile + Preferences + Password (stacked on mobile) */}
      {/* Profile card */}
      <View style={styles.card}>
        {loadingUser ? (
          <View style={styles.loadingRow}>
            <View style={styles.loadingAvatar} />
            <View style={styles.loadingTextCol}>
              <View style={styles.loadingLine} />
              <View style={[styles.loadingLine, { width: 140 }]} />
            </View>
          </View>
        ) : (
          <View style={styles.profileRow}>
            <Image
              source={{ uri: profileImage }}
              style={styles.avatar}
              resizeMode="cover"
            />
            <View style={styles.profileTextCol}>
              <Text style={styles.profileName}>
                {user?.first_name} {user?.last_name}
              </Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.tag}>
                <Ionicons name="paw-outline" size={14} color="#b45309" />
                <Text style={styles.tagText}>Rescue-ready profile</Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Preferences card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <Ionicons name="options-outline" size={16} color="#16a34a" />
            <Text style={styles.cardHeaderText}>Match Preferences</Text>
          </View>
          {loadingPreferences && (
            <View style={styles.savingRow}>
              <ActivityIndicator size="small" />
              <Text style={styles.savingText}>Saving…</Text>
            </View>
          )}
        </View>

        <Text style={styles.helperText}>
          These preferences help us highlight pets that are more likely to be a
          good fit for you. You can change them at any time.
        </Text>

        {/* Preferred species */}
        <View style={styles.field}>
          <Text style={styles.label}>Preferred species</Text>
          <View style={styles.chipRow}>
            {["any", "dog", "cat"].map((value) => (
              <Pressable
                key={value}
                onPress={() =>
                  handlePreferenceChange("preferred_species", value)
                }
                style={[
                  styles.chip,
                  preferences.preferred_species === value &&
                    styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    preferences.preferred_species === value &&
                      styles.chipTextActive,
                  ]}
                >
                  {value === "any"
                    ? "Any"
                    : value === "dog"
                    ? "Dogs"
                    : "Cats"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Preferred size */}
        <View style={styles.field}>
          <Text style={styles.label}>Preferred size</Text>
          <View style={styles.chipRow}>
            {["any", "small", "medium", "large"].map((value) => (
              <Pressable
                key={value}
                onPress={() =>
                  handlePreferenceChange("preferred_size", value)
                }
                style={[
                  styles.chip,
                  preferences.preferred_size === value && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    preferences.preferred_size === value &&
                      styles.chipTextActive,
                  ]}
                >
                  {value === "any"
                    ? "Any"
                    : value.charAt(0).toUpperCase() + value.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Temperament */}
        <View style={styles.field}>
          <Text style={styles.label}>Temperament</Text>
          <View style={styles.chipRowWrap}>
            {[
              "any",
              "calm",
              "playful",
              "friendly",
              "energetic",
              "gentle",
            ].map((value) => (
              <Pressable
                key={value}
                onPress={() => handlePreferenceChange("temperament", value)}
                style={[
                  styles.chipSmall,
                  preferences.temperament === value && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    preferences.temperament === value &&
                      styles.chipTextActive,
                  ]}
                >
                  {value === "any"
                    ? "Any"
                    : value.charAt(0).toUpperCase() + value.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Activity level */}
        <View style={styles.field}>
          <Text style={styles.label}>Activity level</Text>
          <View style={styles.chipRow}>
            {["any", "low", "moderate", "high"].map((value) => (
              <Pressable
                key={value}
                onPress={() =>
                  handlePreferenceChange("activity_level", value)
                }
                style={[
                  styles.chip,
                  preferences.activity_level === value && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    preferences.activity_level === value &&
                      styles.chipTextActive,
                  ]}
                >
                  {value === "any"
                    ? "Any"
                    : value.charAt(0).toUpperCase() + value.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Min age */}
        <View style={styles.field}>
          <Text style={styles.label}>Minimum age (years)</Text>
          <TextInput
            keyboardType="numeric"
            style={styles.input}
            value={preferences.min_age}
            onChangeText={(text) => handlePreferenceChange("min_age", text)}
            placeholder="No minimum"
            placeholderTextColor="#9ca3af"
          />
        </View>

        {/* Max age */}
        <View style={styles.field}>
          <Text style={styles.label}>Maximum age (years)</Text>
          <TextInput
            keyboardType="numeric"
            style={styles.input}
            value={preferences.max_age}
            onChangeText={(text) => handlePreferenceChange("max_age", text)}
            placeholder="No maximum"
            placeholderTextColor="#9ca3af"
          />
        </View>

        {prefError ? (
          <Text style={styles.errorText}>{prefError}</Text>
        ) : null}
        {prefSuccess ? (
          <Text style={styles.successText}>{prefSuccess}</Text>
        ) : null}

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleSavePreferences}
            disabled={loadingPreferences}
            style={({ pressed }) => [
              styles.primaryButton,
              loadingPreferences && styles.buttonDisabled,
              pressed && { opacity: 0.85 },
            ]}
          >
            {loadingPreferences ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="save-outline" size={16} color="#fff" />
            )}
            <Text style={styles.primaryButtonText}>Save preferences</Text>
          </Pressable>
        </View>
      </View>

      {/* Password change card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderLeft}>
          <Ionicons name="lock-closed-outline" size={16} color="#020617" />
          <Text style={styles.cardHeaderText}>Security</Text>
        </View>

        <Text style={styles.helperText}>
          Update your password regularly to keep your account secure.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Current password</Text>
          <TextInput
            secureTextEntry
            style={styles.input}
            value={passwordForm.current_password}
            onChangeText={(text) =>
              handlePasswordInputChange("current_password", text)
            }
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>New password</Text>
          <TextInput
            secureTextEntry
            style={styles.input}
            value={passwordForm.new_password}
            onChangeText={(text) =>
              handlePasswordInputChange("new_password", text)
            }
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Confirm new password</Text>
          <TextInput
            secureTextEntry
            style={styles.input}
            value={passwordForm.new_password_confirm}
            onChangeText={(text) =>
              handlePasswordInputChange("new_password_confirm", text)
            }
          />
        </View>

        {passwordError ? (
          <Text style={styles.errorText}>{passwordError}</Text>
        ) : null}
        {passwordSuccess ? (
          <Text style={styles.successText}>{passwordSuccess}</Text>
        ) : null}

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleChangePassword}
            disabled={changingPassword}
            style={({ pressed }) => [
              styles.secondaryButton,
              changingPassword && styles.buttonDisabled,
              pressed && { opacity: 0.85 },
            ]}
          >
            {changingPassword ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="lock-closed-outline" size={16} color="#fff" />
            )}
            <Text style={styles.secondaryButtonText}>Change password</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fefce8", // soft background (instead of gradient)
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  headerIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: "#6b7280",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#020617",
  },
  card: {
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    padding: 14,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  loadingAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#e5e7eb",
  },
  loadingTextCol: {
    flexDirection: "column",
    gap: 6,
  },
  loadingLine: {
    width: 120,
    height: 10,
    borderRadius: 4,
    backgroundColor: "#e5e7eb",
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#f9fafb",
  },
  profileTextCol: {
    flex: 1,
  },
  profileName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#020617",
  },
  profileEmail: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  tag: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#fff7ed",
    gap: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#b45309",
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardHeaderText: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#6b7280",
  },
  savingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  savingText: {
    fontSize: 11,
    color: "#6b7280",
  },
  helperText: {
    fontSize: 12,
    color: "#4b5563",
    marginBottom: 10,
  },
  field: {
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chipRowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  chipSmall: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  chipActive: {
    backgroundColor: "#bbf7d0",
    borderColor: "#16a34a",
  },
  chipText: {
    fontSize: 12,
    color: "#374151",
  },
  chipTextActive: {
    color: "#065f46",
    fontWeight: "600",
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: "#ef4444",
  },
  successText: {
    marginTop: 4,
    fontSize: 12,
    color: "#16a34a",
  },
  buttonRow: {
    marginTop: 10,
    flexDirection: "row",
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: "#16a34a",
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: "#020617",
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
