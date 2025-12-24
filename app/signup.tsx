import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { TextField } from "../src/components/ui/TextField";

// Form & photo type
interface SignupFormState {
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  confirmPassword: string;
  preferred_species: string;
  preferred_size: string;
  temperament: string;
  activity_level: string;
  min_age: string;
  max_age: string;
}

interface ProfilePhoto {
  uri: string;
  type: string;
  name: string;
}

const SignupScreen: React.FC = () => {
  const router = useRouter();

  const [form, setForm] = useState<SignupFormState>({
    email: "",
    first_name: "",
    last_name: "",
    password: "",
    confirmPassword: "",
    preferred_species: "any",
    preferred_size: "any",
    temperament: "any",
    activity_level: "any",
    min_age: "",
    max_age: "",
  });

  const [profilePhoto, setProfilePhoto] = useState<ProfilePhoto | null>(null);
  const [preview, setPreview] = useState<string>(
    "https://avatar.iran.liara.run/public/11"
  );
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleChange = (name: keyof SignupFormState, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = (): boolean => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("Please enter your full name.");
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }
    if (
      form.min_age &&
      form.max_age &&
      parseInt(form.min_age, 10) > parseInt(form.max_age, 10)
    ) {
      setError("Min age cannot be greater than max age.");
      return false;
    }
    return true;
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission required",
        "We need access to your photos to upload a profile picture."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      const nameFromUri = asset.uri.split("/").pop() || "profile.jpg";

      const photo: ProfilePhoto = {
        uri: asset.uri,
        type: asset.type ?? "image/jpeg",
        name: (asset as any).fileName ?? nameFromUri,
      };

      setProfilePhoto(photo);
      setPreview(asset.uri);
    }
  };

  const handleSubmit = async () => {
    setError("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const data = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== "") {
          data.append(key, value);
        }
      });

      if (profilePhoto) {
        data.append("profile_photo", {
          uri: profilePhoto.uri,
          type: profilePhoto.type,
          name: profilePhoto.name,
        } as unknown as Blob); // React Native FormData typing workaround
      }

      // NOTE: On a device/emulator, localhost may need to be changed
      // e.g. to your machine's IP or 10.0.2.2 (Android emulator).
      const response = await fetch("http://localhost:8000/auth/", {
        method: "POST",
        body: data,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (!response.ok) {
        let errMsg = "Signup failed";
        try {
          const errJson = await response.json();
          errMsg = (errJson as { detail?: string }).detail || errMsg;
        } catch {
          // ignore
        }
        throw new Error(errMsg);
      }

      // After signup, redirect to signin screen
      router.replace("/signin");
    } catch (err) {
      console.error(err);
      const message =
        err instanceof Error ? err.message : "An unknown error occurred";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header*/}
          <View style={{ marginBottom: 40 }}>
            <Text
              style={{
                color: "#f97316",
                fontSize: 32,
                fontWeight: "800",
                marginBottom: 4,
              }}
            >
              Purrfect
            </Text>
            <Text style={{ color: "#e5e7eb", fontSize: 18 }}>
              Create your account 🐾
            </Text>
            <Text style={{ color: "#9ca3af", marginTop: 4 }}>
              Join the community and help pets find loving homes.
            </Text>
          </View>

          {/* Form */}
          <View>
            {/* Name fields */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 4 }}>
                <TextField
                  label="First name"
                  value={form.first_name}
                  onChangeText={(text) => handleChange("first_name", text)}
                  placeholder="Luna"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 4 }}>
                <TextField
                  label="Last name"
                  value={form.last_name}
                  onChangeText={(text) => handleChange("last_name", text)}
                  placeholder="Whiskers"
                />
              </View>
            </View>

            <TextField
              label="Email"
              value={form.email}
              onChangeText={(text) => handleChange("email", text)}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              placeholder="you@example.com"
            />

            {/* Passwords */}
            <TextField
              label="Password"
              value={form.password}
              onChangeText={(text) => handleChange("password", text)}
              secureTextEntry
              placeholder="••••••••"
            />
            <TextField
              label="Confirm password"
              value={form.confirmPassword}
              onChangeText={(text) => handleChange("confirmPassword", text)}
              secureTextEntry
              placeholder="••••••••"
            />

            {/* Preferences */}
            <Text style={styles.sectionLabel}>Adoption preferences</Text>

            <View style={styles.rowWrap}>
              <View style={styles.pickerField}>
                <Text style={styles.pickerLabel}>Species</Text>
                <Picker
                  selectedValue={form.preferred_species}
                  onValueChange={(value: string) =>
                    handleChange("preferred_species", value)
                  }
                  style={styles.picker}
                >
                  <Picker.Item label="Any" value="any" />
                  <Picker.Item label="Dog" value="dog" />
                  <Picker.Item label="Cat" value="cat" />
                </Picker>
              </View>

              <View style={styles.pickerField}>
                <Text style={styles.pickerLabel}>Size</Text>
                <Picker
                  selectedValue={form.preferred_size}
                  onValueChange={(value: string) =>
                    handleChange("preferred_size", value)
                  }
                  style={styles.picker}
                >
                  <Picker.Item label="Any" value="any" />
                  <Picker.Item label="Small" value="small" />
                  <Picker.Item label="Medium" value="medium" />
                  <Picker.Item label="Large" value="large" />
                </Picker>
              </View>
            </View>

            <View style={styles.rowWrap}>
              <View style={styles.pickerField}>
                <Text style={styles.pickerLabel}>Temperament</Text>
                <Picker
                  selectedValue={form.temperament}
                  onValueChange={(value: string) =>
                    handleChange("temperament", value)
                  }
                  style={styles.picker}
                >
                  <Picker.Item label="Any" value="any" />
                  <Picker.Item label="Calm" value="calm" />
                  <Picker.Item label="Playful" value="playful" />
                  <Picker.Item label="Friendly" value="friendly" />
                  <Picker.Item label="Energetic" value="energetic" />
                  <Picker.Item label="Gentle" value="gentle" />
                </Picker>
              </View>

              <View style={styles.pickerField}>
                <Text style={styles.pickerLabel}>Activity level</Text>
                <Picker
                  selectedValue={form.activity_level}
                  onValueChange={(value: string) =>
                    handleChange("activity_level", value)
                  }
                  style={styles.picker}
                >
                  <Picker.Item label="Any" value="any" />
                  <Picker.Item label="Low" value="low" />
                  <Picker.Item label="Moderate" value="moderate" />
                  <Picker.Item label="High" value="high" />
                </Picker>
              </View>
            </View>

            {/* Age range */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 4 }}>
                <TextField
                  label="Min age"
                  value={form.min_age}
                  onChangeText={(text) => handleChange("min_age", text)}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 4 }}>
                <TextField
                  label="Max age"
                  value={form.max_age}
                  onChangeText={(text) => handleChange("max_age", text)}
                  keyboardType="numeric"
                  placeholder="20"
                />
              </View>
            </View>

            {/* Profile Photo */}
            <Text style={styles.sectionLabel}>Profile photo</Text>
            <View style={styles.photoRow}>
              <Image source={{ uri: preview }} style={styles.avatar} />
              <TouchableOpacity onPress={handlePickImage}>
                <Text style={styles.photoButtonText}>
                  Choose profile photo
                </Text>
              </TouchableOpacity>
            </View>

            {/* Error */}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {/* Submit Button */}
            <Button
              title="Sign up"
              onPress={handleSubmit}
              loading={loading}
              style={{ marginTop: 8 }}
            />

            {/* Link to Signin  */}
            <View
              style={{
                marginTop: 16,
                flexDirection: "row",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#9ca3af" }}>
                Already have an account?{" "}
              </Text>
              <TouchableOpacity onPress={() => router.push("/signin")}>
                <Text
                  style={{
                    color: "#f97316",
                    fontWeight: "600",
                    textDecorationLine: "underline",
                  }}
                >
                  Sign in
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default SignupScreen;

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  row: {
    flexDirection: "row",
    marginBottom: 8,
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 8,
  },
  sectionLabel: {
    color: "#e5e7eb",
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 4,
  },
  pickerField: {
    flexBasis: "48%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#4b5563",
    backgroundColor: "#111827",
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 4,
    marginBottom: 8,
  },
  pickerLabel: {
    color: "#9ca3af",
    fontSize: 12,
    marginBottom: 2,
  },
  picker: {
    height: 40,
    color: "#e5e7eb",
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#f97316",
    marginRight: 12,
  },
  photoButtonText: {
    fontSize: 14,
    color: "#e5e7eb",
    textDecorationLine: "underline",
  },
  errorText: {
    textAlign: "center",
    color: "#fca5a5",
    fontWeight: "600",
    marginTop: 8,
  },
});
