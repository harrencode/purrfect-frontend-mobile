import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { API_BASE_URL } from "../../config/env";
import { useAuthContext } from "../../context/AuthContext";
import { NotificationBell } from "../notifications/NotificationBell";

export function AppNavbar() {
  const router = useRouter();
  const { user, token, signOut } = useAuthContext();

  const [locationSent, setLocationSent] = useState(false);
  const [sendingLocation, setSendingLocation] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // One-time: send location to /notifications/nearby when logged in
  useEffect(() => {
    const sendLocation = async () => {
      if (!token || locationSent) return;

      try {
        setSendingLocation(true);

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Location permission denied for notifications.");
          setLocationSent(true);
          return;
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const { latitude, longitude } = pos.coords;

        const formData = new FormData();
        formData.append("latitude", latitude.toString());
        formData.append("longitude", longitude.toString());

        const res = await fetch(`${API_BASE_URL}/notifications/nearby`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!res.ok) {
          let data: any = null;
          try {
            data = await res.json();
          } catch {
            /* ignore */
          }
          console.error(
            "Failed to trigger nearby notifications:",
            data || res.statusText
          );
        } else {
          console.log("Nearby notifications triggered (mobile).");
        }
      } catch (err) {
        console.error("Error sending location for notifications:", err);
      } finally {
        setLocationSent(true);
        setSendingLocation(false);
      }
    };

    sendLocation();
  }, [token, locationSent]);

  // Build a safe profile-image URL (handles relative URLs)
  const rawProfileUrl = (user as any)?.profile_photo_url as
    | string
    | undefined;

  const profileImage =
    rawProfileUrl && typeof rawProfileUrl === "string"
      ? rawProfileUrl.startsWith("http")
        ? rawProfileUrl
        : `${API_BASE_URL}${rawProfileUrl}`
      : "https://placehold.co/64x64?text=PF";

  const handleOpenProfileMenu = () => {
    setProfileMenuOpen(true);
  };

  const handleCloseProfileMenu = () => {
    setProfileMenuOpen(false);
  };

  const handleGoToProfile = () => {
    setProfileMenuOpen(false);
    router.push("/profile" as any);
  };

  const handleSignOut = () => {
    setProfileMenuOpen(false);
    signOut();
  };

  return (
    <View style={styles.container}>
      {/* Left: Logo / Brand */}
      <Pressable
        onPress={() => router.push("/home" as any)}
        style={styles.brandRow}
      >
        <Image
          source={require("../../../assets/purrfect-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brandText}>Purrfect</Text>
      </Pressable>

      {/* Right: notification bell + profile dropdown */}
      <View style={styles.rightRow}>
        <NotificationBell />

        <Pressable
          onPress={handleOpenProfileMenu}
          style={styles.avatarWrapper}
        >
          <Image
            source={{ uri: profileImage }}
            style={styles.avatar}
            resizeMode="cover"
          />
          {sendingLocation && (
            <View style={styles.badge}>
              <ActivityIndicator size="small" color="#f9fafb" />
            </View>
          )}
        </Pressable>
      </View>

      {/* Profile dropdown modal */}
      <Modal
        transparent
        visible={profileMenuOpen}
        animationType="fade"
        onRequestClose={handleCloseProfileMenu}
      >
        {/* Tap outside to close */}
        <Pressable style={styles.menuBackdrop} onPress={handleCloseProfileMenu} />

        <View style={styles.menuCard}>
          <Pressable
            onPress={handleGoToProfile}
            style={({ pressed }) => [
              styles.menuItem,
              pressed && { backgroundColor: "rgba(148,163,184,0.15)" },
            ]}
          >
            <Text style={styles.menuItemText}>Your profile</Text>
          </Pressable>

          {token && (
            <Pressable
              onPress={handleSignOut}
              style={({ pressed }) => [
                styles.menuItem,
                pressed && { backgroundColor: "rgba(127,29,29,0.25)" },
              ]}
            >
              <Text style={[styles.menuItemText, { color: "#fecaca" }]}>
                Sign out
              </Text>
            </Pressable>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    backgroundColor: "#020617", // slate-950
    borderBottomWidth: 1,
    borderBottomColor: "rgba(148,163,184,0.35)",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  logo: {
    width: 28,
    height: 28,
    marginRight: 6,
  },
  brandText: {
    color: "#e5e7eb",
    fontSize: 18,
    fontWeight: "700",
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarWrapper: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.6)",
    marginLeft: 4,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 16,
    height: 16,
    borderRadius: 9999,
    backgroundColor: "#f97316",
    alignItems: "center",
    justifyContent: "center",
  },
  // Dropdown styles
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.6)",
  },
  menuCard: {
    position: "absolute",
    top: 60, // just under the navbar
    right: 12,
    width: 170,
    borderRadius: 14,
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.35)",
    paddingVertical: 4,
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  menuItemText: {
    color: "#e5e7eb",
    fontSize: 14,
    fontWeight: "500",
  },
});
