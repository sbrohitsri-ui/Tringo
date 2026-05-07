import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Button } from "../../src/components/Button";
import { Input } from "../../src/components/Input";

const ROLES: Array<{ key: "Owner" | "Tenant" | "Family"; icon: string; desc: string }> = [
  { key: "Owner", icon: "key-outline", desc: "I own this flat" },
  { key: "Tenant", icon: "home-outline", desc: "I rent this flat" },
  { key: "Family", icon: "people-outline", desc: "I'm a family member" },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const { user, completeOnboarding } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name || "");
  const [role, setRole] = useState<"Owner" | "Tenant" | "Family">("Owner");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>();

  const submit = async () => {
    if (!name.trim()) return setErr("Please enter your name");
    setLoading(true);
    setErr(undefined);
    try {
      await completeOnboarding(name.trim(), role);
      router.replace("/(tabs)/home");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          <Text style={[styles.h1, { color: colors.textPrimary }]}>Let&apos;s set you up</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Tell us a bit about you so we can personalize your experience.
          </Text>

          <View style={styles.flatPill}>
            <View style={[styles.pillBg, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="business" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: "700", marginLeft: 6 }}>
                {user?.building_name || "Building"} · Flat {user?.flat_number || "—"}
              </Text>
            </View>
          </View>

          <View style={{ height: 24 }} />
          <Input label="Full name" placeholder="John Doe" value={name} onChangeText={setName} testID="onboard-name" />

          <View style={{ height: 24 }} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>YOUR ROLE</Text>
          <View style={{ height: 8 }} />
          {ROLES.map((r) => {
            const active = role === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                testID={`role-${r.key}`}
                onPress={() => setRole(r.key)}
                activeOpacity={0.8}
                style={[
                  styles.role,
                  {
                    backgroundColor: colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={[styles.roleIcon, { backgroundColor: active ? colors.primarySoft : colors.muted }]}>
                  <Ionicons name={r.icon as any} size={20} color={active ? colors.primary : colors.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.roleTitle, { color: colors.textPrimary }]}>{r.key}</Text>
                  <Text style={[styles.roleDesc, { color: colors.textMuted }]}>{r.desc}</Text>
                </View>
                {active ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
              </TouchableOpacity>
            );
          })}

          {err ? <Text style={{ color: colors.error, marginTop: 8 }}>{err}</Text> : null}
          <View style={{ height: 24 }} />
          <Button title="Continue" onPress={submit} loading={loading} testID="onboard-submit" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  sub: { fontSize: 15, marginTop: 6 },
  flatPill: { flexDirection: "row", marginTop: 16 },
  pillBg: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9999 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  role: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  roleIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  roleTitle: { fontSize: 16, fontWeight: "600" },
  roleDesc: { fontSize: 13, marginTop: 2 },
});
