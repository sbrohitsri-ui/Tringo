import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { Card } from "../../src/components/Card";
import { api } from "../../src/lib/api";

const TABS: Array<{ key: "buy_sell" | "services"; label: string }> = [
  { key: "buy_sell", label: "Buy / Sell" },
  { key: "services", label: "Services" },
];

const SERVICES = [
  { id: "s1", title: "Daily Cleaning", price: 25, description: "Trusted local cleaners", icon: "sparkles" },
  { id: "s2", title: "Electrician", price: 40, description: "Same-day in-flat repairs", icon: "flash" },
  { id: "s3", title: "Plumber", price: 35, description: "Leaks, fittings, drains", icon: "water" },
  { id: "s4", title: "Painter", price: 200, description: "Walls, doors, accents", icon: "color-palette" },
];

export default function MarketplaceScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState<"buy_sell" | "services">("buy_sell");
  const [items, setItems] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.listListings("buy_sell");
      setItems(r);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 32, fontWeight: "800", color: colors.textPrimary, letterSpacing: -0.5 }}>Marketplace</Text>
      </View>

      <View style={{ flexDirection: "row", paddingHorizontal: 20, gap: 8 }}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              testID={`mkt-tab-${t.key}`}
              onPress={() => setTab(t.key)}
              style={[styles.chip, { backgroundColor: active ? colors.primary : colors.muted }]}
            >
              <Text style={{ color: active ? "#fff" : colors.textSecondary, fontWeight: "600", fontSize: 13 }}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
      >
        {tab === "buy_sell" ? (
          <>
            {items.length === 0 && (
              <View style={{ alignItems: "center", paddingTop: 40 }}>
                <Ionicons name="storefront-outline" size={42} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, marginTop: 10 }}>No listings yet — be the first to list something.</Text>
              </View>
            )}
            {items.map((l) => (
              <Card key={l.id} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", flex: 1 }}>{l.title}</Text>
                  <Text style={{ color: colors.primary, fontWeight: "800" }}>${l.price}</Text>
                </View>
                <Text style={{ color: colors.textMuted, marginTop: 4 }} numberOfLines={2}>{l.description}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 8 }}>By {l.user_name} · Flat {l.flat_number}</Text>
              </Card>
            ))}
          </>
        ) : (
          SERVICES.map((s) => (
            <Card key={s.id} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={[styles.svcIcon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name={s.icon as any} size={22} color={colors.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700" }}>{s.title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>{s.description}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: "800" }}>${s.price}</Text>
                  <TouchableOpacity testID={`book-${s.id}`} style={[styles.bookBtn, { backgroundColor: colors.primary }]}>
                    <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Book</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999 },
  svcIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bookBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 9999, marginTop: 6 },
});
