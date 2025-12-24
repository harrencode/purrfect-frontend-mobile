import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { PawPrint, X } from "lucide-react-native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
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
type Pet = {
  pet_id?: number;
  owner_id?: number;
  name: string;
  species: string;
  size: "small" | "medium" | "large" | string;
  temperament: string;
  activity_level: string;
  age: number;
  gender: string;
  color: string;
  description: string;
  images: string[];
};

type AdoptionReq = {
  id: number;
  status: "Pending" | "InProgress" | "Completed" | string;
  description?: string | null;
  chat_id?: string | number | null;
  pet: Pet;
};

type RecommendedPet = { pet_id: number };

type Preferences = {
  preferred_species: string;
  preferred_size: string;
  temperament: string;
  activity_level: string;
  min_age: number;
  max_age: number;
};

// ---------- Start / join adoption chat (shared) ----------
async function startAdoptionChat(req: AdoptionReq, token: string) {
  const reportId = req.id;
  let chatId = req.chat_id;

  // 1. Create chat if missing
  if (!chatId) {
    const chatRes = await fetch(`${API_BASE_URL}/chats/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        chat_type: "adoption",
        related_entity_id: reportId,
      }),
    });

    if (!chatRes.ok) throw new Error("Failed to create chat");
    const chatData = await chatRes.json();
    chatId = chatData.chatId;

    // 2. Update adoption req with chat_id
    const updateRes = await fetch(
      `${API_BASE_URL}/adoption_reqs/${reportId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ chat_id: chatId }),
      }
    );

    if (!updateRes.ok) throw new Error("Failed to update adoption req.");
  }

  return chatId!;
}

// List for Adoption Modal 
type AdoptionFormProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    description: string;
    pet: Pet;
    pickedImageUri: string | null;
  }) => Promise<void>;
};

