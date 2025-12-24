import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { Search, UserSearch, X } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { API_BASE_URL } from "../src/config/env";
import { useAuthContext } from "../src/context/AuthContext";

// Types 
type LostPetReport = {
  reportId: number | string;
  chatId?: number | string | null;
  pet_name: string;
  pet_type: "Dog" | "Cat" | string;
  gender: "Male" | "Female" | "Unknown" | string;
  description?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  photo?: string | null;
  status: "Lost" | "Found" | "Reunited" | string;
  userId?: number | string | null;
  userFirstName?: string | null;
};

type FormState = {
  pet_name: string;
  pet_type: "Dog" | "Cat";
  gender: "Unknown" | "Male" | "Female";
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  fileUri: string | null;
  status: "Lost";
};

// Helper: Plus Code 
async function getPlusCode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://plus.codes/api?address=${lat},${lon}&email=noreply@demo.com`
    );
    const data = await res.json();
    return (
      data?.plus_code?.global_code ||
      `${lat.toFixed(5)}, ${lon.toFixed(5)}`
    );
  } catch {
    return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  }
}

// Start Lost chat
async function startLostChat(report: LostPetReport, token: string) {
  const reportId = report.reportId;
  let chatId = report.chatId;

  if (!chatId) {
    const chatRes = await fetch(`${API_BASE_URL}/chats/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        chat_type: "lost-found",
        related_entity_id: reportId,
      }),
    });
    if (!chatRes.ok) throw new Error("Failed to create chat");
    const chatData = await chatRes.json();
    chatId = chatData.chatId;

    const updateRes = await fetch(
      `${API_BASE_URL}/lost-found/${reportId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chatId }),
      }
    );
    if (!updateRes.ok) throw new Error("Failed to attach chat to report");
  }

  return chatId!;
}

// Report Lost Pet Modal 
type ReportFormProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: FormState) => Promise<void>;
};

