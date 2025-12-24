import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Screen } from "../layout/Screen";
import { FullMapNative } from "./FullMapNative";
import { StrayMapFormModal } from "./StrayMapFormModal";

type FormType = "RescueHome" | "VetCenter" | "StrayAnimal" | null;
type LocationTypeFilter = "" | "rescue_home" | "vet_center" | "stray_animal";

export function StrayMapScreen() {
  const [formType, setFormType] = useState<FormType>(null);
  const [selectedType, setSelectedType] =
    useState<LocationTypeFilter>("");
  const [mapLoading, setMapLoading] = useState(true);

  const pageLoading = mapLoading;

  const openForm = (type: FormType) => setFormType(type);
  const closeForm = () => setFormType(null);

  return (
    <Screen backgroundColor="#ecfdf5">
      <View style={styles.container}>
        {/* overlay / indicator when map is loading/ reminder to update this */}
        {pageLoading && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>
              Loading map and markers...
            </Text>
          </View>
        )}

        <ScrollView
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero section */}
          <View style={styles.heroSection}>
            <View style={styles.heroIconCircle}>
              <Text style={{ fontSize: 28 }}>📍</Text>
            </View>

            <View style={styles.heroTextBlock}>
              <Text style={styles.heroTitle}>
                Find Help – Save Lives
              </Text>
              <Text style={styles.heroSubtitle}>
                Discover nearby rescue homes, veterinary centers and
                report stray animals.
              </Text>

              <View style={styles.heroButtonsRow}>
                <Pressable
                  onPress={() => openForm("RescueHome")}
                  style={({ pressed }) => [
                    styles.heroButton,
                    styles.heroButtonGreen,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={styles.heroButtonText}>
                    + Rescue Home
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => openForm("VetCenter")}
                  style={({ pressed }) => [
                    styles.heroButton,
                    styles.heroButtonPink,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={styles.heroButtonText}>
                    + Vet Center
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => openForm("StrayAnimal")}
                  style={({ pressed }) => [
                    styles.heroButton,
                    styles.heroButtonOrange,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={styles.heroButtonText}>
                    + Stray Animal
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Filter pills */}
          <View style={styles.filterRow}>
            <FilterPill
              label="All"
              active={selectedType === ""}
              onPress={() => setSelectedType("")}
            />
            <FilterPill
              label="Rescue Homes"
              active={selectedType === "rescue_home"}
              color="#16a34a"
              onPress={() => setSelectedType("rescue_home")}
            />
            <FilterPill
              label="Vet Centers"
              active={selectedType === "vet_center"}
              color="#ec4899"
              onPress={() => setSelectedType("vet_center")}
            />
            <FilterPill
              label="Stray Animals"
              active={selectedType === "stray_animal"}
              color="#f97316"
              onPress={() => setSelectedType("stray_animal")}
            />
          </View>

          {/* Map */}
          <View style={{ height: 420, marginHorizontal: 4, marginTop: 8 }}>
            <FullMapNative
              selectedType={selectedType}
              onLoaded={() => setMapLoading(false)}
            />
          </View>
        </ScrollView>

        {/* form modal */}
        <StrayMapFormModal
          visible={formType !== null}
          type={formType}
          onClose={closeForm}
        />
      </View>
    </Screen>
  );
}

type FilterPillProps = {
  label: string;
  active: boolean;
  color?: string;
  onPress: () => void;
};

function FilterPill({ label, active, color, onPress }: FilterPillProps) {
  const activeBg = color || "#111827"; // default dark gray
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.filterPill,
        active && { backgroundColor: activeBg },
        pressed && { opacity: 0.85 },
      ]}
    >
      <Text
        style={[
          styles.filterPillText,
          active && { color: "#f9fafb" },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingVertical: 8,
    backgroundColor: "rgba(15,23,42,0.85)",
    zIndex: 10,
  },
  loadingText: {
    textAlign: "center",
    color: "#e5e7eb",
    fontSize: 12,
  },
  heroSection: {
    marginTop: 8,
    marginBottom: 12,
    borderRadius: 20,
    backgroundColor: "#fef3c7", // amber-100-ish
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  heroIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fbbf24",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  heroTextBlock: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  heroSubtitle: {
    marginTop: 4,
    color: "#374151",
    fontSize: 13,
  },
  heroButtonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
    gap: 8,
  },
  heroButton: {
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroButtonGreen: {
    backgroundColor: "#16a34a",
  },
  heroButtonPink: {
    backgroundColor: "#ec4899",
  },
  heroButtonOrange: {
    backgroundColor: "#f97316",
  },
  heroButtonText: {
    color: "#f9fafb",
    fontWeight: "600",
    fontSize: 12,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    backgroundColor: "#e5e7eb",
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#374151",
  },
});