function AdoptionRequestForm({ visible, onClose, onSubmit }: AdoptionFormProps) {
  const [description, setDescription] = useState("");
  const [pet, setPet] = useState<Pet>({
    name: "",
    species: "Dog",
    size: "small",
    temperament: "calm",
    activity_level: "low",
    age: 0,
    gender: "Unknown",
    color: "",
    description: "",
    images: [],
  });

  const [pickedImageUri, setPickedImageUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setDescription("");
    setPet({
      name: "",
      species: "Dog",
      size: "small",
      temperament: "calm",
      activity_level: "low",
      age: 0,
      gender: "Unknown",
      color: "",
      description: "",
      images: [],
    });
    setPickedImageUri(null);
  };

  useEffect(() => {
    if (!visible) resetForm();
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
      setPickedImageUri(result.assets[0].uri);
    }
  };

  const setPetField = (key: keyof Pet, val: any) =>
    setPet((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async () => {
    if (!pet.name.trim()) {
      alert("Pet name is required.");
      return;
    }
    if (!description.trim()) {
      alert("Overall description is required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ description, pet, pickedImageUri });
      onClose();
    } catch (e: any) {
      console.warn(e);
      alert(e?.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeaderRow}>
            <Text style={styles.modalTitle}>🐕 List Your Pet for Adoption</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 520 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            <Text style={styles.modalLabel}>Overall Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the reason for listing..."
              style={[styles.modalInput, { minHeight: 90, textAlignVertical: "top" }]}
              multiline
              placeholderTextColor="#9ca3af"
            />

            <View style={styles.separator} />
            <Text style={styles.subheading}>Pet Information</Text>

            <Text style={styles.modalLabel}>Pet Name</Text>
            <TextInput
              value={pet.name}
              onChangeText={(t) => setPetField("name", t)}
              placeholder="Enter pet name"
              style={styles.modalInput}
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Species</Text>
            <TextInput
              value={pet.species}
              onChangeText={(t) => setPetField("species", t)}
              placeholder="Dog / Cat / Bird / ..."
              style={styles.modalInput}
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Color</Text>
            <TextInput
              value={pet.color}
              onChangeText={(t) => setPetField("color", t)}
              placeholder="Color"
              style={styles.modalInput}
              placeholderTextColor="#9ca3af"
            />

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Age (years)</Text>
                <TextInput
                  value={String(pet.age)}
                  onChangeText={(v) => setPetField("age", Number(v) || 0)}
                  keyboardType="numeric"
                  placeholder="e.g. 3"
                  style={styles.modalInput}
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Gender</Text>
                <TextInput
                  value={pet.gender}
                  onChangeText={(t) => setPetField("gender", t)}
                  placeholder="Male / Female / Unknown"
                  style={styles.modalInput}
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Size</Text>
                <TextInput
                  value={pet.size}
                  onChangeText={(t) => setPetField("size", t)}
                  placeholder="small / medium / large"
                  style={styles.modalInput}
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.modalLabel}>Temperament</Text>
                <TextInput
                  value={pet.temperament}
                  onChangeText={(t) => setPetField("temperament", t)}
                  placeholder="calm / playful / ..."
                  style={styles.modalInput}
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>

            <Text style={styles.modalLabel}>Activity Level</Text>
            <TextInput
              value={pet.activity_level}
              onChangeText={(t) => setPetField("activity_level", t)}
              placeholder="low / moderate / high"
              style={styles.modalInput}
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Pet Description</Text>
            <TextInput
              value={pet.description}
              onChangeText={(t) => setPetField("description", t)}
              placeholder="Brief personality & needs..."
              style={[styles.modalInput, { minHeight: 70, textAlignVertical: "top" }]}
              multiline
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.modalLabel}>Photo (optional)</Text>
            <View style={styles.photoRow}>
              {pickedImageUri ? (
                <Image source={{ uri: pickedImageUri }} style={styles.photoPreview} />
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

// Preferences Modal 
type PrefModalProps = {
  visible: boolean;
  onClose: () => void;
  prefs: Preferences;
  setPrefs: React.Dispatch<React.SetStateAction<Preferences>>;
  onSave: () => Promise<void>;
  saving: boolean;
};

function PreferencesModal({
  visible,
  onClose,
  prefs,
  setPrefs,
  onSave,
  saving,
}: PrefModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeaderRow}>
            <Text style={styles.modalTitle}>Update My Preferences</Text>
            <Pressable onPress={onClose}>
              <X size={18} color="#111827" />
            </Pressable>
          </View>

          <Text style={styles.modalLabel}>Species</Text>
          <TextInput
            value={prefs.preferred_species}
            onChangeText={(t) =>
              setPrefs((p) => ({ ...p, preferred_species: t }))
            }
            placeholder="dog / cat / any"
            style={styles.modalInput}
          />

          <Text style={styles.modalLabel}>Size</Text>
          <TextInput
            value={prefs.preferred_size}
            onChangeText={(t) =>
              setPrefs((p) => ({ ...p, preferred_size: t }))
            }
            placeholder="small / medium / large / any"
            style={styles.modalInput}
          />

          <Text style={styles.modalLabel}>Temperament</Text>
          <TextInput
            value={prefs.temperament}
            onChangeText={(t) =>
              setPrefs((p) => ({ ...p, temperament: t }))
            }
            placeholder="calm / playful / any"
            style={styles.modalInput}
          />

          <Text style={styles.modalLabel}>Activity Level</Text>
          <TextInput
            value={prefs.activity_level}
            onChangeText={(t) =>
              setPrefs((p) => ({ ...p, activity_level: t }))
            }
            placeholder="low / moderate / high / any"
            style={styles.modalInput}
          />

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalLabel}>Min age</Text>
              <TextInput
                value={String(prefs.min_age)}
                onChangeText={(t) =>
                  setPrefs((p) => ({ ...p, min_age: Number(t) || 0 }))
                }
                keyboardType="numeric"
                style={styles.modalInput}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalLabel}>Max age</Text>
              <TextInput
                value={String(prefs.max_age)}
                onChangeText={(t) =>
                  setPrefs((p) => ({ ...p, max_age: Number(t) || 0 }))
                }
                keyboardType="numeric"
                style={styles.modalInput}
              />
            </View>
          </View>

          <View style={styles.modalFooterRow}>
            <Button
              title="Cancel"
              variant="ghost"
              onPress={onClose}
              style={{ flex: 1, height: 40 }}
            />
            <View style={{ width: 8 }} />
            <Button
              title={saving ? "Saving..." : "Save"}
              variant="primary"
              onPress={saving ? () => {} : onSave}
              style={[
                { flex: 1, height: 40, backgroundColor: "#f97316" },
                saving && { opacity: 0.6 },
              ]}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Main Screen 
export default function AdoptsScreen() {
  const { token } = useAuthContext();
  const router = useRouter();

  const [showForm, setShowForm] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);

  const [adoptionReqs, setAdoptionReqs] = useState<AdoptionReq[]>([]);
  const [myAdoptionReqs, setMyAdoptionReqs] = useState<AdoptionReq[]>([]);
  const [recommendedPets, setRecommendedPets] = useState<RecommendedPet[]>([]);

  const [loadingAll, setLoadingAll] = useState(true);
  const [loadingMine, setLoadingMine] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(true);

  const [prefs, setPrefs] = useState<Preferences>({
    preferred_species: "any",
    preferred_size: "any",
    temperament: "any",
    activity_level: "any",
    min_age: 0,
    max_age: 0,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const fetchRecommendedPets = useCallback(
    async (top_k = 4) => {
      if (!token) {
        setRecommendedPets([]);
        setLoadingRecs(false);
        return;
      }
      try {
        setLoadingRecs(true);
        const res = await fetch(
          `${API_BASE_URL}/recommend/?top_k=${top_k}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error("Failed to fetch recommendations");
        const data = await res.json();
        setRecommendedPets(data.recommendations || []);
      } catch (e) {
        console.warn(e);
        setRecommendedPets([]);
      } finally {
        setLoadingRecs(false);
      }
    },
    [token]
  );

  const fetchAllReqs = useCallback(async () => {
    if (!token) {
      setAdoptionReqs([]);
      setLoadingAll(false);
      return;
    }
    try {
      setLoadingAll(true);
      const res = await fetch(`${API_BASE_URL}/adoption_reqs/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setAdoptionReqs(data || []);
    } finally {
      setLoadingAll(false);
    }
  }, [token]);

  const fetchMyReqs = useCallback(async () => {
    if (!token) {
      setMyAdoptionReqs([]);
      setLoadingMine(false);
      return;
    }
    try {
      setLoadingMine(true);
      const res = await fetch(`${API_BASE_URL}/adoption_reqs/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMyAdoptionReqs(data || []);
    } finally {
      setLoadingMine(false);
    }
  }, [token]);

  const fetchPrefs = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch preferences");
      const data = await res.json();
      setPrefs({
        preferred_species: data.preferred_species || "any",
        preferred_size: data.preferred_size || "any",
        temperament: data.temperament || "any",
        activity_level: data.activity_level || "any",
        min_age: data.min_age || 0,
        max_age: data.max_age || 0,
      });
      setShowPrefs(true);
    } catch (e) {
      console.warn(e);
      alert("Could not load preferences.");
    }
  };

  useEffect(() => {
    fetchRecommendedPets();
    fetchAllReqs();
    fetchMyReqs();
  }, [fetchRecommendedPets, fetchAllReqs, fetchMyReqs]);

  const handleSavePrefs = async () => {
    if (!token) return;
    try {
      setSavingPrefs(true);
      const res = await fetch(`${API_BASE_URL}/users/preferences`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) throw new Error("Failed to update preferences");
      alert("Preferences updated!");
      setShowPrefs(false);
      await fetchRecommendedPets();
    } finally {
      setSavingPrefs(false);
    }
  };

  async function uploadPetImage(petId: number, imageUri: string) {
    const data = new FormData();
    data.append("file", {
      uri: imageUri,
      name: `pet_${Date.now()}.jpg`,
      type: "image/jpeg",
    } as any);

    const res = await fetch(
      `${API_BASE_URL}/pets/${petId}/upload-image`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: data,
      }
    );

    if (!res.ok) throw new Error("Image upload failed");
    return await res.json();
  }

  const handleCreateReq = async (payload: {
    description: string;
    pet: Pet;
    pickedImageUri: string | null;
  }) => {
    if (!token) {
      alert("Login first.");
      return;
    }

    // Create request
    const res = await fetch(`${API_BASE_URL}/adoption_reqs/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        description: payload.description,
        pet: {
          ...payload.pet,
          images:
            payload.pickedImageUri == null
              ? ["https://placehold.co/300x300?text=No+Image"]
              : [],
        },
      }),
    });

    if (!res.ok) throw new Error("Failed to create adoption request");
    const created: AdoptionReq = await res.json();

    // Upload optional image to backend
    if (payload.pickedImageUri && created.pet.pet_id) {
      try {
        const up = await uploadPetImage(
          created.pet.pet_id,
          payload.pickedImageUri
        );
        created.pet.images = [up.url];
      } catch (e) {
        console.warn("upload failed", e);
      }
    }

    // refresh lists
    await fetchAllReqs();
    await fetchMyReqs();
    await fetchRecommendedPets();
    alert("Adoption request created!");
  };

  const safe = <T,>(obj: any, path: (string | number)[], fallback: T): T =>
    path.reduce((a, k) => (a && a[k] != null ? a[k] : fallback), obj);

  const StatusStyles = (status: string) => {
    if (status === "Completed")
      return { bg: "#bbf7d0", text: "#166534" };
    if (status === "Pending")
      return { bg: "#fef9c3", text: "#854d0e" };
    return { bg: "#bfdbfe", text: "#1e3a8a" };
  };

  const renderCard = (req: AdoptionReq, tint: string) => {
    const s = StatusStyles(req.status);
    return (
      <View key={req.id} style={styles.card}>
        <Image
          source={{
            uri:
              req.pet.images?.[0] ||
              "https://placehold.co/300x300?text=No+Image",
          }}
          style={styles.cardImage}
        />

        <View style={[styles.speciesBadge, { backgroundColor: tint }]}>
          <Text style={styles.speciesBadgeText}>
            {req.pet.species || "Pet"}
          </Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: s.text }}>
            {req.status}
          </Text>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>
            {req.pet.name || "Unknown"}{" "}
            <Text style={styles.cardSub}>
              ({req.pet.species || "Pet"})
            </Text>
          </Text>

          <Text style={styles.cardMeta}>
            {req.pet.gender || "Unknown"} • {req.pet.age || 0} yrs
          </Text>

          {!!req.pet.description && (
            <Text numberOfLines={2} style={styles.cardText}>
              {req.pet.description}
            </Text>
          )}

          {!!req.description && (
            <Text numberOfLines={2} style={styles.cardQuote}>
              “{req.description}”
            </Text>
          )}

          <Button
            title={req.status === "Completed" ? "Adopted" : "Ask to Adopt"}
            variant="primary"
            onPress={async () => {
              if (!token) return alert("Login first.");
              const chatId = await startAdoptionChat(req, token);
              await fetchAllReqs();
              router.push({
                pathname: "/adoptions/[chatId]" as any,
                params: { chatId: String(chatId) },
              });
            }}
            style={[
              { height: 40, marginTop: 8 },
              req.status === "Completed" && { opacity: 0.6 },
            ]}
          />
        </View>
      </View>
    );
  };

  // match recommendation | req
  const recommendedReqs = useMemo(() => {
    return recommendedPets
      .map((p) =>
        adoptionReqs.find(
          (r) => safe<number | null>(r, ["pet", "pet_id"], null) === p.pet_id
        )
      )
      .filter(Boolean) as AdoptionReq[];
  }, [recommendedPets, adoptionReqs]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32 }}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroIconWrapper}>
            <PawPrint size={48} color="#020617" />
          </View>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroTitle}>
              Love, Care, Adopt – One paw at a time
            </Text>
            <Text style={styles.heroSubtitle}>
              Connect with animals in need. Make a difference.{"\n"}
              AI powered search to find the best match
            </Text>
            <View style={styles.heroButtonsRow}>
              <Button
                title="List for Adoption"
                variant="primary"
                onPress={() => setShowForm(true)}
                style={{ flex: 1, height: 44 }}
              />
              <View style={{ width: 8 }} />
              <Button
                title="My Preferences"
                variant="ghost"
                onPress={fetchPrefs}
                style={{ flex: 1, height: 44 }}
              />
            </View>
          </View>
        </View>

        {/* Recommended */}
        <View style={styles.sectionContainerOrange}>
          <Text style={styles.sectionTitle}>AI Recommended Pets for You</Text>
          {loadingRecs && (
            <View style={{ marginTop: 8, alignItems: "center" }}>
              <ActivityIndicator />
              <Text style={{ color: "#111827", marginTop: 4 }}>
                Refreshing recommendations...
              </Text>
            </View>
          )}

          {recommendedReqs.length === 0 && !loadingRecs ? (
            <Text style={{ marginTop: 6, color: "#111827" }}>
              No recommendations yet.
            </Text>
          ) : (
            recommendedReqs.map((req) => renderCard(req, "rgba(249,115,22,0.9)"))
          )}
        </View>

        {/* Mine */}
        <View style={styles.sectionContainerBlue}>
          <Text style={styles.sectionTitle}>My Adoption Requests</Text>
          {loadingMine && (
            <View style={{ marginTop: 8, alignItems: "center" }}>
              <ActivityIndicator />
            </View>
          )}
          {!loadingMine && myAdoptionReqs.length === 0 ? (
            <Text style={{ marginTop: 6, color: "#111827" }}>
              You haven’t created any adoption requests yet.
            </Text>
          ) : (
            myAdoptionReqs.map((req) => renderCard(req, "rgba(37,99,235,0.9)"))
          )}
        </View>

        {/* All */}
        <View style={styles.sectionContainerGreen}>
          <Text style={styles.sectionTitle}>Meet your Purr-fect Match</Text>
          {loadingAll && (
            <View style={{ marginTop: 8, alignItems: "center" }}>
              <ActivityIndicator />
            </View>
          )}
          {!loadingAll &&
            adoptionReqs.map((req) =>
              renderCard(req, "rgba(22,163,74,0.9)")
            )}
        </View>
      </ScrollView>

      <AdoptionRequestForm
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreateReq}
      />

      <PreferencesModal
        visible={showPrefs}
        onClose={() => setShowPrefs(false)}
        prefs={prefs}
        setPrefs={setPrefs}
        onSave={handleSavePrefs}
        saving={savingPrefs}
      />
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
  heroTextCol: { flex: 1 },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  heroSubtitle: { fontSize: 13, color: "#fefce8" },
  heroButtonsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  sectionContainerOrange: {
    marginTop: 20,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#ffedd5",
  },
  sectionContainerBlue: {
    marginTop: 20,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#dbeafe",
  },
  sectionContainerGreen: {
    marginTop: 20,
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#d1fae5",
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

  speciesBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  speciesBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#fff",
  },

  statusBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  cardBody: { padding: 12 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  cardSub: { fontSize: 13, color: "#6b7280" },
  cardMeta: { fontSize: 12, color: "#374151", marginTop: 2 },
  cardText: { fontSize: 13, color: "#111827", marginTop: 4 },
  cardQuote: {
    fontSize: 12,
    color: "#6b7280",
    fontStyle: "italic",
    marginTop: 4,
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
    maxWidth: 420,
    borderRadius: 20,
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
  subheading: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginTop: 8,
    marginBottom: 6,
  },
  separator: { height: 1, backgroundColor: "#e5e7eb", marginVertical: 8 },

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