function ReportLostForm({ visible, onClose, onSubmit }: ReportFormProps) {
  const [form, setForm] = useState<FormState>({
    pet_name: "",
    pet_type: "Dog",
    gender: "Unknown",
    description: "",
    location: "",
    latitude: null,
    longitude: null,
    fileUri: null,
    status: "Lost",
  });

  const [submitting, setSubmitting] = useState(false);

  const reset = () =>
    setForm({
      pet_name: "",
      pet_type: "Dog",
      gender: "Unknown",
      description: "",
      location: "",
      latitude: null,
      longitude: null,
      fileUri: null,
      status: "Lost",
    });

  useEffect(() => {
    if (!visible) reset();
  }, [visible]);

  const handlePickImage = async () => {
    const { status } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Permission to access media library is required!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      setForm((p) => ({ ...p, fileUri: result.assets[0].uri }));
    }
  };

  const handleUseCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      alert("Location permission denied");
      return;
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    const plus = await getPlusCode(lat, lon);

    setForm((p) => ({
      ...p,
      latitude: lat,
      longitude: lon,
      location: plus,
    }));
  };

  const submit = async () => {
    if (!form.pet_name.trim()) return alert("Pet name required.");
    setSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to submit report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeaderRow}>
            <Text style={styles.modalTitle}>Report Lost Pet</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 520 }}>
            <Text style={styles.modalLabel}>Pet Name</Text>
            <TextInput
              style={styles.modalInput}
              value={form.pet_name}
              onChangeText={(t) => setForm((p) => ({ ...p, pet_name: t }))}
              placeholder="Pet name"
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Pet Type</Text>
            <View style={styles.pillRow}>
              {(["Dog", "Cat"] as const).map((type) => {
                const active = form.pet_type === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() =>
                      setForm((p) => ({ ...p, pet_type: type }))
                    }
                    style={[
                      styles.pill,
                      active && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        active && styles.pillTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.modalLabel}>Gender</Text>
            <View style={styles.pillRow}>
              {(["Unknown", "Male", "Female"] as const).map((g) => {
                const active = form.gender === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() =>
                      setForm((p) => ({ ...p, gender: g }))
                    }
                    style={[
                      styles.pill,
                      active && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        active && styles.pillTextActive,
                      ]}
                    >
                      {g}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.modalLabel}>Description</Text>
            <TextInput
              style={[
                styles.modalInput,
                { minHeight: 80, textAlignVertical: "top" },
              ]}
              value={form.description}
              onChangeText={(t) =>
                setForm((p) => ({ ...p, description: t }))
              }
              placeholder="Description"
              multiline
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Location / Plus Code</Text>
            <TextInput
              style={styles.modalInput}
              value={form.location}
              onChangeText={(t) => setForm((p) => ({ ...p, location: t }))}
              placeholder="Enter location manually"
              placeholderTextColor="#9ca3af"
            />

            <View style={{ marginTop: 6 }}>
              <Button
                title="Use Current Location"
                variant="ghost"
                onPress={handleUseCurrentLocation}
                style={{ height: 40 }}
              />
            </View>

            {form.latitude && form.longitude ? (
              <Text style={{ marginTop: 6, fontSize: 12, color: "#374151" }}>
                📍 {form.location}
              </Text>
            ) : null}

            <Text style={styles.modalLabel}>Photo (optional)</Text>
            <View style={styles.photoRow}>
              {form.fileUri ? (
                <Image
                  source={{ uri: form.fileUri }}
                  style={styles.photoPreview}
                />
              ) : (
                <View
                  style={[
                    styles.photoPreview,
                    { alignItems: "center", justifyContent: "center" },
                  ]}
                >
                  <Text style={{ fontSize: 12, color: "#9ca3af" }}>
                    No image selected
                  </Text>
                </View>
              )}
              <Button
                title="Choose Image"
                variant="ghost"
                onPress={handlePickImage}
                style={{ height: 40 }}
              />
            </View>
          </ScrollView>

          <View style={styles.modalFooterRow}>
            <Button
              title="Cancel"
              variant="ghost"
              onPress={onClose}
              style={{ flex: 1, height: 40 }}
            />
            <View style={{ width: 8 }} />
            <Button
              title={submitting ? "Submitting..." : "Submit"}
              variant="primary"
              onPress={submitting ? () => {} : submit}
              style={[
                { flex: 1, height: 40 },
                submitting && { opacity: 0.6 },
              ]}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Main Screen
export default function LostFoundScreen() {
  const { token } = useAuthContext();
  const router = useRouter();

  const API_URL = `${API_BASE_URL}/lost-found/`;
  const S3_UPLOAD_URL =
    `${API_BASE_URL}/lost-found/upload-s3?folder=lost-found`;

  const PLACEHOLDER_IMAGE =
    "https://via.placeholder.com/300x300?text=No+Image+Available";

  const [showForm, setShowForm] = useState(false);
  const [showRadiusModal, setShowRadiusModal] = useState(false);
  const [radius, setRadius] = useState(10);

  const [nearby, setNearby] = useState<LostPetReport[]>([]);
  const [allReports, setAllReports] = useState<LostPetReport[]>([]);

  const [loadingNearby, setLoadingNearby] = useState(true);
  const [loadingAll, setLoadingAll] = useState(true);

  // Upload to S3 
  const uploadToS3 = async (fileUri: string | null) => {
    if (!fileUri) return PLACEHOLDER_IMAGE;

    const data = new FormData();
    data.append("file", {
      uri: fileUri,
      name: `lost_${Date.now()}.jpg`,
      type: "image/jpeg",
    } as any);

    const res = await fetch(S3_UPLOAD_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: data,
    });

    if (!res.ok) return PLACEHOLDER_IMAGE;
    const json = await res.json();
    return json.url || PLACEHOLDER_IMAGE;
  };

  // Fetch nearby
  const fetchNearby = useCallback(async () => {
    if (!token) {
      setNearby([]);
      setLoadingNearby(false);
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setNearby([]);
      setLoadingNearby(false);
      return;
    }

    try {
      setLoadingNearby(true);
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      const res = await fetch(
        `${API_URL}nearby?lat=${lat}&lon=${lon}&radius_km=${radius}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!res.ok) throw new Error("Failed to fetch nearby.");
      const data = await res.json();
      setNearby(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn(e);
      setNearby([]);
    } finally {
      setLoadingNearby(false);
    }
  }, [API_URL, radius, token]);

  // Fetch all reports
  const fetchAll = useCallback(async () => {
    if (!token) {
      setAllReports([]);
      setLoadingAll(false);
      return;
    }
    try {
      setLoadingAll(true);
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setAllReports(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn(e);
      setAllReports([]);
    } finally {
      setLoadingAll(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    fetchNearby();
    fetchAll();
  }, [fetchNearby, fetchAll]);

  // Create report
  const handleCreateReport = async (payload: FormState) => {
    if (!token) return alert("Login first.");

    const photoUrl = payload.fileUri
      ? await uploadToS3(payload.fileUri)
      : PLACEHOLDER_IMAGE;

    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...payload,
        photo: photoUrl,
        fileUri: undefined,
      }),
    });

    if (!res.ok) throw new Error("Failed to create report");

    const created: LostPetReport = await res.json();
    setAllReports((prev) => [created, ...prev]);
    await fetchNearby();

    alert("Lost pet report submitted!");
  };

  const StatusChip = (s: string) => {
    if (s === "Reunited") return styles.statusReunited;
    if (s === "Found") return styles.statusFound;
    return styles.statusLost;
  };

  const renderCard = (r: LostPetReport) => (
    <View key={String(r.reportId)} style={styles.card}>
      <Image
        source={{
          uri: r.photo || PLACEHOLDER_IMAGE,
        }}
        style={styles.cardImage}
      />
      <View style={[styles.statusBadge, StatusChip(r.status)]}>
        <Text style={styles.statusBadgeText}>{r.status}</Text>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>
          {r.pet_name || "Unknown"}{" "}
          <Text style={styles.cardSub}>({r.pet_type})</Text>
        </Text>
        <Text style={styles.cardMeta}>{r.gender}</Text>

        {!!r.description && (
          <Text style={styles.cardText} numberOfLines={2}>
            {r.description}
          </Text>
        )}

        {!!r.location && (
          <Text style={styles.cardLocation} numberOfLines={1}>
            📍 {r.location}
          </Text>
        )}

        <Button
          title="Open Chat"
          variant="primary"
          onPress={async () => {
            if (!token) return alert("Login first.");
            const chatId = await startLostChat(r, token);
            router.push({
              pathname: "/lost-found/[chatId]" as any,
              params: { chatId: String(chatId) },
            });
          }}
          style={{ height: 40, marginTop: 8 }}
        />
      </View>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32 }}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroIconWrapper}>
            <UserSearch size={48} color="#020617" />
          </View>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroTitle}>
              Lost or Found a Pet? – Help them find their way home
            </Text>
            <Text style={styles.heroSubtitle}>
              Join a community of animal lovers working together to reunite pets.
            </Text>

            <View style={styles.heroButtonsRow}>
              <Button
                title="Report Lost Pet"
                variant="primary"
                onPress={() => setShowForm(true)}
                style={{ flex: 1, height: 44 }}
              />
              <View style={{ width: 8 }} />
              <Button
                title="Nearby Search"
                variant="ghost"
                onPress={() => setShowRadiusModal(true)}
                style={{ flex: 1, height: 44 }}
              />
            </View>
          </View>
        </View>

        {/* Nearby */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>
            <Search size={16} /> Nearby Lost Pets
          </Text>

          {loadingNearby && (
            <View style={{ marginTop: 8, alignItems: "center" }}>
              <ActivityIndicator />
            </View>
          )}

          {!loadingNearby && nearby.length === 0 ? (
            <Text style={{ marginTop: 6, color: "#111827" }}>
              No nearby reports found.
            </Text>
          ) : (
            nearby.map(renderCard)
          )}
        </View>

        {/* All */}
        <View style={[styles.sectionContainer, { backgroundColor: "#fef9c3" }]}>
          <Text style={styles.sectionTitle}>🐾 All Missing Pets</Text>

          {loadingAll && (
            <View style={{ marginTop: 8, alignItems: "center" }}>
              <ActivityIndicator />
            </View>
          )}

          {!loadingAll && allReports.length === 0 ? (
            <Text style={{ marginTop: 6, color: "#111827" }}>
              No reports yet.
            </Text>
          ) : (
            allReports.map(renderCard)
          )}
        </View>
      </ScrollView>

      <ReportLostForm
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreateReport}
      />

      {/* Radius Modal */}
      <Modal visible={showRadiusModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.advancedCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Nearby Search</Text>
              <Pressable onPress={() => setShowRadiusModal(false)}>
                <X size={18} color="#111827" />
              </Pressable>
            </View>

            <Text style={styles.modalLabel}>Radius (km)</Text>
            <TextInput
              value={String(radius)}
              onChangeText={(v) => {
                const n = Number(v);
                if (!isNaN(n)) setRadius(n);
              }}
              keyboardType="numeric"
              style={styles.modalInput}
            />

            <View style={styles.modalFooterRow}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setShowRadiusModal(false)}
                style={{ flex: 1, height: 40 }}
              />
              <View style={{ width: 8 }} />
              <Button
                title="Apply"
                variant="primary"
                onPress={async () => {
                  setShowRadiusModal(false);
                  await fetchNearby();
                }}
                style={{ flex: 1, height: 40 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

// Styles 
const styles = StyleSheet.create({
  hero: {
    marginHorizontal: 12,
    marginBottom: 16,
    padding: 16,
    borderRadius: 24,
    backgroundColor: "#facc15",
    flexDirection: "row",
    gap: 12,
  },
  heroIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 24,
    backgroundColor: "rgba(249,250,251,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTextCol: { flex: 1 },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  heroSubtitle: { fontSize: 13, color: "#111827" },
  heroButtonsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  sectionContainer: {
    marginTop: 20,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#e5e7eb",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },

  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 10,
  },
  cardImage: { width: "100%", height: 200 },
  statusBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
  },
  statusLost: { backgroundColor: "#fecaca" },
  statusFound: { backgroundColor: "#bfdbfe" },
  statusReunited: { backgroundColor: "#bbf7d0" },

  cardBody: { padding: 12 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  cardSub: { fontSize: 13, color: "#6b7280" },
  cardMeta: { fontSize: 12, color: "#374151", marginTop: 2 },
  cardText: { fontSize: 13, color: "#111827", marginTop: 4 },
  cardLocation: { fontSize: 12, color: "#4b5563", marginTop: 4 },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    padding: 16,
  },
  advancedCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    padding: 16,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginTop: 8,
    marginBottom: 4,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: "#111827",
  },
  modalFooterRow: { flexDirection: "row", marginTop: 12 },

  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: "#e5e7eb",
  },
  pillActive: { backgroundColor: "#16a34a" },
  pillText: { fontSize: 12, fontWeight: "600", color: "#111827" },
  pillTextActive: { color: "#f9fafb" },

  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  photoPreview: {
    width: 90,
    height: 70,
    borderRadius: 10,
    backgroundColor: "#e5e7eb",
  },
});
