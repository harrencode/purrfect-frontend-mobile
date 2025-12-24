import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  View
} from "react-native";

import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { API_BASE_URL } from "../src/config/env";
import { useAuthContext } from "../src/context/AuthContext";

type LeaderboardEntry = {
  id?: string | number;
  full_name: string;
  avatar?: string | null;
  score: number;
  last_active?: string | null;
  rescues: number;
  adoptions: number;
  lost_pets: number;
  map_contributions: number;
};

export default function LeaderboardScreen() {
  const { token } = useAuthContext();

  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>(
    []
  );
  const [currentUserName, setCurrentUserName] = useState<string>("");
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageLoading = loadingUser || loadingLeaderboard;

  // Helpers
  const formatTimeAgo = (timestamp?: string | null) => {
    if (!timestamp) return "N/A";
    const date = new Date(timestamp.replace(" ", "T"));
    if (isNaN(date.getTime())) return timestamp;

    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  };

  // Fetch current user
  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (!token) {
        setLoadingUser(false);
        return;
      }
      try {
        setLoadingUser(true);
        const res = await fetch(`${API_BASE_URL}/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error("Failed to fetch user info");

        const user = await res.json();
        if (user.first_name && user.last_name) {
          setCurrentUserName(`${user.first_name} ${user.last_name}`);
        }
      } catch (e) {
        console.warn("Error fetching current user:", e);
      } finally {
        setLoadingUser(false);
      }
    };

    fetchCurrentUser();
  }, [token]);

  // Fetch leaderboard
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoadingLeaderboard(true);
        setError(null);

        const res = await fetch(`${API_BASE_URL}/leaderboard/`);
        if (!res.ok) throw new Error("Failed to fetch leaderboard");

        const data = await res.json();
        setLeaderboardData(data);
      } catch (e: any) {
        console.error(e);
        setError(e?.message || "Failed to load leaderboard");
      } finally {
        setLoadingLeaderboard(false);
      }
    };

    fetchLeaderboard();
  }, []);

  // Derived data
  const sortedLeaderboard = useMemo(
    () => [...leaderboardData].sort((a, b) => b.score - a.score),
    [leaderboardData]
  );

  const currentUser = useMemo(
    () =>
      sortedLeaderboard.find(
        (entry) =>
          entry.full_name &&
          currentUserName &&
          entry.full_name.trim().toLowerCase() ===
            currentUserName.trim().toLowerCase()
      ),
    [sortedLeaderboard, currentUserName]
  );

  const currentUserRank = currentUser
    ? sortedLeaderboard.indexOf(currentUser) + 1
    : null;

  // Render row 
  const renderRow = ({
    item,
    index,
  }: {
    item: LeaderboardEntry;
    index: number;
  }) => {
    const isCurrent =
      currentUserName &&
      item.full_name?.trim().toLowerCase() ===
        currentUserName.trim().toLowerCase();

    return (
      <View
        style={[
          styles.row,
          isCurrent && { backgroundColor: "rgba(129,140,248,0.15)" }, // indigo-400/15
        ]}
      >
        <Text style={styles.rank}>{index + 1}</Text>

        <Image
          source={{
            uri: item.avatar || "https://placehold.co/80x80?text=PF",
          }}
          style={styles.avatar}
        />

        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.full_name}</Text>
          <Text style={styles.lastActive}>{formatTimeAgo(item.last_active)}</Text>

          <View style={styles.metricsRow}>
            <Text style={styles.metricText}>🐾 {item.rescues} rescues</Text>
            <Text style={styles.metricText}>❤️ {item.adoptions} adoptions</Text>
          </View>
          <View style={styles.metricsRow}>
            <Text style={styles.metricText}>🔍 {item.lost_pets} found</Text>
            <Text style={styles.metricText}>
              📍 {item.map_contributions} map
            </Text>
          </View>
        </View>

        <View style={styles.scorePill}>
          <Text style={styles.scoreLabel}>Score</Text>
          <Text style={styles.scoreValue}>{item.score}</Text>
        </View>
      </View>
    );
  };

  // Header 
  const ListHeader = () => (
    <View>
      {/* Hero card */}
      <View style={styles.heroSection}>
        <View style={styles.heroIconWrap}>
          <Text style={styles.heroIcon}>🏆</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>
            Champions – See Who’s Making a Difference
          </Text>
          <Text style={styles.heroSubtitle}>
            Every point earned reflects a real-world impact. Explore the
            leaderboard and celebrate the heroes driving change.
          </Text>

          <View style={styles.heroButtonsRow}>
            <Button
                title="📜 Activity Log"
                variant="primary"
                onPress={() => {
                // TODO: Navigate to activity log screen
                }}
                style={styles.heroButton}
            />
            <Button
                title="🔎 Search"
                variant="ghost"
                onPress={() => {
                // TODO: search/filter UI
                }}
                style={styles.heroButton}
            />
            </View>

        </View>
      </View>

      {/* Error banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>
            Error loading leaderboard: {error}
          </Text>
        </View>
      )}

      {/* Current user summary */}
      {currentUser && (
        <View style={styles.currentUserCard}>
          <Image
            source={{
              uri:
                currentUser.avatar ||
                "https://placehold.co/80x80?text=PF",
            }}
            style={styles.currentUserAvatar}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.currentUserName}>
              {currentUser.full_name}{" "}
              {currentUserRank && (
                <Text style={styles.currentUserRank}>
                  (Rank #{currentUserRank})
                </Text>
              )}
            </Text>
            <Text style={styles.currentUserScore}>
              Score:{" "}
              <Text style={{ color: "#4f46e5", fontWeight: "700" }}>
                {currentUser.score}
              </Text>
            </Text>
            <Text style={styles.currentUserMeta}>
              Last Active: {formatTimeAgo(currentUser.last_active)}
            </Text>

            <View style={styles.currentUserMetricsWrap}>
              <Text style={styles.currentUserMetric}>
                🐾 Rescues: {currentUser.rescues}
              </Text>
              <Text style={styles.currentUserMetric}>
                ❤️ Adoptions: {currentUser.adoptions}
              </Text>
              <Text style={styles.currentUserMetric}>
                🔍 Lost Pets: {currentUser.lost_pets}
              </Text>
              <Text style={styles.currentUserMetric}>
                📍 Map: {currentUser.map_contributions}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Table header row */}
      <View style={styles.tableHeaderRow}>
        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>Rank</Text>
        <Text style={[styles.tableHeaderCell, { flex: 2 }]}>User</Text>
        <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Score</Text>
      </View>
    </View>
  );

  return (
    <Screen>
      {pageLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#f97316" />
        </View>
      )}

      <FlatList
        data={sortedLeaderboard}
        keyExtractor={(item, index) => String(item.id ?? index)}
        renderItem={renderRow}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !pageLoading ? (
            <View style={{ paddingVertical: 24, alignItems: "center" }}>
              <Text style={{ color: "#9ca3af" }}>
                No leaderboard data available yet.
              </Text>
            </View>
          ) : null
        }
      />
    </Screen>
  );
}

// Styles
const styles = StyleSheet.create({
  listContent: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  // Loading overlay
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: "rgba(15,23,42,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Hero
  heroSection: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 24,
    backgroundColor: "rgba(249,250,251,0.9)",
    borderWidth: 1,
    borderColor: "rgba(209,213,219,1)",
    marginBottom: 16,
  },
  heroIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 9999,
    backgroundColor: "#fbbf24",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  heroIcon: {
    fontSize: 32,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  heroSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#374151",
  },
  heroButtonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  heroButton: {
    height: 40,
  },

  // Error banner
  errorBanner: {
    marginTop: 12,
    marginBottom: 4,
    borderRadius: 12,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    color: "#b91c1c",
    fontSize: 13,
  },

  // Current user card
  currentUserCard: {
    flexDirection: "row",
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(209,213,219,1)",
    marginTop: 12,
    marginBottom: 12,
  },
  currentUserAvatar: {
    width: 56,
    height: 56,
    borderRadius: 9999,
    marginRight: 12,
  },
  currentUserName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  currentUserRank: {
    fontSize: 13,
    color: "#166534",
  },
  currentUserScore: {
    marginTop: 2,
    fontSize: 13,
    color: "#4b5563",
  },
  currentUserMeta: {
    marginTop: 2,
    fontSize: 12,
    color: "#6b7280",
  },
  currentUserMetricsWrap: {
    marginTop: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  currentUserMetric: {
    fontSize: 12,
    color: "#374151",
    backgroundColor: "#f9fafb",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },

  // Table header
  tableHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  tableHeaderCell: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#9ca3af",
  },

  // Row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: "rgba(15,23,42,0.9)",
    borderWidth: 1,
    borderColor: "rgba(55,65,81,0.9)",
    marginTop: 8,
  },
  rank: {
    width: 26,
    fontSize: 16,
    fontWeight: "700",
    color: "#4f46e5",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    marginRight: 10,
    backgroundColor: "#111827",
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: "#f9fafb",
  },
  lastActive: {
    fontSize: 11,
    color: "#9ca3af",
    marginBottom: 2,
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metricText: {
    fontSize: 11,
    color: "#e5e7eb",
  },
  scorePill: {
    marginLeft: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: "#f97316",
    alignItems: "center",
  },
  scoreLabel: {
    fontSize: 10,
    color: "#fffbeb",
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fefce8",
  },
});
