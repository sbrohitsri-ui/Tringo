import React, { useState, useRef, useEffect } from "react";
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Button } from "../../src/components/Button";

const LEN = 6;

export default function OtpScreen() {
  const { colors } = useTheme();
  const { signIn } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ phone: string; devOtp?: string }>();
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>();
  const refs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const setAt = (i: number, v: string) => {
    const c = v.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = c;
    setDigits(next);
    if (c && i < LEN - 1) refs.current[i + 1]?.focus();
  };

  const onKey = (i: number, key: string) => {
    if (key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  };

  const verify = async () => {
    const code = digits.join("");
    if (code.length < LEN) return setErr("Enter the 6-digit code");
    setLoading(true);
    setErr(undefined);
    try {
      const r = await signIn(String(params.phone), code);
      if (r.is_new || !r.user.onboarded) router.replace("/(auth)/onboarding");
      else router.replace("/(tabs)/home");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1, padding: 24 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <TouchableOpacity onPress={() => router.back()} testID="otp-back" style={{ padding: 4 }}>
          <Ionicons name="chevron-back" size={28} color={colors.textPrimary} />
        </TouchableOpacity>

        <Text style={[styles.h1, { color: colors.textPrimary }]}>Enter verification code</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          We sent a 6-digit code to {String(params.phone)}
        </Text>

        <View style={styles.row}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={(r) => {
                refs.current[i] = r;
              }}
              testID={`otp-${i}`}
              value={d}
              onChangeText={(v) => setAt(i, v)}
              onKeyPress={(e) => onKey(i, e.nativeEvent.key)}
              keyboardType="number-pad"
              maxLength={1}
              style={[
                styles.cell,
                {
                  backgroundColor: colors.muted,
                  color: colors.textPrimary,
                  borderColor: d ? colors.primary : "transparent",
                },
              ]}
            />
          ))}
        </View>
        {err ? <Text style={{ color: colors.error, marginTop: 8 }}>{err}</Text> : null}

        {params.devOtp ? (
          <View style={[styles.devBox, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="information-circle" size={18} color={colors.primary} />
            <Text style={{ color: colors.primary, marginLeft: 8, fontWeight: "600" }}>
              Demo mode — OTP: {String(params.devOtp)}
            </Text>
          </View>
        ) : null}

        <View style={{ height: 24 }} />
        <Button title="Verify & continue" onPress={verify} loading={loading} testID="verify-otp-btn" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  h1: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginTop: 16 },
  sub: { fontSize: 15, marginTop: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 32, gap: 8 },
  cell: { flex: 1, height: 60, borderRadius: 12, textAlign: "center", fontSize: 24, fontWeight: "700", borderWidth: 2 },
  devBox: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, marginTop: 24 },
});
