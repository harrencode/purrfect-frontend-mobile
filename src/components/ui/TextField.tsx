import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export function TextField({ label, error, ...inputProps }: Props) {
  return (
    <View style={{ marginBottom: 16 }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        placeholderTextColor="#6b7280"
        style={[
          styles.input,
          error && { borderColor: "#f97373" },
        ]}
        {...inputProps}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    color: "#e5e7eb",
    fontSize: 14,
    marginBottom: 4,
  },
  input: {
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: "#1f2937",
    paddingHorizontal: 16,
    backgroundColor: "#020617",
    color: "#f9fafb",
    fontSize: 16,
  },
  error: {
    marginTop: 4,
    color: "#f97373",
    fontSize: 12,
  },
});
