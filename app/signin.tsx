import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Screen } from "../src/components/layout/Screen";
import { Button } from "../src/components/ui/Button";
import { TextField } from "../src/components/ui/TextField";
import { useAuthContext } from "../src/context/AuthContext";

export default function SignInScreen() {
  const router = useRouter();
  const { signIn } = useAuthContext();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  );

  const validate = () => {
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Email is required";
    if (!password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSignIn = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/home");
    } catch (e: any) {
      console.error("Sign in error:", e);
      Alert.alert("Sign in failed", e?.message || "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: "center" }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
            Welcome back, human 🐾
          </Text>
          <Text style={{ color: "#9ca3af", marginTop: 4 }}>
            Sign in to find your next furry friend or report a stray nearby.
          </Text>
        </View>

        <View>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
            error={errors.email}
            placeholder="you@example.com"
          />

          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={errors.password}
            placeholder="••••••••"
          />

          <Button
            title="Sign in"
            onPress={handleSignIn}
            loading={submitting}
            style={{ marginTop: 8 }}
          />

          {/* Go to signup screen */}
          <View
            style={{
              marginTop: 16,
              flexDirection: "row",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#9ca3af" }}>Don&apos;t have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/signup")}>
              <Text
                style={{
                  color: "#f97316",
                  fontWeight: "600",
                  textDecorationLine: "underline",
                }}
              >
                Sign up
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
