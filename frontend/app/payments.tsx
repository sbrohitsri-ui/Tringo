import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../src/theme/ThemeProvider";
import { Card } from "../src/components/Card";
import { Badge } from "../src/components/Badge";
import { api } from "../src/lib/api";

export default function PaymentsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(() => api.listPayments().then(setItems).catch(() => {}), []);
  useEffect(() => { api.seedDemoPayments().finally(load); }, [load]);

  const pay = async (id: string) => {
    try {
      await api.pay(id);
      Alert.alert("Paid", "Payment completed successfully.");
      load();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  const pending = items.filter((i) => i.status === "pending");
  const paid = items.filter((i) => i.status === "paid");
  const total = pending.reduce((s, i) => s + i.amount, 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()} testID="back">
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700" }}>Payments</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Card style={{ backgroundColor: colors.primary }}>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "700", letterSpacing: 1 }}>TOTAL DUE</Text>
          <Text style={{ color: "#fff", fontSize: 36, fontWeight: "800", marginTop: 4, letterSpacing: -0.5 }}>${total.toFixed(2)}</Text>
          <Text style={{ color: "rgba(255,255,255,0.85)", marginTop: 4 }}>{pending.length} pending invoice{pending.length === 1 ? "" : "s"}</Text>
        </Card>

        <Text style={[styles.section, { color: colors.textPrimary }]}>Pending</Text>
        {pending.length === 0 && <Text style={{ color: colors.textMuted }}>No pending dues 🎉</Text>}
        {pending.map((p) => (
          <Card key={p.id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: "700", fontSize: 16 }}>{p.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>Due {p.due_date}</Text>
              </View>
              <Text style={{ color: colors.textPrimary, fontWeight: "800", fontSize: 18 }}>${p.amount}</Text>
            </View>
            <TouchableOpacity testID={`pay-${p.id}`} onPress={() => pay(p.id)} style={[styles.payBtn, { backgroundColor: colors.primary }]}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>Pay now</Text>
            </TouchableOpacity>
          </Card>
        ))}

        <Text style={[styles.section, { color: colors.textPrimary }]}>History</Text>
        {paid.map((p) => (
          <Card key={p.id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: "600", fontSize: 15 }}>{p.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>Paid · {p.due_date}</Text>
              </View>
              <Badge label="paid" />
              <Text style={{ color: colors.textSecondary, marginLeft: 12 }}>${p.amount}</Text>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  section: { fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 },
  payBtn: { paddingVertical: 12, borderRadius: 12, alignItems: "center", marginTop: 12 },
});
