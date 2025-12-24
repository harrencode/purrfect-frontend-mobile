import { useLocalSearchParams } from "expo-router";
import { MapPin, PawPrint, User } from "lucide-react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Screen } from "../../src/components/layout/Screen";
import { Button } from "../../src/components/ui/Button";
import { API_BASE_URL } from "../../src/config/env";
import { useAuthContext } from "../../src/context/AuthContext";

type ChatMessage = {
  messageId: number | string;
  senderId: number | string;
  senderName?: string | null;
  content: string;
  created_at?: string;
};

type RescueReport = {
  reportId: number | string;
  chatId?: number | string | null;
  alert_type?: "Critical" | "High" | "Medium" | "Low" | string;
  status?: "Pending" | "InProgress" | "Resolved" | string;
  location?: string | null;
  description?: string | null;
  photo?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  userId?: number | string | null;
  userFullName?: string | null;
  userFirstName?: string | null;
  userLastName?: string | null;
};

export default function ChatScreen() {
  const { chatId: rawChatId } = useLocalSearchParams<{ chatId: string | string[] }>();
  const chatId = Array.isArray(rawChatId) ? rawChatId[0] : rawChatId;

  const { token, user } = useAuthContext();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rescueReport, setRescueReport] = useState<RescueReport | null>(null);

  const scrollRef = useRef<ScrollView | null>(null);

  // current user id – try to use user from context 
  const currentUserId = (user as any)?.id ?? (user as any)?.user_id ?? null;

  const API_BASE = API_BASE_URL || "http://192.168.1.100:8000";

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE}/chats/${chatId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch messages (${res.status})`);
      const data = await res.json();
      setMessages(data || []);
      setError(null);
    } catch (err: any) {
      console.warn(err);
      setError(err?.message || "Failed to load chat messages.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE, chatId, token]);

  // Fetch rescue report for this chat
  const fetchRescueReport = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE}/rescue-rep/by-chat/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRescueReport(data);
      }
    } catch (err) {
      console.warn("Failed to fetch rescue report:", err);
    }
  }, [API_BASE, chatId, token]);

  // Auto refresh every 5 seconds
  useEffect(() => {
    setLoading(true);
    fetchMessages();
    fetchRescueReport();

    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchRescueReport]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  // Send message
  const sendMessage = async () => {
    if (!text.trim() || !chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE}/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: text }),
      });
      if (!res.ok) throw new Error(`Failed to send message (${res.status})`);
      const newMsg = await res.json();
      setMessages((prev) => [...prev, newMsg]);
      setText("");
    } catch (err: any) {
      console.warn(err);
      alert(err?.message || "Failed to send message.");
    }
  };

  // Mark rescue as resolved
  const markAsResolved = async () => {
    if (!rescueReport || !token) return;
    try {
      const res = await fetch(`${API_BASE}/rescue-rep/${rescueReport.reportId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "Resolved" }),
      });
      if (!res.ok) throw new Error(`Failed to update status (${res.status})`);

      const updated = await res.json();
      setRescueReport(updated);

      // Add system message
      const sysRes = await fetch(`${API_BASE}/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: "This rescue report has been marked as resolved.",
        }),
      });

      if (sysRes.ok) {
        const sysMsg = await sysRes.json();
        setMessages((prev) => [...prev, sysMsg]);
      }
    } catch (err: any) {
      console.warn(err);
      alert(err?.message || "Failed to mark as resolved.");
    }
  };

  // Open Google Maps directions (mobile)
  const openDirections = () => {
    if (rescueReport?.latitude && rescueReport?.longitude) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${rescueReport.latitude},${rescueReport.longitude}`;
      Linking.openURL(url);
    } else if (rescueReport?.location) {
      const q = encodeURIComponent(rescueReport.location);
      const url = `https://www.google.com/maps/search/?api=1&query=${q}`;
      Linking.openURL(url);
    } else {
      alert("No location available for this rescue.");
    }
  };

  if (loading) {
    return (
      <Screen>
        <View style={styles.centered}>
          <ActivityIndicator />
          <Text style={{ color: "#111827", marginTop: 8 }}>Loading chat...</Text>
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text style={{ color: "#b91c1c" }}>{error}</Text>
        </View>
      </Screen>
    );
  }

  const reporterName =
    rescueReport?.userFullName ||
    `${rescueReport?.userFirstName || ""} ${rescueReport?.userLastName || ""}`.trim() ||
    "Unknown User";

  const isResolved = rescueReport?.status === "Resolved";
  const isReporter = currentUserId != null && currentUserId === rescueReport?.userId;

  return (
    <Screen>
      <View style={styles.container}>
        {/* Rescue Report Summary */}
        {rescueReport && (
          <View style={styles.reportCard}>
            {/* Image */}
            <View style={{ position: "relative" }}>
              <Image
                source={{
                  uri:
                    rescueReport.photo ||
                    "https://via.placeholder.com/600x400?text=Rescue+Photo",
                }}
                style={styles.reportImage}
                resizeMode="cover"
              />
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.badge,
                    rescueReport.alert_type === "Critical"
                      ? { backgroundColor: "#dc2626" }
                      : rescueReport.alert_type === "High"
                      ? { backgroundColor: "#facc15" }
                      : { backgroundColor: "#22c55e" },
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {rescueReport.alert_type} Alert
                  </Text>
                </View>

                <View
                  style={[
                    styles.badge,
                    rescueReport.status === "Resolved"
                      ? { backgroundColor: "#bbf7d0" }
                      : rescueReport.status === "InProgress"
                      ? { backgroundColor: "#fef9c3" }
                      : { backgroundColor: "#fecaca" },
                  ]}
                >
                  <Text style={styles.badgeTextDark}>
                    {rescueReport.status}
                  </Text>
                </View>
              </View>
            </View>

            {/* Info */}
            <View style={styles.reportBody}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                <PawPrint size={18} color="#4b5563" />
                <Text style={styles.reportTitle}>Rescue Report Details</Text>
              </View>

              {rescueReport.description ? (
                <Text style={styles.reportText}>{rescueReport.description}</Text>
              ) : null}

              <View style={styles.locationRow}>
                <MapPin size={16} color="#dc2626" />
                <Text style={styles.locationText}>
                  {rescueReport.location || "Unknown location"}
                </Text>
              </View>

              {rescueReport.location && (
                <View style={{ marginTop: 6 }}>
                  <Button
                    title="Get Directions"
                    variant="primary"
                    onPress={openDirections}
                    style={{
                      height: 40,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  />
                </View>
              )}

              <Text style={styles.reporterLine}>
                Reported by{" "}
                <Text style={{ fontWeight: "600" }}>{reporterName}</Text>
              </Text>
            </View>
          </View>
        )}

        {/* Chat Header */}
        <Text style={styles.chatHeading}>Rescue Chat</Text>

        {isResolved ? (
          <Text style={styles.resolvedText}>
            This rescue report has been resolved.
          </Text>
        ) : (
          isReporter && (
            <View style={{ marginBottom: 8 }}>
              <Button
                title="Mark as Resolved"
                variant="primary"
                onPress={markAsResolved}
                style={{ height: 40 }}
              />
            </View>
          )
        )}

        {/* Messages */}
        <View style={styles.messagesContainer}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingVertical: 8 }}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? (
              <View style={styles.emptyMessages}>
                <Text style={{ color: "#6b7280" }}>No messages yet.</Text>
              </View>
            ) : (
              messages.map((m) => {
                const isSelf = m.senderId === currentUserId;

                return (
                  <View
                    key={String(m.messageId)}
                    style={[
                      styles.messageRow,
                      isSelf ? { justifyContent: "flex-end" } : { justifyContent: "flex-start" },
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        isSelf
                          ? { backgroundColor: "#2563eb" }
                          : { backgroundColor: "#e5e7eb" },
                        isSelf
                          ? { borderBottomRightRadius: 2 }
                          : { borderBottomLeftRadius: 2 },
                      ]}
                    >
                      {!isSelf && (
                        <View style={styles.senderRow}>
                          <User size={12} color="#4b5563" />
                          <Text style={styles.senderName}>
                            {m.senderName || m.senderId}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.messageText,
                          isSelf ? { color: "#f9fafb" } : { color: "#111827" },
                        ]}
                      >
                        {m.content}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>

        {/* Input */}
        {!isResolved && (
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Type your message..."
              placeholderTextColor="#9ca3af"
              multiline
            />
            <Button
              title="Send"
              variant="primary"
              onPress={sendMessage}
              style={{ height: 44, paddingHorizontal: 16 }}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 16,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  reportCard: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  reportImage: {
    width: "100%",
    height: 200,
  },
  badgeRow: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    gap: 6,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#f9fafb",
  },
  badgeTextDark: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
  },
  reportBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  reportTitle: {
    marginLeft: 6,
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  reportText: {
    fontSize: 13,
    color: "#374151",
    marginTop: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: "#4b5563",
    flex: 1,
  },
  reporterLine: {
    marginTop: 6,
    fontSize: 12,
    color: "#6b7280",
  },
  chatHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  resolvedText: {
    marginBottom: 8,
    color: "#15803d",
    fontWeight: "600",
  },
  messagesContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  emptyMessages: {
    marginTop: 40,
    alignItems: "center",
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
  },
  senderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    gap: 4,
  },
  senderName: {
    fontSize: 10,
    color: "#4b5563",
  },
  messageText: {
    fontSize: 13,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
});
