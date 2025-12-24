import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";

type ButtonProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "primary" | "ghost";
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  onPress,
  loading,
  variant = "primary",
  style,
}: ButtonProps) {
  const isPrimary = variant === "primary";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : styles.ghost,
        pressed && { opacity: 0.8 },
        style,
      ]}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? "#0f172a" : "#e5e7eb"} />
      ) : (
        <Text style={[styles.text, !isPrimary && styles.textGhost]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: "#f97316",
  },
  ghost: {
    borderWidth: 1,
    borderColor: "#475569",
    backgroundColor: "transparent",
  },
  text: {
    color: "#0f172a",
    fontWeight: "600",
    fontSize: 16,
  },
  textGhost: {
    color: "#e5e7eb",
  },
});
