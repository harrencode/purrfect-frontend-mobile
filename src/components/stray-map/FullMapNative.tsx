import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import { API_BASE_URL } from "../../config/env";
import { useAuthContext } from "../../context/AuthContext";

type LocationTypeFilter = "" | "rescue_home" | "vet_center" | "stray_animal";

type StrayMapItem = {
  id: number | string;
  name?: string | null;
  description?: string | null;
  latitude: number | string;
  longitude: number | string;
  location_type: string;
};

type Props = {
  selectedType: LocationTypeFilter;
  onLoaded?: () => void;
};

export function FullMapNative({ selectedType, onLoaded }: Props) {
  const { token } = useAuthContext();

  const [region, setRegion] = useState<Region>({
    latitude: 7.8731, // Sri Lanka center fallback
    longitude: 80.7718,
    latitudeDelta: 3.5,
    longitudeDelta: 3.5,
  });

  const [markers, setMarkers] = useState<StrayMapItem[]>([]);
  const [loadingMarkers, setLoadingMarkers] = useState(false);
  const [locationReady, setLocationReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const baseUrl = `${API_BASE_URL}/stray-map/`;

  // Find user location just to center the map 
  useEffect(() => {
    const getLocation = async () => {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Location permission denied for map center.");
          setLocationReady(true);
          return;
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        setRegion((prev) => ({
          ...prev,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5,
        }));
      } catch (e) {
        console.warn("Failed to get user location:", e);
      } finally {
        setLocationReady(true);
      }
    };

    getLocation();
  }, []);

  // Load markers whenever filter changes
  useEffect(() => {
    const fetchMarkers = async () => {
      setLoadingMarkers(true);
      setError(null);

      try {
        const url = selectedType
          ? `${baseUrl}?location_type=${selectedType}`
          : baseUrl;

        const res = await fetch(url, {
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        if (!res.ok) {
          throw new Error(`Failed to load markers (${res.status})`);
        }

        const data = (await res.json()) as StrayMapItem[];
        if (!Array.isArray(data)) {
          throw new Error("Invalid API response");
        }

        setMarkers(data);

        if (onLoaded) {
          onLoaded();
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load markers");
      } finally {
        setLoadingMarkers(false);
      }
    };

    fetchMarkers();
  }, [selectedType, token]);

  const getMarkerColor = (locationType: string) => {
    switch (locationType) {
      case "rescue_home":
      case "RescueHome":
        return "#16a34a"; // green
      case "vet_center":
      case "VetCenter":
        return "#3b82f6"; // blue
      case "stray_animal":
      case "StrayAnimal":
        return "#ef4444"; // red
      default:
        return "#f59e0b"; // amber
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        region={region}
        onRegionChangeComplete={setRegion}
      >
        {markers.map((item) => {
          const lat = parseFloat(String(item.latitude));
          const lng = parseFloat(String(item.longitude));
          if (isNaN(lat) || isNaN(lng)) return null;

          const color = getMarkerColor(item.location_type);

          return (
            <Marker
              key={String(item.id)}
              coordinate={{ latitude: lat, longitude: lng }}
              title={item.name || "Location"}
              description={
                item.description || item.location_type || "No details"
              }
              pinColor={color}
            />
          );
        })}
      </MapView>

      {/* overlay states */}
      {(!locationReady || loadingMarkers) && (
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color="#0f172a" />
          <Text style={styles.overlayText}>
            {loadingMarkers
              ? "Loading markers..."
              : "Centering map on your area..."}
          </Text>
        </View>
      )}

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  overlay: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9999,
    backgroundColor: "rgba(248,250,252,0.92)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  overlayText: {
    marginLeft: 8,
    color: "#0f172a",
    fontSize: 12,
  },
  errorBox: {
    position: "absolute",
    bottom: 16,
    left: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#ef4444",
  },
  errorText: {
    color: "#f9fafb",
    fontSize: 12,
    textAlign: "center",
  },
});
