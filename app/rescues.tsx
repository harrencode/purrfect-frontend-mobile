import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import {
  HeartHandshake,
  MapPin,
  PawPrint,
  X
} from "lucide-react-native";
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

import { useRouter } from "expo-router";
import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { API_BASE_URL } from "../src/config/env";
import { useAuthContext } from "../src/context/AuthContext";


// Types 
type RescueMission = {
  reportId: string | number;
  chatId?: string | number | null;
  alert_type: "Critical" | "High" | "Medium" | "Low" | string;
  status: "Pending" | "InProgress" | "Completed" | string;
  location?: string;
  description?: string;
  distance_km?: number;
  photo?: string | null;
  userFirstName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

type ButtonLoadingState = Record<string | number, boolean>;

// Helper to fetch plus code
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

// Start / join rescue chat
// async function startRescueChat(
//   mission: RescueMission,
//   token: string
// ): Promise<void> {
//   const API_URL = `${API_BASE_URL}/rescue-rep/`;
//   const reportId = mission.reportId;
//   let chatId = mission.chatId;

//   // 1. Create chat if missing
//   if (!chatId) {
//     const chatRes = await fetch(`${API_BASE_URL}/chats/`, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({
//         chat_type: "rescue",
//         related_entity_id: reportId,
//       }),
//     });

//     if (!chatRes.ok) throw new Error("Failed to create chat");
//     const chatData = await chatRes.json();
//     chatId = chatData.chatId;

//     // 2. Update report with chat_id & maybe status
//     const updateBody =
//       mission.status === "Pending"
//         ? { chat_id: chatId, status: "InProgress" }
//         : { chat_id: chatId };

//     const updateRes = await fetch(`${API_URL}${reportId}`, {
//       method: "PUT",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify(updateBody),
//     });

//     if (!updateRes.ok) throw new Error("Failed to update report");
//   } else if (mission.status === "Pending") {
//     const updateRes = await fetch(`${API_URL}${reportId}`, {
//       method: "PUT",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({ status: "InProgress" }),
//     });
//     if (!updateRes.ok) throw new Error("Failed to update status");
//   }

//   // Later: navigate to a chat screen using chatId
//   console.log("Rescue chat ready. chatId =", chatId);
// }

// Start / join rescue chat
async function startRescueChat(
  mission: RescueMission,
  token: string
): Promise<string | number> {
  const API_URL = `${API_BASE_URL}/rescue-rep/`;
  const reportId = mission.reportId;
  let chatId = mission.chatId;

  // Create chat if missing
  if (!chatId) {
    const chatRes = await fetch(`${API_BASE_URL}/chats/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        chat_type: "rescue",
        related_entity_id: reportId,
      }),
    });

    if (!chatRes.ok) throw new Error("Failed to create chat");
    const chatData = await chatRes.json();
    chatId = chatData.chatId;

    // Update report with chat_id & maybe status
    const updateBody =
      mission.status === "Pending"
        ? { chat_id: chatId, status: "InProgress" }
        : { chat_id: chatId };

    const updateRes = await fetch(`${API_URL}${reportId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updateBody),
    });

    if (!updateRes.ok) throw new Error("Failed to update report");
  } else if (mission.status === "Pending") {
    const updateRes = await fetch(`${API_URL}${reportId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "InProgress" }),
    });
    if (!updateRes.ok) throw new Error("Failed to update status");
  }

  console.log("Rescue chat ready. chatId =", chatId);
  return chatId!;
}




// Rescue Report Modal 
type RescueReportFormProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    location: string;
    plus_code: string;
    latitude: number | null;
    longitude: number | null;
    description: string;
    alert_type: string;
    photo: string | null;
    status: string;
  }) => Promise<void>;
};

function RescueReportForm({ visible, onClose, onSubmit }: RescueReportFormProps) {
  const [location, setLocation] = useState("");
  const [coords, setCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [description, setDescription] = useState("");
  const [alertType, setAlertType] = useState<"Critical" | "High" | "Medium" | "Low">("Medium");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const placeholderImage =
    "https://via.placeholder.com/400x300?text=No+Image";

  const resetForm = () => {
    setLocation("");
    setCoords({ lat: null, lon: null });
    setDescription("");
    setAlertType("Medium");
    setPhotoUri(null);
  };

  useEffect(() => {
    if (!visible) resetForm();
  }, [visible]);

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

    setCoords({ lat, lon });
    setLocation(plus);
  };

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
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      alert("Please describe the situation.");
      return;
    }

    setSubmitting(true);
    let finalPhotoUrl: string | null = null;

    try {
      const token = ""; //  token passed indirectly via onSubmit -> API
      
      finalPhotoUrl = photoUri || placeholderImage;

      await onSubmit({
        location: location || "Unknown location",
        plus_code: location || "",
        latitude: coords.lat,
        longitude: coords.lon,
        description,
        alert_type: alertType,
        photo: finalPhotoUrl,
        status: "Pending",
      });

      onClose();
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to submit rescue report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeaderRow}>
            <Text style={styles.modalTitle}>Report a Rescue</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 480 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {/* Location row */}
            <Text style={styles.modalLabel}>Location / Plus Code</Text>
            <TextInput
              placeholder="Type a Plus Code or description"
              value={location}
              onChangeText={setLocation}
              style={styles.modalInput}
              placeholderTextColor="#9ca3af"
            />

            <View style={styles.modalButtonRow}>
              <Button
                title="Use current location"
                variant="primary"
                onPress={handleUseCurrentLocation}
                style={{ flex: 1, height: 40 }}
              />
            </View>

            {/* Description */}
            <Text style={styles.modalLabel}>Description</Text>
            <TextInput
              placeholder="Describe the situation (injured animal, trapped pet, etc.)"
              value={description}
              onChangeText={setDescription}
              style={[styles.modalInput, { minHeight: 90, textAlignVertical: "top" }]}
              multiline
              placeholderTextColor="#9ca3af"
            />

            {/* Alert level */}
            <Text style={styles.modalLabel}>Alert Level</Text>
            <View style={styles.alertTypeRow}>
              {(["Critical", "High", "Medium", "Low"] as const).map((level) => {
                const active = alertType === level;
                return (
                  <Pressable
                    key={level}
                    onPress={() => setAlertType(level)}
                    style={[
                      styles.alertPill,
                      active && styles.alertPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.alertPillText,
                        active && styles.alertPillTextActive,
                      ]}
                    >
                      {level}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Image picker */}
            <Text style={styles.modalLabel}>Photo (optional)</Text>
            <View style={styles.photoRow}>
              {photoUri ? (
                <Image
                  source={{ uri: photoUri }}
                  style={styles.photoPreview}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.photoPreview, { alignItems: "center", justifyContent: "center" }]}>
                  <Text style={{ color: "#9ca3af", fontSize: 12 }}>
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
                // when submitting, no-op + faded style
                onPress={submitting ? () => {} : handleSubmit}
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

// Missions List Section (All Rescue Missions)
type MissionsListProps = {
  title: string;
  missions: RescueMission[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void> | void;
};

function MissionsListSection({
  title,
  missions,
  loading,
  error,
  onRefresh,
}: MissionsListProps) {
  const { token } = useAuthContext();
  const router = useRouter(); 
  const [buttonLoading, setButtonLoading] = useState<ButtonLoadingState>({});
  const [selectedMission, setSelectedMission] = useState<RescueMission | null>(
    null
  );

  const handleStartRescue = async (mission: RescueMission) => {
    if (!token) {
      alert("Login first to join a rescue.");
      return;
    }

    setButtonLoading((prev) => ({ ...prev, [mission.reportId]: true }));
    try {
      const chatId = await startRescueChat(mission, token);   // get chatId
      await onRefresh();

      //  Navigate to chat screen: app/chats/[chatId].tsx
      router.push({
        pathname: "/chats/[chatId]" as any,
        params: { chatId: String(chatId) },
      });
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to start/join rescue.");
    } finally {
      setButtonLoading((prev) => ({ ...prev, [mission.reportId]: false }));
    }
  };

  return (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {loading && (
        <View style={{ marginTop: 8, alignItems: "center" }}>
          <ActivityIndicator />
          <Text style={{ color: "#111827", marginTop: 4 }}>Loading...</Text>
        </View>
      )}

      {!loading && !!error && (
        <Text style={{ color: "#b91c1c", marginTop: 8 }}>{error}</Text>
      )}

      {!loading && !error && missions.length === 0 && (
        <Text style={{ color: "#111827", marginTop: 8 }}>
          No missions found.
        </Text>
      )}

      {!loading &&
        !error &&
        missions.length > 0 &&
        missions.map((mission) => {
          const isProcessing = !!buttonLoading[mission.reportId];

          return (
            <View key={String(mission.reportId)} style={styles.missionCard}>
              {/* Badges row */}
              <View style={styles.missionHeaderRow}>
                <View
                  style={[
                    styles.alertBadge,
                    mission.alert_type === "Critical"
                      ? { backgroundColor: "#dc2626" }
                      : mission.alert_type === "High"
                      ? { backgroundColor: "#facc15" }
                      : { backgroundColor: "#9ca3af" },
                  ]}
                >
                  <Text style={styles.alertBadgeText}>
                    {mission.alert_type} Alert
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    mission.status === "Pending"
                      ? { backgroundColor: "#ef4444" }
                      : mission.status === "InProgress"
                      ? { backgroundColor: "#fde047" }
                      : { backgroundColor: "#22c55e" },
                  ]}
                >
                  <Text style={styles.statusBadgeText}>{mission.status}</Text>
                </View>
              </View>

              {/* Location */}
              {mission.location && (
                <View style={styles.missionRow}>
                  <MapPin size={14} color="#b91c1c" style={{ marginTop: 2 }} />
                  <Text style={styles.missionText}>{mission.location}</Text>
                </View>
              )}

              {/* Description */}
              {mission.description && (
                <View style={styles.missionRow}>
                  <PawPrint size={14} color="#111827" style={{ marginTop: 2 }} />
                  <Text style={styles.missionText}>{mission.description}</Text>
                </View>
              )}

              {/* Distance (if available) */}
              {mission.distance_km != null && (
                <Text style={styles.distanceText}>
                  🐾 {mission.distance_km.toFixed(1)} km away
                </Text>
              )}

              {/* Buttons */}
              <View style={styles.missionButtonRow}>
                <Button
                  title={isProcessing ? "Processing..." : "Start / Join"}
                  variant="primary"
                  onPress={isProcessing ? () => {} : () => handleStartRescue(mission)}
                  style={[
                    { flex: 1, height: 40 },
                    isProcessing && { opacity: 0.6 },
                  ]}
                />


                <View style={{ width: 8 }} />
                <Button
                  title="More details"
                  variant="ghost"
                  onPress={() => setSelectedMission(mission)}
                  style={{ flex: 1, height: 40 }}
                />
              </View>

              <Text style={styles.reportedByText}>
                Reported by – {mission.userFirstName || "Unknown"}
              </Text>
            </View>
          );
        })}

      {/* Details Modal */}
      <Modal
        visible={!!selectedMission}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMission(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailsCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Mission Details</Text>
              <Pressable onPress={() => setSelectedMission(null)}>
                <X size={18} color="#111827" />
              </Pressable>
            </View>

            {selectedMission?.photo && (
              <Image
                source={{
                  uri: selectedMission.photo.startsWith("http")
                    ? selectedMission.photo
                    : `${API_BASE_URL}${selectedMission.photo}`,
                }}
                style={styles.detailsImage}
                resizeMode="cover"
              />
            )}

            <ScrollView style={{ maxHeight: 260 }}>
              <Text style={styles.detailsLabel}>Location</Text>
              <Text style={styles.detailsText}>
                {selectedMission?.location || "N/A"}
              </Text>

              <Text style={styles.detailsLabel}>Description</Text>
              <Text style={styles.detailsText}>
                {selectedMission?.description || "N/A"}
              </Text>

              <Text style={styles.detailsLabel}>Status</Text>
              <Text style={styles.detailsText}>
                {selectedMission?.status || "N/A"}
              </Text>

              <Text style={styles.detailsLabel}>Reported by</Text>
              <Text style={styles.detailsText}>
                {selectedMission?.userFirstName || "Unknown"}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Main Screen 
export default function RescuesScreen() {
  const { token } = useAuthContext();

  const [showForm, setShowForm] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [radius, setRadius] = useState(10);

  const [missions, setMissions] = useState<RescueMission[]>([]);
  const [nearby, setNearby] = useState<RescueMission[]>([]);

  const [loadingMissions, setLoadingMissions] = useState(true);
  const [loadingNearby, setLoadingNearby] = useState(true);

  const [errorMissions, setErrorMissions] = useState<string | null>(null);
  const [errorNearby, setErrorNearby] = useState<string | null>(null);

  const API_URL = `${API_BASE_URL}/rescue-rep/`;

  const fetchMissions = useCallback(async () => {
    if (!token) {
      setMissions([]);
      setLoadingMissions(false);
      setErrorMissions("Login to see your missions.");
      return;
    }

    try {
      setLoadingMissions(true);
      setErrorMissions(null);

      const res = await fetch(API_URL, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
      const data = await res.json();
      setMissions(data || []);
    } catch (e: any) {
      setErrorMissions(e?.message || "Failed to load missions.");
      setMissions([]);
    } finally {
      setLoadingMissions(false);
    }
  }, [API_URL, token]);

  const fetchNearby = useCallback(async () => {
    if (!token) {
      setNearby([]);
      setErrorNearby("Login to see nearby rescue missions.");
      setLoadingNearby(false);
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setNearby([]);
      setErrorNearby("Location permission denied.");
      setLoadingNearby(false);
      return;
    }

    try {
      setLoadingNearby(true);
      setErrorNearby(null);

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      const res = await fetch(
        `${API_URL}nearby?lat=${lat}&lon=${lon}&radius_km=${radius}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (!res.ok) throw new Error(`Failed to fetch nearby: ${res.status}`);
      const data = await res.json();
      setNearby(data || []);
    } catch (e: any) {
      console.warn(e);
      setNearby([]);
      setErrorNearby(e?.message || "Could not load nearby missions.");
    } finally {
      setLoadingNearby(false);
    }
  }, [API_URL, token, radius]);

  useEffect(() => {
    fetchMissions();
    fetchNearby();
  }, [fetchMissions, fetchNearby]);

  const handleCreateRescueReport = async (payload: {
    location: string;
    plus_code: string;
    latitude: number | null;
    longitude: number | null;
    description: string;
    alert_type: string;
    photo: string | null;
    status: string;
  }) => {
    if (!token) {
      alert("You must login first.");
      return;
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`Failed to create report: ${res.status}`);
      const newReport = await res.json();

      setMissions((prev) => [newReport, ...prev]);
      await fetchNearby();

      alert("Rescue report submitted successfully!");
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Error submitting rescue report.");
    }
  };

  const pageLoading = loadingMissions || loadingNearby;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroIconWrapper}>
            <HeartHandshake size={48} color="#020617" />
          </View>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroTitle}>
              Rescue, Heal, Hope – Every Life Matters
            </Text>
            <Text style={styles.heroSubtitle}>
              Every rescue begins with someone who cares.{"\n"}Use AI-assisted
              tools to find and coordinate help faster.
            </Text>

            <View style={styles.heroButtonsRow}>
              <Button
                title="Report a Rescue"
                variant="primary"
                onPress={() => setShowForm(true)}
                style={{ flex: 1, height: 44 }}
              />
              <View style={{ width: 8 }} />
              <Button
                title="🔍 Advanced Search"
                variant="ghost"
                onPress={() => setShowAdvanced(true)}
                style={{ flex: 1, height: 44 }}
              />

            </View>
          </View>
        </View>

        {pageLoading && (
          <View style={{ marginVertical: 12, alignItems: "center" }}>
            <ActivityIndicator />
            <Text style={{ color: "#e5e7eb", marginTop: 4 }}>
              Loading rescues...
            </Text>
          </View>
        )}

        {/* Nearby Missions */}
        <MissionsListSection
          title="Rescue Missions Near You"
          missions={nearby}
          loading={loadingNearby}
          error={errorNearby}
          onRefresh={fetchNearby}
        />

        {/* All Missions */}
        <MissionsListSection
          title="All Rescue Missions"
          missions={missions}
          loading={loadingMissions}
          error={errorMissions}
          onRefresh={fetchMissions}
        />
      </ScrollView>

      {/* Report Rescue Form */}
      <RescueReportForm
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreateRescueReport}
      />

      {/* Advanced Search Modal (radius only) */}
      <Modal visible={showAdvanced} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.advancedCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Advanced Search</Text>
              <Pressable onPress={() => setShowAdvanced(false)}>
                <X size={18} color="#111827" />
              </Pressable>
            </View>

            <Text style={styles.modalLabel}>Search radius (km)</Text>
            <TextInput
              value={String(radius)}
              onChangeText={(val) => {
                const parsed = Number(val);
                if (!isNaN(parsed)) setRadius(parsed);
              }}
              keyboardType="numeric"
              style={styles.modalInput}
            />

            <View style={styles.modalFooterRow}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setShowAdvanced(false)}
                style={{ flex: 1, height: 40 }}
              />
              <View style={{ width: 8 }} />
              <Button
                title="Apply"
                variant="primary"
                onPress={async () => {
                  setShowAdvanced(false);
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
    backgroundColor: "#f97316",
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
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 13,
    color: "#fefce8",
  },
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
    color: "#9b6241",
    marginBottom: 8,
  },
  missionCard: {
    backgroundColor: "#c6b29f",
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
  },
  missionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  alertBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  alertBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
  },
  missionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginBottom: 4,
  },
  missionText: {
    flex: 1,
    fontSize: 13,
    color: "#111827",
  },
  distanceText: {
    fontSize: 12,
    color: "#1f2937",
    marginTop: 2,
    marginBottom: 4,
  },
  missionButtonRow: {
    flexDirection: "row",
    marginTop: 6,
    marginBottom: 6,
  },
  reportedByText: {
    fontSize: 11,
    color: "#111827",
    fontWeight: "500",
  },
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
    maxWidth: 400,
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
  modalButtonRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  modalFooterRow: {
    flexDirection: "row",
    marginTop: 12,
  },
  alertTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  alertPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: "#e5e7eb",
  },
  alertPillActive: {
    backgroundColor: "#16a34a",
  },
  alertPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#111827",
  },
  alertPillTextActive: {
    color: "#f9fafb",
  },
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
  detailsCard: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    padding: 16,
  },
  detailsImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    marginBottom: 8,
  },
  detailsLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginTop: 8,
  },
  detailsText: {
    fontSize: 13,
    color: "#111827",
    marginTop: 2,
  },
});
