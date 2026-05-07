import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Card } from "../../src/components/Card";
import { Badge } from "../../src/components/Badge";

export default function ProfileScreen() {
  const { colors, mode, setMode, isDark } = useTheme();
  const { user, signOut, updateProfile } = useAuth();

  const togglePhone = async () => {
    await updateProfile({ phone_visible: !user?.phone_visible });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <Text style={{ fontSize: 32, fontWeight: "800", color: colors.textPrimary, letterSpacing: -0.5 }}>Profile</Text>

        <Card style={{ marginTop: 20, alignItems: "center", paddingVertical: 28 }}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={{ color: colors.primary, fontSize: 32, fontWeight: "800" }}>
              {(user?.name || "T").charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "700", marginTop: 12 }}>
            {user?.name || "Resident"}
          </Text>
          <Text style={{ color: colors.textMuted, marginTop: 4 }}>
            {user?.building_name} · Flat {user?.flat_number}
          </Text>
          <View style={{ marginTop: 10 }}>
            <Badge label={user?.role || "Resident"} tone="primary" />
          </View>
        </Card>

        <Text style={[styles.section, { color: colors.textMuted }]}>ACCOUNT</Text>
        <Card style={{ paddingVertical: 4 }}>
          <Row icon="call-outline" label="Phone" value={user?.phone_visible ? user?.phone : "Hidden"} />
          <Divider colors={colors} />
          <View style={styles.row}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
              <Ionicons name="eye-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>Show phone to neighbours</Text>
            </View>
            <Switch
              testID="phone-visibility"
              value={!!user?.phone_visible}
              onValueChange={togglePhone}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
          <Divider colors={colors} />
          <Row icon="mail-outline" label="Email" value={user?.email || "Not set"} />
        </Card>

        <Text style={[styles.section, { color: colors.textMuted }]}>RESIDENCE</Text>
        <Card style={{ paddingVertical: 4 }}>
          <Row icon="people-outline" label="Family members" value={`${user?.family_members?.length || 0}`} />
          <Divider colors={colors} />
          <Row icon="car-outline" label="Vehicles" value={`${user?.vehicles?.length || 0}`} />
          <Divider colors={colors} />
          <Row icon="calendar-outline" label="Lease" value={user?.lease_start ? `${user.lease_start} → ${user.lease_end}` : "Not set"} />
          <Divider colors={colors} />
          <Row icon="folder-outline" label="Document vault" value={`${user?.documents?.length || 0} files`} />
        </Card>

        <Text style={[styles.section, { color: colors.textMuted }]}>APPEARANCE</Text>
        <Card style={{ flexDirection: "row", padding: 6 }}>
          {(["light", "dark", "system"] as const).map((m) => {
            const active = mode === m;
            return (
              <TouchableOpacity
                key={m}
                testID={`theme-${m}`}
                onPress={() => setMode(m)}
                style={[styles.themeBtn, { backgroundColor: active ? colors.primary : "transparent" }]}
              >
                <Ionicons
                  name={m === "light" ? "sunny-outline" : m === "dark" ? "moon-outline" : "phone-portrait-outline"}
                  size={16}
                  color={active ? "#fff" : colors.textSecondary}
                />
                <Text style={{ color: active ? "#fff" : colors.textSecondary, fontWeight: "600", marginLeft: 6, textTransform: "capitalize" }}>{m}</Text>
              </TouchableOpacity>
            );
          })}
        </Card>

        <TouchableOpacity testID="sign-out" onPress={signOut} style={[styles.signOut, { borderColor: colors.border }]}>
          <Ionicons name="log-out-outline" size={18} color={colors.error} />
          <Text style={{ color: colors.error, fontWeight: "700", marginLeft: 8 }}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, value }: { icon: string; label: string; value?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Ionicons name={icon as any} size={20} color={colors.textSecondary} />
      <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 14 }} numberOfLines={1}>{value}</Text>
    </View>
  );
}
function Divider({ colors }: { colors: any }) {
  return <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: 8 }} />;
}

const styles = StyleSheet.create({
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  section: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginTop: 24, marginBottom: 8, paddingHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 8 },
  rowLabel: { flex: 1, marginLeft: 12, fontSize: 15, fontWeight: "500" },
  themeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 10 },
  signOut: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, marginTop: 24, borderRadius: 14, borderWidth: 1 },
});
