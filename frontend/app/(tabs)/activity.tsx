import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { Card } from "../../src/components/Card";
import { Badge } from "../../src/components/Badge";
import { api } from "../../src/lib/api";

const TABS = [
  { key: "all", label: "All" },
  { key: "Submitted", label: "Open" },
  { key: "In Progress", label: "In Progress" },
  { key: "Resolved", label: "Resolved" },
];

function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Overdue";
  const h = Math.floor(ms / 3600000);
  if (h > 24) return `${Math.floor(h / 24)}d left`;
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function ActivityScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (t = tab) => {
    try {
      const r = await api.listComplaints(t === "all" ? undefined : t);
      setItems(r);
    } catch {}
  }, [tab]);

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  const filtered = tab === "Submitted"
    ? items.filter((i) => i.status === "Submitted" || i.status === "Assigned")
    : items;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Activity</Text>
        <TouchableOpacity testID="new-complaint" onPress={() => router.push("/complaint")} style={[styles.newBtn, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="add" size={18} color={colors.primary} />
          <Text style={{ color: colors.primary, fontWeight: "700", marginLeft: 4 }}>New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }} style={{ marginTop: 8, maxHeight: 44 }}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              testID={`tab-${t.key}`}
              onPress={() => setTab(t.key)}
              style={[styles.chip, { backgroundColor: active ? colors.primary : colors.muted }]}
            >
              <Text style={{ color: active ? "#fff" : colors.textSecondary, fontWeight: "600", fontSize: 13 }}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
      >
        {filtered.length === 0 && (
          <View style={{ alignItems: "center", paddingTop: 60 }}>
            <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, marginTop: 12 }}>No tickets yet</Text>
            <TouchableOpacity onPress={() => router.push("/complaint")} style={{ marginTop: 16 }} testID="empty-new">
              <Text style={{ color: colors.primary, fontWeight: "700" }}>Raise your first complaint →</Text>
            </TouchableOpacity>
          </View>
        )}
        {filtered.map((c) => (
          <TouchableOpacity
            key={c.id}
            testID={`ticket-${c.id}`}
            activeOpacity={0.85}
            onPress={() => router.push(`/ticket/${c.id}`)}
          >
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Badge label={c.status} />
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>SLA · {timeLeft(c.sla_due)}</Text>
              </View>
              <Text style={[styles.ticketTitle, { color: colors.textPrimary }]} numberOfLines={1}>{c.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13 }} numberOfLines={2}>{c.description}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons name="flag-outline" size={14} color={colors.textMuted} />
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginLeft: 4 }}>{c.priority}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginLeft: 12 }}>· {c.issue_type}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20 },
  title: { fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  newBtn: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9999 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999 },
  ticketTitle: { fontSize: 16, fontWeight: "700", marginTop: 10, marginBottom: 4 },
});
