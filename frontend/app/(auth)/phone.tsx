import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Button } from "../../src/components/Button";
import { Input } from "../../src/components/Input";

export default function PhoneScreen() {
  const { colors } = useTheme();
  const { requestOtp } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>();

  const send = async () => {
    if (phone.replace(/\D/g, "").length < 6) return setErr("Enter a valid phone number");
    setErr(undefined);
    setLoading(true);
    try {
      const dev = await requestOtp(phone);
      router.push({ pathname: "/(auth)/otp", params: { phone, devOtp: dev || "" } });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <LinearGradient colors={colors.gradient as unknown as [string, string]} style={styles.logo}>
              <Ionicons name="business" size={28} color="#fff" />
            </LinearGradient>
            <Text style={[styles.brandTxt, { color: colors.textPrimary }]}>Tringo</Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>
              Premium living, simplified.
            </Text>
          </View>

          <View style={{ marginTop: 48 }}>
            <Text style={[styles.h1, { color: colors.textPrimary }]}>Welcome</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Sign in with your registered mobile number to continue
            </Text>

            <View style={{ height: 32 }} />
            <Input
              label="Phone number"
              placeholder="+1 555 123 4567"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              testID="phone-input"
              errorText={err}
            />
            <View style={{ height: 16 }} />
            <Button title="Send OTP" onPress={send} loading={loading} testID="send-otp-btn" />
          </View>

          <View style={{ flex: 1 }} />
          <Text style={[styles.foot, { color: colors.textMuted }]} testID="auth-disclaimer">
            By continuing you agree to Tringo&apos;s terms and privacy policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  brand: { alignItems: "center", marginTop: 16 },
  logo: { width: 64, height: 64, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  brandTxt: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginTop: 14 },
  tagline: { fontSize: 14, marginTop: 4 },
  h1: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  sub: { fontSize: 16, marginTop: 6, lineHeight: 22 },
  foot: { fontSize: 12, textAlign: "center", marginTop: 12 },
});
