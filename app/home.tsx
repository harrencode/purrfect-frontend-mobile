import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fetchRecommendedPets } from "../src/api/pets";
import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { API_BASE_URL } from "../src/config/env";
import { useAuthContext } from "../src/context/AuthContext";
import { Pet } from "../src/types";

// Types
type Stats = {
  rescues: number;
  adoptions: number;
  located: number;
};

type RescueMission = {
  reportId: number | string;
  chatId?: number | string | null;
  alert_type?: string;
  status?: string;
  location?: string;
  description?: string;
  distance_km?: number;
};

// Small helpers
const formatNumber = (num: number | undefined | null) => {
  if (num === null || num === undefined) return "0";
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + "B";
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1) + "K";
  return num.toLocaleString();
};

// Simple count-up hook 
function useCountUp(target: number, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const endValue = Number(target) || 0;

    const animate = (time: number) => {
      const progress = Math.min((time - start) / duration, 1);
      setValue(Math.round(endValue * progress));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

// Hero stats card 
function StatCard({
  label,
  value,
  emoji,
}: {
  label: string;
  value: number;
  emoji: string;
}) {
  const animatedValue = useCountUp(value);

  return (
    <View style={styles.statCard}>
      <View style={styles.statLabelRow}>
        <Text style={styles.statEmoji}>{emoji}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
      <Text style={styles.statValue}>{formatNumber(animatedValue)}</Text>
    </View>
  );
}

function HeroStatsSection() {
  const [stats, setStats] = useState<Stats>({
    rescues: 0,
    adoptions: 0,
    located: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/stats`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to fetch stats");
      const data = await res.json();
      setStats(data);
    } catch (e: any) {
      setError(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const items = [
    { label: "Rescues", value: stats.rescues, emoji: "🐾" },
    { label: "Adoptions", value: stats.adoptions, emoji: "🏠" },
    { label: "Located", value: stats.located, emoji: "📍" },
  ];

  return (
    <View style={styles.heroContainer}>
      <View style={styles.heroInner}>
        {/* Text side */}
        <View style={{ width: "100%", marginBottom: 16 }}>
          <Text style={styles.heroChip}>LIVE IMPACT</Text>
          <Text style={styles.heroTitle}>Every number is a life changed.</Text>
          <Text style={styles.heroSubtitle}>
            Real-time stats of rescues, successful adoptions and reunions.
          </Text>
        </View>

        {/* Stats side */}
        <View style={{ width: "100%" }}>
          {loading ? (
            <View style={styles.statSkeletonRow}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={styles.statSkeleton} />
              ))}
            </View>
          ) : error ? (
            <View style={{ alignItems: "flex-start" }}>
              <Text style={{ color: "#fca5a5", marginBottom: 8 }}>{error}</Text>
              <Button title="Retry" onPress={fetchStats} />
            </View>
          ) : (
            <View style={styles.statRow}>
              {items.map((item) => (
                <StatCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  emoji={item.emoji}
                />
              ))}
            </View>
          )}
        </View>
      </View>

      <Text style={styles.heroFooter}>
        Updated in real-time from our rescue & adoption database.
      </Text>
    </View>
  );
}

// Nav cards
function NavCard({
  label,
  emoji,
  onPress,
}: {
  label: string;
  emoji: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.navCardOuter}>
      <Button
        title={`${emoji}  ${label}`}
        onPress={onPress || (() => {})}
        variant="ghost"
        style={styles.navButton}
      />
    </View>
  );
}

// Rescue alerts section 
async function fetchNearbyRescuesAPI(
  token: string,
  radiusKm = 10
): Promise<RescueMission[]> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Location permission denied");
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;

  const res = await fetch(
    `${API_BASE_URL}/rescue-rep/nearby?lat=${lat}&lon=${lon}&radius_km=${radiusKm}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch nearby rescues (${res.status})`);
  }

  return res.json();
}

async function startRescueChatAPI(
  mission: RescueMission,
  token: string
): Promise<string | number> {
  const reportId = mission.reportId;
  if (!reportId) throw new Error("Missing report ID");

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

    if (!chatRes.ok) throw new Error("Failed to create rescue chat");
    const chatData = await chatRes.json();
    chatId = chatData.chatId;

    const updateBody =
      mission.status === "Pending"
        ? { chat_id: chatId, status: "InProgress" }
        : { chat_id: chatId };

    const updateRes = await fetch(`${API_BASE_URL}/rescue-rep/${reportId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updateBody),
    });

    if (!updateRes.ok) throw new Error("Failed to update rescue report");
  } else if (mission.status === "Pending") {
    // chat exists, just bump status
    const updateRes = await fetch(`${API_BASE_URL}/rescue-rep/${reportId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "InProgress" }),
    });
    if (!updateRes.ok) throw new Error("Failed to update rescue report");
  }

  console.log("Rescue chat ready with chatId:", chatId);
  return chatId!;
}

function RescueAlertsSection({ token }: { token: string | null }) {
  const router = useRouter();
  const [missions, setMissions] = useState<RescueMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buttonLoading, setButtonLoading] = useState<
    Record<string | number, boolean>
  >({});

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setError("Login to see rescue alerts near you.");
      setMissions([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchNearbyRescuesAPI(token, 10);
      setMissions(data || []);
    } catch (e: any) {
      console.warn(e);
      setError(
        e?.message || "Could not load nearby rescue alerts. Please try again."
      );
      setMissions([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMissionPress = async (mission: RescueMission) => {
    if (!token) return;
    setButtonLoading((prev) => ({ ...prev, [mission.reportId]: true }));

    try {
      const chatId = await startRescueChatAPI(mission, token);

      // Navigate immediately, don't wait for an extra reload
      router.push({
        pathname: "/chats/[chatId]" as any,
        params: { chatId: String(chatId) },
      });
    } catch (e: any) {
      console.warn("Failed to start rescue chat:", e);
    } finally {
      setButtonLoading((prev) => ({ ...prev, [mission.reportId]: false }));
    }
  };

  return (
    <View style={styles.alertsContainer}>
      <Text style={styles.sectionTitle}>Rescue Alerts Near You</Text>

      {loading && (
        <View style={{ marginTop: 8 }}>
          <ActivityIndicator />
          <Text style={{ color: "#111827", marginTop: 4 }}>
            Loading nearby alerts...
          </Text>
        </View>
      )}

      {!loading && error && (
        <Text style={{ color: "#b91c1c", marginBottom: 8 }}>{error}</Text>
      )}

      {!loading && !error && missions.length === 0 && (
        <Text style={{ color: "#111827" }}>
          No rescue alerts near you right now.
        </Text>
      )}

      {!loading && missions.length > 0 && (
        <View style={styles.alertsList}>
          {missions.slice(0, 10).map((m) => {
            const isProcessing = !!buttonLoading[m.reportId];

            return (
              <View key={String(m.reportId)} style={styles.alertCard}>
                <Text style={styles.alertDistance}>
                  {m.distance_km != null
                    ? `🐾 ${m.distance_km.toFixed(1)} km away`
                    : "🐾 Nearby"}
                </Text>
                <Text style={styles.alertTitle}>
                  {m.alert_type || "Rescue Needed"}
                </Text>
                <Text style={styles.alertStatus}>{m.status || "Pending"}</Text>
                {m.location && (
                  <Text style={styles.alertLocation}>{m.location}</Text>
                )}
                {m.description && (
                  <Text numberOfLines={2} style={styles.alertDescription}>
                    {m.description}
                  </Text>
                )}
                <Button
                  title={isProcessing ? "Opening..." : "Open rescue chat"}
                  onPress={
                    isProcessing ? () => {} : () => handleMissionPress(m)
                  }
                  variant="primary"
                  style={{ marginTop: 8, height: 40 }}
                />
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// Recommended pets section 
function RecommendedPetsSection({ token }: { token: string | null }) {
  const router = useRouter();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (showSpinner = true) => {
      if (!token) {
        setPets([]);
        setError("Sign in to see personalized pet recommendations.");
        setLoading(false);
        return;
      }

      if (showSpinner) setLoading(true);
      setError(null);

      try {
        const recs = await fetchRecommendedPets(token);
        setPets(recs || []);
      } catch (e: any) {
        console.warn(e);
        setError(e?.message || "Failed to load pets");
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const topPets = pets.slice(0, 5);

  return (
    <View style={{ marginTop: 24 }}>
      <Text style={styles.sectionTitle}>AI Recommended Pets for You</Text>
      <Text style={styles.sectionSubtitle}>
        Based on your preferences and recent activity.
      </Text>

      {loading && (
        <View style={{ marginTop: 16, alignItems: "center" }}>
          <ActivityIndicator />
          <Text style={{ color: "#9ca3af", marginTop: 8 }}>
            Fetching adorable companions...
          </Text>
        </View>
      )}

      {!loading && error && (
        <View style={{ marginTop: 16 }}>
          <Text style={{ color: "#fca5a5", marginBottom: 8 }}>{error}</Text>
          {token && <Button title="Try again" onPress={() => load(true)} />}
        </View>
      )}

      {!loading && !error && token && topPets.length === 0 && (
        <View style={{ marginTop: 16 }}>
          <Text style={{ color: "#9ca3af" }}>
            No recommendations yet. Try updating your preferences on the web
            app or check back later.
          </Text>
        </View>
      )}

      {!loading && topPets.length > 0 && (
        <View style={{ marginTop: 12 }}>
          {topPets.map((pet, index) => {
            const anyPet = pet as any;
            const key = String(anyPet.pet_id ?? anyPet.id ?? index);
            const imageUri =
              anyPet.images?.[0] ||
              anyPet.image_url ||
              "https://placehold.co/300x300?text=Pet";
            const name = anyPet.name || "Unnamed friend";
            const species = anyPet.species || "Pet";
            const gender = anyPet.gender || "Unknown";
            const ageText =
              anyPet.age != null ? `${anyPet.age} yrs` : "Age N/A";
            const size = anyPet.size || "Any size";
            const temperament = anyPet.temperament || "Sweet";
            const activity = anyPet.activity_level || "Any energy";
            const description: string | undefined = anyPet.description;

            const petId =
              anyPet.pet_id ?? anyPet.id ?? null;

            return (
              <View key={key} style={styles.recCard}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.recImage}
                  resizeMode="cover"
                />

                <View style={styles.recSpeciesBadge}>
                  <Text style={styles.recSpeciesBadgeText}>{species}</Text>
                </View>

                <View style={styles.recBody}>
                  <Text style={styles.recTitle}>{name}</Text>
                  <Text style={styles.recMeta}>
                    {gender} • {ageText}
                  </Text>

                  <View style={styles.recTagRow}>
                    <View style={styles.recTag}>
                      <Text style={styles.recTagText}>{size}</Text>
                    </View>
                    <View style={styles.recTag}>
                      <Text style={styles.recTagText}>{temperament}</Text>
                    </View>
                    <View style={styles.recTag}>
                      <Text style={styles.recTagText}>{activity}</Text>
                    </View>
                  </View>

                  {!!description && (
                    <Text numberOfLines={2} style={styles.recDescription}>
                      {description}
                    </Text>
                  )}

                  <Button
                    title="View in Adoptions"
                    variant="ghost"
                    onPress={() =>
                      router.push({
                        pathname: "/adopts" as any,
                        params: petId
                          ? {
                              petId: String(petId),
                              from: "home",
                            }
                          : { from: "home" },
                      })
                    }
                    style={{ marginTop: 8, height: 40 }}
                  />
                </View>
              </View>
            );
          })}

          <View
            style={{
              marginTop: 4,
              flexDirection: "row",
              justifyContent: "flex-end",
            }}
          >
            <Text style={{ color: "#6b7280", fontSize: 12 }}>
              Want more?{" "}
            </Text>
            <Text
              style={{ color: "#f97316", fontSize: 12, fontWeight: "600" }}
              onPress={() => router.push("/adopts" as any)}
            >
              Browse all adoptions
            </Text>
          </View>
        </View>
      )}

      {!token && !loading && (
        <View style={{ marginTop: 8 }}>
          <Text style={{ color: "#9ca3af" }}>
            You’re not signed in on this device. Sign in to see your AI
            recommendations.
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------- Main HomeScreen ----------
export default function HomeScreen() {
  const { user, token, signOut } = useAuthContext();
  const router = useRouter();

  const displayName = user?.name || user?.email || "Purr Lover";

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={{ color: "#9ca3af", fontSize: 14 }}>
              Welcome back,
            </Text>
            <Text style={styles.headerName}>{displayName}</Text>
          </View>

          {token && (
            <Button
              title="Sign out"
              variant="ghost"
              onPress={signOut}
              style={{ height: 40 }}
            />
          )}
        </View>

        {/* Hero stats */}
        <HeroStatsSection />

        {/* Nav cards */}
        <View style={{ marginTop: 24 }}>
          <Text style={styles.sectionTitle}>What would you like to do?</Text>
          <View style={styles.navGrid}>
            <NavCard
              label="Rescue Report"
              emoji="🚨"
              onPress={() => router.push("/rescues" as any)}
            />
            <NavCard
              label="Adopt a Pet"
              emoji="❤️"
              onPress={() => router.push("/adopts" as any)}
            />
            <NavCard
              label="Lost & Found"
              emoji="🔍"
              onPress={() => router.push("/lost-found" as any)}
            />
            <NavCard
              label="Store"
              emoji="🛒"
              onPress={() => router.push("/store" as any)}
            />
          </View>
        </View>

        {/* Recommended pets */}
        <RecommendedPetsSection token={token} />

        {/* Rescue alerts */}
        <View style={{ marginTop: 24 }}>
          <RescueAlertsSection token={token} />
        </View>
      </ScrollView>
    </Screen>
  );
}

// Styles 
const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerName: {
    color: "#f9fafb",
    fontSize: 22,
    fontWeight: "700",
  },
  heroContainer: {
    borderRadius: 24,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1f2937",
    padding: 16,
  },
  heroInner: {
    width: "100%",
    flexDirection: "column",
    padding: 16,
  },
  heroChip: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: "#166534",
    backgroundColor: "#dcfce7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    fontWeight: "600",
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  heroTitle: {
    color: "#34d399",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  heroSubtitle: {
    color: "#e5e7eb",
    fontSize: 13,
  },
  heroFooter: {
    marginTop: 8,
    color: "#9ca3af",
    fontSize: 11,
    textAlign: "right",
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  statCard: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: "rgba(15,23,42,0.85)",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.4)",
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statEmoji: {
    fontSize: 14,
  },
  statLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    color: "#9ca3af",
    fontWeight: "600",
  },
  statValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: "800",
    color: "#f9fafb",
  },
  statSkeletonRow: {
    flexDirection: "row",
    gap: 8,
  },
  statSkeleton: {
    flex: 1,
    height: 60,
    borderRadius: 16,
    backgroundColor: "#1f2937",
  },
  sectionTitle: {
    color: "#f97316",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: "#9ca3af",
    marginBottom: 8,
  },
  navGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  navCardOuter: {
    width: "48%",
  },
  navButton: {
    height: 52,
    justifyContent: "center",
  },
  alertsContainer: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: "#dcfce7",
  },
  alertsList: {
    marginTop: 8,
  },
  alertCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  alertDistance: {
    fontSize: 12,
    color: "#6b7280",
    marginBottom: 2,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  alertStatus: {
    fontSize: 13,
    color: "#b91c1c",
    marginBottom: 2,
  },
  alertLocation: {
    fontSize: 13,
    color: "#4b5563",
  },
  alertDescription: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },

  // --- Recommended pets cards ---
  recCard: {
    backgroundColor: "#020617",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#1f2937",
    marginBottom: 10,
  },
  recImage: {
    width: "100%",
    height: 180,
  },
  recSpeciesBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(249,115,22,0.95)",
  },
  recSpeciesBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#f9fafb",
  },
  recBody: {
    padding: 12,
  },
  recTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f9fafb",
  },
  recMeta: {
    fontSize: 12,
    color: "#9ca3af",
    marginTop: 2,
  },
  recTagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  recTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#374151",
  },
  recTagText: {
    fontSize: 11,
    color: "#e5e7eb",
  },
  recDescription: {
    fontSize: 12,
    color: "#e5e7eb",
    marginTop: 6,
  },
});
