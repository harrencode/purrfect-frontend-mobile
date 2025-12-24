import {
  HeartHandshake,
  PawPrint,
  Sparkles,
  Users,
} from "lucide-react-native";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../src/components/layout/Screen";

export default function AboutScreen() {
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top: Intro + Side Card */}
        <View style={styles.topRow}>
          {/* Left: Text */}
          <View style={styles.leftColumn}>
            <View style={styles.chip}>
              <PawPrint size={14} color="#c2410c" />
              <Text style={styles.chipText}>About Purrfect</Text>
            </View>

            <Text style={styles.title}>
              A kinder platform for every rescue story.
            </Text>

            <Text style={styles.bodyText}>
              Purrfect brings rescuers, volunteers, and shelters together in one
              gentle space. Every logged activity, every shared story, and every
              tiny act of care turns into visible impact for animals in need.
            </Text>

            <View style={styles.bulletList}>
              <View style={styles.bulletRow}>
                <HeartHandshake size={16} color="#16a34a" />
                <Text style={styles.bulletText}>
                  Celebrate the humans behind every rescue.
                </Text>
              </View>
              <View style={styles.bulletRow}>
                <Sparkles size={16} color="#f97316" />
                <Text style={styles.bulletText}>
                  Turn everyday kindness into trackable impact.
                </Text>
              </View>
            </View>
          </View>

          {/* Right: Blurred Info Card (simplified for RN) */}
          <View style={styles.rightColumn}>
            <View style={styles.infoCard}>
              <View style={styles.infoHeaderRow}>
                <View style={styles.infoIconWrapper}>
                  <HeartHandshake size={20} color="#fff" />
                </View>
                <View>
                  <Text style={styles.infoLabel}>Built for Rescuers</Text>
                  <Text style={styles.infoTitle}>
                    Simple, kind & impact-focused
                  </Text>
                </View>
              </View>

              <View style={styles.infoBulletList}>
                <View style={styles.infoBulletRow}>
                  <Sparkles size={14} color="#16a34a" />
                  <Text style={styles.infoBulletText}>
                    Log rescue actions in seconds — not spreadsheets.
                  </Text>
                </View>
                <View style={styles.infoBulletRow}>
                  <Sparkles size={14} color="#16a34a" />
                  <Text style={styles.infoBulletText}>
                    Reward volunteers with badges, stats, and gratitude.
                  </Text>
                </View>
                <View style={styles.infoBulletRow}>
                  <Sparkles size={14} color="#16a34a" />
                  <Text style={styles.infoBulletText}>
                    Share rescue journeys that inspire others to join.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom: Value Cards */}
        <View style={styles.bottomGrid}>
          <View style={styles.valueCard}>
            <View style={styles.valueHeaderRow}>
              <HeartHandshake size={16} color="#f97316" />
              <Text style={styles.valueHeaderText}>Our Mission</Text>
            </View>
            <Text style={styles.valueBodyText}>
              To weave technology and compassion together so that every animal,
              and every rescuer, feels seen and supported.
            </Text>
          </View>

          <View style={styles.valueCard}>
            <View style={styles.valueHeaderRow}>
              <Users size={16} color="#16a34a" />
              <Text style={styles.valueHeaderText}>Community First</Text>
            </View>
            <Text style={styles.valueBodyText}>
              Purrfect grows with your feedback — rescuers, fosters, and
              adopters help shape every new feature we release.
            </Text>
          </View>

          <View style={styles.valueCard}>
            <View style={styles.valueHeaderRow}>
              <Sparkles size={16} color="#a855f7" />
              <Text style={styles.valueHeaderText}>Impact & Insights</Text>
            </View>
            <Text style={styles.valueBodyText}>
              Purrfect turns your real rescue activity into live insights — from
              missions logged to volunteers engaged and adoptions completed.
            </Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 24,
  },
  topRow: {
    flexDirection: "column",
    gap: 16,
  },
  leftColumn: {
    flex: 1,
  },
  rightColumn: {
    flex: 1,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
    backgroundColor: "rgba(255,255,255,0.8)",
    marginBottom: 8,
    gap: 6,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#c2410c",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#020617",
    marginBottom: 6,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#334155",
    marginBottom: 8,
  },
  bulletList: {
    marginTop: 4,
    gap: 6,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bulletText: {
    fontSize: 13,
    color: "#334155",
    flex: 1,
  },
  infoCard: {
    borderRadius: 20,
    padding: 14,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderWidth: 1,
    borderColor: "rgba(241,245,249,0.9)",
  },
  infoHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  infoIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fb923c",
  },
  infoLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#6b7280",
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  infoBulletList: {
    gap: 6,
  },
  infoBulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoBulletText: {
    fontSize: 13,
    color: "#374151",
    flex: 1,
  },
  bottomGrid: {
    gap: 10,
  },
  valueCard: {
    borderRadius: 20,
    padding: 14,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderWidth: 1,
    borderColor: "rgba(241,245,249,0.9)",
  },
  valueHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  valueHeaderText: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#6b7280",
    fontWeight: "600",
  },
  valueBodyText: {
    fontSize: 13,
    color: "#1f2933",
  },
});
