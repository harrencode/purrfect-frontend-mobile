import * as Location from "expo-location";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { API_BASE_URL } from "../../config/env";
import { useAuthContext } from "../../context/AuthContext";
import { Button } from "../ui/Button";

type FormType = "RescueHome" | "VetCenter" | "StrayAnimal" | null;

type Props = {
  visible: boolean;
  type: FormType;
  onClose: () => void;
};

export function StrayMapFormModal({ visible, type, onClose }: Props) {
  const { token } = useAuthContext();

  const [name, setName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [pickingOnMap, setPickingOnMap] = useState(false);
  const [mapRegion, setMapRegion] = useState<Region>({
    latitude: 7.8731,
    longitude: 80.7718,
    latitudeDelta: 1.5,
    longitudeDelta: 1.5,
  });

  if (!type) return null;

  const isStray = type === "StrayAnimal";

  const typeMap: Record<Exclude<FormType, null>, string> = {
    StrayAnimal: "stray_animal",
    RescueHome: "rescue_home",
    VetCenter: "vet_center",
  };

  const coordsSet = !!(latitude && longitude);

  const handleUseCurrentLocation = async () => {
    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        alert("Location permission denied.");
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      setLatitude(lat.toFixed(6));
      setLongitude(lng.toFixed(6));

      setMapRegion({
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.5,
        longitudeDelta: 0.5,
      });
    } catch (e: any) {
      alert(e?.message || "Failed to get location");
    }
  };

  const handleSubmit = async () => {
    if (!coordsSet) {
      alert("Please select a valid location first.");
      return;
    }

    try {
      setSubmitting(true);

      const payload: any = {
        description: description || null,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        location_type: typeMap[type],
      };

      if (!isStray) {
        payload.name = name;
        payload.contact_info = contactInfo || null;
      }

      const res = await fetch(`${API_BASE_URL}/stray-map/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Failed to save (${res.status})`);
      }

      alert("Location saved successfully!");

      // reset minimal fields
      setDescription("");
      if (!isStray) {
        setName("");
        setContactInfo("");
      }
      setLatitude("");
      setLongitude("");
      onClose();
    } catch (e: any) {
      alert(e?.message || "Error saving data");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMapPress = (e: any) => {
    const { latitude: lat, longitude: lng } = e.nativeEvent.coordinate;
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.title}>
            Add{" "}
            {type === "StrayAnimal"
              ? "Stray Animal"
              : type === "RescueHome"
              ? "Rescue Home"
              : "Vet Center"}
          </Text>

          {/* Name + contact only for non-stray */}
          {!isStray && (
            <>
              <TextInput
                placeholder="Name"
                value={name}
                onChangeText={setName}
                style={styles.input}
                placeholderTextColor="#9ca3af"
              />
              <TextInput
                placeholder="Contact Info"
                value={contactInfo}
                onChangeText={setContactInfo}
                style={styles.input}
                placeholderTextColor="#9ca3af"
              />
            </>
          )}

          <TextInput
            placeholder="Description"
            value={description}
            onChangeText={setDescription}
            style={[styles.input, styles.textArea]}
            multiline
            placeholderTextColor="#9ca3af"
          />

          {/* Coordinates */}
          <View style={styles.coordsRow}>
            <TextInput
              placeholder="Latitude"
              value={latitude}
              onChangeText={setLatitude}
              style={[styles.input, styles.coordInput]}
              keyboardType="decimal-pad"
              placeholderTextColor="#9ca3af"
            />
            <TextInput
              placeholder="Longitude"
              value={longitude}
              onChangeText={setLongitude}
              style={[styles.input, styles.coordInput]}
              keyboardType="decimal-pad"
              placeholderTextColor="#9ca3af"
            />
          </View>

          <View style={styles.rowButtons}>
            <Button
              title="Use Current"
              variant="primary"
              onPress={handleUseCurrentLocation}
              style={{ flex: 1 }}
            />
            <View style={{ width: 8 }} />
            <Button
              title="Pick on Map"
              variant="ghost"
              onPress={() => setPickingOnMap(true)}
              style={{ flex: 1 }}
            />
          </View>

          <View style={styles.footerRow}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.footerButton,
                styles.footerButtonCancel,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.footerButtonTextCancel}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={!coordsSet || submitting}
              style={({ pressed }) => [
                styles.footerButton,
                coordsSet
                  ? styles.footerButtonSave
                  : styles.footerButtonDisabled,
                pressed && coordsSet && { opacity: 0.8 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#f9fafb" />
              ) : (
                <Text style={styles.footerButtonTextSave}>Save</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      {/* Map picker overlay */}
      <Modal
        visible={pickingOnMap}
        animationType="slide"
        onRequestClose={() => setPickingOnMap(false)}
      >
        <View style={{ flex: 1, backgroundColor: "#020617" }}>
          <View style={styles.mapHeader}>
            <Text style={styles.mapHeaderText}>
              Tap on the map to choose a location
            </Text>
          </View>
          <MapView
            style={{ flex: 1 }}
            initialRegion={mapRegion}
            onRegionChangeComplete={setMapRegion}
            onPress={handleMapPress}
          >
            {latitude && longitude && (
              <Marker
                coordinate={{
                  latitude: parseFloat(latitude),
                  longitude: parseFloat(longitude),
                }}
              />
            )}
          </MapView>
          <View style={styles.mapFooter}>
            <Button
              title="Done"
              onPress={() => setPickingOnMap(false)}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    width: "100%",
    borderRadius: 20,
    padding: 16,
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.4)",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f9fafb",
    marginBottom: 12,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#020617",
    color: "#f9fafb",
    marginBottom: 8,
    fontSize: 14,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  coordsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  coordInput: {
    flex: 1,
  },
  rowButtons: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 4,
  },
  footerButton: {
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  footerButtonCancel: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#4b5563",
  },
  footerButtonSave: {
    backgroundColor: "#2563eb",
  },
  footerButtonDisabled: {
    backgroundColor: "#4b5563",
  },
  footerButtonTextCancel: {
    color: "#e5e7eb",
    fontSize: 14,
    fontWeight: "500",
  },
  footerButtonTextSave: {
    color: "#f9fafb",
    fontSize: 14,
    fontWeight: "600",
  },
  mapHeader: {
    paddingTop: 48,
    paddingBottom: 8,
    paddingHorizontal: 16,
    backgroundColor: "#020617",
  },
  mapHeaderText: {
    color: "#e5e7eb",
    fontSize: 14,
    textAlign: "center",
  },
  mapFooter: {
    padding: 12,
    backgroundColor: "#020617",
  },
});
