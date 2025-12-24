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
};

type LostPetReport = {
  reportId: number | string;
  chatId?: number | string | null;
  pet_name: string;
  pet_type: string;
  gender: string;
  description?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  photo?: string | null;
  status: "Lost" | "Found" | "Reunited" | string;
  userId?: number | string | null;
  userFirstName?: string | null;
  userLastName?: string | null;
  userFullName?: string | null;
};

export default function LostPetChatScreen() {
  const { chatId: rawChatId } =
    useLocalSearchParams<{ chatId: string | string[] }>();
  const chatId = Array.isArray(rawChatId) ? rawChatId[0] : rawChatId;

  const { token, user } = useAuthContext();
  const currentUserId = (user as any)?.id ?? (user as any)?.user_id ?? null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LostPetReport | null>(null);

  const scrollRef = useRef<ScrollView | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/chats/${chatId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch messages.");
      const data = await res.json();
      setMessages(data || []);
      setError(null);
    } catch (e: any) {
      console.warn(e);
      setError(e?.message || "Failed to load messages.");
    } finally {
      setLoading(false);
    }
  }, [chatId, token]);

  const fetchReport = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/lost-found/by-chat/${chatId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } catch (e) {
      console.warn(e);
    }
  }, [chatId, token]);

  useEffect(() => {
    setLoading(true);
    fetchMessages();
    fetchReport();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchReport]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const sendMessage = async () => {
    if (!text.trim() || !chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: text }),
      });
      if (!res.ok) throw new Error("Failed to send.");
      const newMsg = await res.json();
      setMessages((prev) => [...prev, newMsg]);
      setText("");
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to send message.");
    }
  };

  const markAsReunited = async () => {
    if (!report || !token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/lost-found/${report.reportId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: "Reunited" }),
        }
      );
      if (!res.ok) throw new Error("Failed to update status.");

      const updated = await res.json();
      setReport(updated);

      const sysRes = await fetch(
        `${API_BASE_URL}/chats/${chatId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            content: "🎉 This lost pet has been successfully reunited!",
          }),
        }
      );

      if (sysRes.ok) {
        const sysMsg = await sysRes.json();
        setMessages((prev) => [...prev, sysMsg]);
      }
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to mark reunite.");
    }
  };

  const openDirections = () => {
    if (report?.latitude && report?.longitude) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${report.latitude},${report.longitude}`;
      Linking.openURL(url);
    } else if (report?.location) {
      const q = encodeURIComponent(report.location);
      const url = `https://www.google.com/maps/search/?api=1&query=${q}`;
      Linking.openURL(url);
    } else {
      alert("No location available.");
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
    report?.userFullName ||
    `${report?.userFirstName || ""} ${report?.userLastName || ""}`.trim() ||
    "Unknown User";

  const isReunited = report?.status === "Reunited";
  const isOwner =
    currentUserId != null && currentUserId === report?.userId;

  return (
    <Screen>
      <View style={styles.container}>
        {/* Report Summary */}
        {report && (
          <View style={styles.reportCard}>
            <Image
              source={{
                uri:
                  report.photo ||
                  "https://via.placeholder.com/600x400?text=Lost+Pet",
              }}
              style={styles.reportImage}
            />

            <View style={styles.reportBody}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                <PawPrint size={18} color="#4b5563" />
                <Text style={styles.reportTitle}>
                  {report.pet_name} ({report.pet_type})
                </Text>
              </View>

              {!!report.description && (
                <Text style={styles.reportText}>{report.description}</Text>
              )}

              {!!report.location && (
                <View style={styles.locationRow}>
                  <MapPin size={16} color="#dc2626" />
                  <Text style={styles.locationText}>
                    {report.location}
                  </Text>
                </View>
              )}

              {!!report.location && (
                <View style={{ marginTop: 6 }}>
                  <Button
                    title="Get Directions"
                    variant="primary"
                    onPress={openDirections}
                    style={{ height: 40 }}
                  />
                </View>
              )}

              <Text style={styles.reporterLine}>
                Reported by <Text style={{ fontWeight: "600" }}>{reporterName}</Text>
              </Text>
            </View>
          </View>
        )}

        {/* Chat Header */}
        <Text style={styles.chatHeading}>Lost Pet Chat</Text>

        {isReunited ? (
          <Text style={styles.reunitedText}>
            This lost pet has been successfully reunited.
          </Text>
        ) : (
          isOwner && (
            <View style={{ marginBottom: 8 }}>
              <Button
                title="Mark as Reunited"
                variant="primary"
                onPress={markAsReunited}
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
                      isSelf
                        ? { justifyContent: "flex-end" }
                        : { justifyContent: "flex-start" },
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
                          isSelf
                            ? { color: "#f9fafb" }
                            : { color: "#111827" },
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
        {!isReunited && (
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
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },

  reportCard: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  reportImage: { width: "100%", height: 200 },
  reportBody: { paddingHorizontal: 12, paddingVertical: 10 },
  reportTitle: {
    marginLeft: 6,
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  reportText: { fontSize: 13, color: "#374151", marginTop: 4 },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4,
  },
  locationText: { fontSize: 13, color: "#4b5563", flex: 1 },
  reporterLine: { marginTop: 6, fontSize: 12, color: "#6b7280" },

  chatHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  reunitedText: {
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
  emptyMessages: { marginTop: 40, alignItems: "center" },
  messageRow: { flexDirection: "row", marginBottom: 6 },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
  },
  senderRow: { flexDirection: "row", alignItems: "center", marginBottom: 2, gap: 4 },
  senderName: { fontSize: 10, color: "#4b5563" },
  messageText: { fontSize: 13 },

  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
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
