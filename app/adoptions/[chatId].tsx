import { useLocalSearchParams } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  PawPrint,
  User,
} from "lucide-react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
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

type Pet = {
  pet_id?: number;
  owner_id?: number;
  name: string;
  species: string;
  size: string;
  temperament: string;
  activity_level: string;
  age: number;
  gender: string;
  description: string;
  images: string[];
};

type AdoptionReq = {
  id: number;
  chat_id?: number | string | null;
  status: "Pending" | "InProgress" | "Completed" | string;
  description?: string | null;
  pet: Pet;
};

export default function AdoptionChatScreen() {
  const { chatId: rawChatId } =
    useLocalSearchParams<{ chatId: string | string[] }>();
  const chatId = Array.isArray(rawChatId) ? rawChatId[0] : rawChatId;

  const { token, user } = useAuthContext();
  const currentUserId = (user as any)?.id ?? (user as any)?.user_id ?? null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adoptionReq, setAdoptionReq] = useState<AdoptionReq | null>(null);

  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const scrollRef = useRef<ScrollView | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/chats/${chatId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch messages (${res.status})`);
      const data = await res.json();
      setMessages(data || []);
      setError(null);
    } catch (err: any) {
      console.warn(err);
      setError(err?.message || "Failed to load messages.");
    } finally {
      setLoading(false);
    }
  }, [chatId, token]);

  const fetchAdoptionReq = useCallback(async () => {
    if (!chatId || !token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/adoption_reqs/by-chat/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAdoptionReq(data);
      }
    } catch (err) {
      console.warn("Failed to fetch adoption request:", err);
    }
  }, [chatId, token]);

  useEffect(() => {
    setLoading(true);
    fetchMessages();
    fetchAdoptionReq();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchAdoptionReq]);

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
      if (!res.ok) throw new Error(`Failed to send message (${res.status})`);
      const newMsg = await res.json();
      setMessages((prev) => [...prev, newMsg]);
      setText("");
    } catch (err: any) {
      console.warn(err);
      alert(err?.message || "Failed to send message.");
    }
  };

  const markAsAdopted = async () => {
    if (!adoptionReq || !token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/adoption_reqs/${adoptionReq.id}?adopt_id=${adoptionReq.id}&owner_id=${adoptionReq.pet.owner_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: "Completed" }),
        }
      );
      if (!res.ok) throw new Error("Failed to mark adopted");

      const updated = await res.json();
      setAdoptionReq(updated);

      // add system message
      const sysRes = await fetch(
        `${API_BASE_URL}/chats/${chatId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            content: "🎉 Adoption has been successfully completed!",
          }),
        }
      );

      if (sysRes.ok) {
        const sysMsg = await sysRes.json();
        setMessages((prev) => [...prev, sysMsg]);
      }
    } catch (err: any) {
      console.warn(err);
      alert(err?.message || "Failed to update status.");
    }
  };

  const images = adoptionReq?.pet?.images || [];

  const nextImage = () => {
    if (images.length <= 1) return;
    setCurrentImgIdx((i) => (i + 1) % images.length);
  };
  const prevImage = () => {
    if (images.length <= 1) return;
    setCurrentImgIdx((i) => (i - 1 + images.length) % images.length);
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

  const isCompleted = adoptionReq?.status === "Completed";
  const isOwner =
    currentUserId != null && currentUserId === adoptionReq?.pet?.owner_id;

  return (
    <Screen>
      <View style={styles.container}>
        {/* Pet Summary */}
        {adoptionReq && (
          <View style={styles.summaryCard}>
            <View style={{ position: "relative" }}>
              <Image
                source={{
                  uri:
                    images[currentImgIdx] ||
                    "https://placehold.co/600x400?text=Pet+Photo",
                }}
                style={styles.summaryImage}
              />

              {images.length > 1 && (
                <>
                    <Pressable onPress={prevImage} style={styles.chevLeft}>
                    <ChevronLeft size={18} color="#111827" />
                    </Pressable>

                    <Pressable onPress={nextImage} style={styles.chevRight}>
                    <ChevronRight size={18} color="#111827" />
                    </Pressable>
                </>
                )}


              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.badge,
                    adoptionReq.status === "Completed"
                      ? { backgroundColor: "#bbf7d0" }
                      : adoptionReq.status === "Pending"
                      ? { backgroundColor: "#fef9c3" }
                      : { backgroundColor: "#bfdbfe" },
                  ]}
                >
                  <Text style={styles.badgeTextDark}>
                    {adoptionReq.status}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.summaryBody}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                <PawPrint size={18} color="#4b5563" />
                <Text style={styles.summaryTitle}>Pet Details</Text>
              </View>

              <Text style={styles.summaryText}>
                <Text style={{ fontWeight: "700" }}>
                  {adoptionReq.pet.name}
                </Text>{" "}
                — {adoptionReq.pet.species} ({adoptionReq.pet.gender})
              </Text>

              <Text style={styles.summaryText}>
                Age: {adoptionReq.pet.age} yrs • Size:{" "}
                {adoptionReq.pet.size} • Temperament:{" "}
                {adoptionReq.pet.temperament}
              </Text>

              <Text style={[styles.summaryText, { fontStyle: "italic" }]}>
                Activity: {adoptionReq.pet.activity_level}
              </Text>

              {!!adoptionReq.pet.description && (
                <Text style={[styles.summaryText, { marginTop: 4 }]}>
                  {adoptionReq.pet.description}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Chat Header */}
        <Text style={styles.chatHeading}>Adoption Chat</Text>

        {isCompleted ? (
          <Text style={styles.completedText}>
            This adoption request has been completed.
          </Text>
        ) : (
          isOwner && (
            <View style={{ marginBottom: 8 }}>
              <Button
                title="Mark as Adopted"
                variant="primary"
                onPress={markAsAdopted}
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
        {!isCompleted && (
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

  summaryCard: {
    borderRadius: 16,
    backgroundColor: "#ffffff",
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  summaryImage: { width: "100%", height: 200 },
  badgeRow: { position: "absolute", top: 8, left: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeTextDark: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
  },
  summaryBody: { paddingHorizontal: 12, paddingVertical: 10 },
  summaryTitle: {
    marginLeft: 6,
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  summaryText: { fontSize: 13, color: "#374151", marginTop: 2 },

  chevLeft: {
    position: "absolute",
    left: 8,
    top: "50%",
    marginTop: -18,
    paddingHorizontal: 6,
    height: 36,
    width: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  chevRight: {
    position: "absolute",
    right: 8,
    top: "50%",
    marginTop: -18,
    paddingHorizontal: 6,
    height: 36,
    width: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
  },

  chatHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  completedText: {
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
  senderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    gap: 4,
  },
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
