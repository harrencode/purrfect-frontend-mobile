import React from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Pet } from "../../types";

type Props = {
  pet: Pet;
  onPress?: () => void;
};

export function PetCard({ pet, onPress }: Props) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && { opacity: 0.85 },
      ]}
      onPress={onPress}
    >
      {pet.image_url ? (
        <Image source={{ uri: pet.image_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={{ color: "#9ca3af" }}>No image</Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.name}>{pet.name}</Text>
        <Text style={styles.meta}>
          {pet.species || "Pet"} · {pet.breed || "Unknown breed"}
        </Text>
        {pet.age != null && (
          <Text style={styles.meta}>Age: {pet.age}</Text>
        )}
        {pet.distance_km != null && (
          <Text style={styles.meta}>
            ~{pet.distance_km.toFixed(1)} km away
          </Text>
        )}
        {pet.description && (
          <Text
            numberOfLines={2}
            style={[styles.meta, { marginTop: 4 }]}
          >
            {pet.description}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "#1f2937",
    marginBottom: 12,
  },
  image: {
    width: 96,
    height: 96,
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#020617",
  },
  info: {
    flex: 1,
    padding: 12,
  },
  name: {
    color: "#f9fafb",
    fontSize: 16,
    fontWeight: "600",
  },
  meta: {
    color: "#9ca3af",
    fontSize: 13,
  },
});
