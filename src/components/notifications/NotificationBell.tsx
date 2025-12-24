import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { API_BASE_URL } from "../../config/env";
import { useAuthContext } from "../../context/AuthContext";

type Notification = {
  notif_id: string;
  notif_type: "rescue" | "lostpet" | string;
  chat_id?: string | number | null;
  message: string;
  timestamp: string;
  viewed?: boolean;
};

const MAX_VISIBLE_NOTIFICATIONS = 20;

export function NotificationBell() {
  const router = useRouter();
  const { token } = useAuthContext();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch notifications periodically (every 60s) when logged in
  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }

    let isMounted = true;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const fetchNotifications = async () => {
      try {
        if (!isMounted) return;
        setLoading(true);

        const res = await fetch(`${API_BASE_URL}/notifications/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          console.error("Failed to fetch notifications:", res.statusText);
          return;
        }

        const data: Notification[] = await res.json();

        // Sort newest first like on web
        const sorted = [...data].sort(
          (a, b) =>
            new Date(b.timestamp).getTime() -
            new Date(a.timestamp).getTime()
        );

        if (isMounted) {
          setNotifications(sorted);
        }
      } catch (err) {
        console.error("Error fetching notifications:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchNotifications();
    intervalId = setInterval(fetchNotifications, 60_000);

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [token]);

  const unreadCount = notifications.filter((n) => !n.viewed).length;

  const visibleNotifications = notifications.slice(
    0,
    MAX_VISIBLE_NOTIFICATIONS
  );

  // Mark as viewed + navigate
  const handleNotificationPress = async (notif: Notification) => {
    if (!token) return;

    try {
      await fetch(
        `${API_BASE_URL}/notifications/${notif.notif_id}/viewed`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      // Optimistic local update
      setNotifications((prev) =>
        prev.map((n) =>
          n.notif_id === notif.notif_id ? { ...n, viewed: true } : n
        )
      );
    } catch (err) {
      console.error("Failed to mark notification viewed:", err);
    } finally {
      setOpen(false);

      if (notif.notif_type === "rescue" && notif.chat_id != null) {
        router.push(`/chats/${notif.chat_id}` as any);
      } else if (notif.notif_type === "lostpet" && notif.chat_id != null) {
        router.push(`/lost-found/${notif.chat_id}` as any);
      } else {
        router.push("/notifications" as any);
      }
    }
  };

  return (
    <>
      {/* Bell button */}
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.container,
          pressed && { opacity: 0.7 },
        ]}
      >
        <Text style={styles.bell}>🔔</Text>

        {loading && unreadCount === 0 && (
          <View style={styles.loadingDot}>
            <ActivityIndicator size="small" color="#f9fafb" />
          </View>
        )}

        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadCount > 9 ? "9+" : unreadCount}
            </Text>
          </View>
        )}
      </Pressable>

      {/* Dropdown-style overlay using Modal */}
      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        {/* Tap outside to close */}
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />

        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Notifications</Text>

          {loading && (
            <Text style={styles.helperText}>Loading notifications...</Text>
          )}

          {!loading && notifications.length === 0 && (
            <Text style={styles.helperText}>No notifications yet</Text>
          )}

          {!loading && notifications.length > 0 && (
            <>
              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
              >
                {visibleNotifications.map((notif) => (
                  <Pressable
                    key={notif.notif_id}
                    onPress={() => handleNotificationPress(notif)}
                    style={[
                      styles.notifItem,
                      notif.viewed
                        ? styles.notifItemViewed
                        : styles.notifItemUnread,
                    ]}
                  >
                    <Text style={styles.notifMessage}>{notif.message}</Text>
                    <Text style={styles.notifTime}>
                      {new Date(notif.timestamp).toLocaleString()}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {notifications.length > MAX_VISIBLE_NOTIFICATIONS && (
                <Text style={styles.footerText}>
                  Showing latest {MAX_VISIBLE_NOTIFICATIONS} notifications
                </Text>
              )}
            </>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  bell: {
    fontSize: 18,
  },
  loadingDot: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#f97316",
    borderRadius: 9999,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#f9fafb",
    fontSize: 10,
    fontWeight: "700",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.7)",
  },
  modalCard: {
    position: "absolute",
    right: 12,
    top: 60, // below navbar
    width: 280,
    maxHeight: 360,
    borderRadius: 16,
    padding: 12,
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.4)",
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#5eead4",
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: "#9ca3af",
  },
  scrollArea: {
    maxHeight: 260,
    marginTop: 4,
  },
  scrollContent: {
    paddingBottom: 4,
  },
  notifItem: {
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  notifItemUnread: {
    backgroundColor: "rgba(45,212,191,0.18)",
    borderWidth: 1,
    borderColor: "rgba(45,212,191,0.4)",
  },
  notifItemViewed: {
    backgroundColor: "#020617",
  },
  notifMessage: {
    fontSize: 13,
    color: "#f9fafb",
    marginBottom: 2,
  },
  notifTime: {
    fontSize: 11,
    color: "#9ca3af",
  },
  footerText: {
    marginTop: 4,
    fontSize: 11,
    color: "#64748b",
    textAlign: "right",
  },
});
