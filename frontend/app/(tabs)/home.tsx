import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Card } from "../../src/components/Card";
import { api } from "../../src/lib/api";

const QA = [
  { key: "complaint", label: "Complaint", icon: "alert-circle-outline", route: "/complaint" },
  { key: "amenity", label: "Book", icon: "calendar-outline", route: "/booking" },
  { key: "visitor", label: "Visitor", icon: "qr-code-outline", route: "/visitor" },
  { key: "dues", label: "Pay Dues", icon: "wallet-outline", route: "/payments" },
];

const FEATURES = [
  { key: "help", label: "Local Help", desc: "Maids, cleaners", icon: "sparkles-outline" },
  { key: "directory", label: "Directory", desc: "Resident contacts", icon: "book-outline" },
  { key: "memories", label: "Memories", desc: "Community photos", icon: "images-outline" },
  { key: "services", label: "Services", desc: "Vendors & repairs", icon: "construct-outline" },
  { key: "classifieds", label: "Classifieds", desc: "Buy / sell", icon: "pricetags-outline" },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>({ stats: {}, announcements: [] });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.dashboard();
      setData(r);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    api.seedDemoPayments().catch(() => {});
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        testID="home-scroll"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            testID="profile-icon"
            onPress={() => router.push("/(tabs)/profile")}
            style={[styles.avatar, { backgroundColor: colors.primarySoft }]}
          >
            <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 16 }}>
              {(user?.name || "T").charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.hello, { color: colors.textMuted }]}>Good day,</Text>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {user?.name || "Resident"}
            </Text>
          </View>
          <View style={[styles.bldg, { backgroundColor: colors.muted }]}>
            <Text style={{ fontSize: 16 }}>🏙️</Text>
            <View style={{ marginLeft: 8 }}>
              <Text style={[styles.bldgName, { color: colors.textPrimary }]} numberOfLines={1}>
                {user?.building_name || "Building"}
              </Text>
              <Text style={[styles.bldgSub, { color: colors.textMuted }]}>Flat {user?.flat_number}</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.qaRow}>
          {QA.map((q) => (
            <TouchableOpacity
              key={q.key}
              testID={`qa-${q.key}`}
              onPress={() => router.push(q.route as any)}
              activeOpacity={0.8}
              style={[styles.qa, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.qaIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={q.icon as any} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.qaLabel, { color: colors.textPrimary }]}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Announcement banner */}
        {data.announcements?.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
            {data.announcements.map((a: any) => (
              <LinearGradient
                key={a.id}
                colors={colors.gradient as unknown as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.banner}
              >
                <Text style={styles.bannerCat}>{a.category?.toUpperCase()}</Text>
                <Text style={styles.bannerTitle} numberOfLines={2}>
                  {a.title}
                </Text>
                <Text style={styles.bannerBody} numberOfLines={2}>
                  {a.body}
                </Text>
              </LinearGradient>
            ))}
          </ScrollView>
        )}

        {/* My Activity */}
        <Text style={[styles.section, { color: colors.textPrimary }]}>My Activity</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[
            { label: "Open complaints", val: data.stats?.open_complaints || 0, icon: "alert-circle", color: colors.warning },
            { label: "Pending dues", val: data.stats?.pending_dues || 0, icon: "card", color: colors.primary },
            { label: "Bookings", val: data.stats?.upcoming_bookings || 0, icon: "calendar", color: colors.info },
          ].map((s) => (
            <Card key={s.label} style={{ flex: 1, padding: 14 }}>
              <Ionicons name={s.icon as any} size={18} color={s.color} />
              <Text style={[styles.stat, { color: colors.textPrimary }]}>{s.val}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{s.label}</Text>
            </Card>
          ))}
        </View>

        {/* Hero */}
        <Card style={{ marginTop: 20, padding: 0, overflow: "hidden" }}>
          <Image
            source={{ uri: "https://images.unsplash.com/photo-1774685110718-c5b4fe026144?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODh8MHwxfHNlYXJjaHwyfHxwcmVtaXVtJTIwbW9kZXJuJTIwcmVzaWRlbnRpYWwlMjBidWlsZGluZyUyMGV4dGVyaW9yfGVufDB8fHx8MTc3ODE2NzIxNnww&ixlib=rb-4.1.0&q=85" }}
            style={{ width: "100%", height: 140 }}
          />
          <View style={{ padding: 16 }}>
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>Welcome to Marina Heights</Text>
            <Text style={[styles.heroSub, { color: colors.textMuted }]}>
              Discover what&apos;s happening in your community today.
            </Text>
          </View>
        </Card>

        {/* Feature grid */}
        <Text style={[styles.section, { color: colors.textPrimary }]}>Explore</Text>
        <View style={styles.grid}>
          {FEATURES.map((f, i) => (
            <Card key={f.key} style={[{ width: i === 0 ? "100%" : "48%" }, styles.gridItem]}>
              <View style={[styles.gridIcon, { backgroundColor: colors.muted }]}>
                <Ionicons name={f.icon as any} size={20} color={colors.textPrimary} />
              </View>
              <Text style={[styles.gridLabel, { color: colors.textPrimary }]}>{f.label}</Text>
              <Text style={[styles.gridDesc, { color: colors.textMuted }]}>{f.desc}</Text>
            </Card>
          ))}
        </View>
      </ScrollView>

      {/* FAB Ask Tringo */}
      <TouchableOpacity
        testID="ask-tringo-fab"
        onPress={() => router.push("/ask")}
        style={[styles.fabWrap, { shadowColor: colors.primary }]}
        activeOpacity={0.85}
      >
        <LinearGradient colors={colors.gradient as unknown as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fab}>
          <Ionicons name="sparkles" size={20} color="#fff" />
          <Text style={styles.fabTxt}>Ask Tringo</Text>
        </LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  hello: { fontSize: 12, fontWeight: "500" },
  name: { fontSize: 22, fontWeight: "800", letterSpacing: -0.4, marginTop: 2 },
  bldg: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, maxWidth: 150 },
  bldgName: { fontSize: 12, fontWeight: "700" },
  bldgSub: { fontSize: 10, marginTop: 1 },
  qaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 24, marginBottom: 20 },
  qa: { flex: 1, alignItems: "center", paddingVertical: 14, marginHorizontal: 4, borderRadius: 16, borderWidth: 1 },
  qaIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  qaLabel: { fontSize: 12, fontWeight: "600" },
  banner: { width: 280, marginRight: 12, borderRadius: 16, padding: 18 },
  bannerCat: { color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  bannerTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginTop: 6 },
  bannerBody: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 4 },
  section: { fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 },
  stat: { fontSize: 24, fontWeight: "800", marginTop: 6 },
  statLabel: { fontSize: 11, marginTop: 2 },
  heroTitle: { fontSize: 18, fontWeight: "700" },
  heroSub: { fontSize: 13, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 },
  gridItem: { padding: 16, marginBottom: 0 },
  gridIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  gridLabel: { fontSize: 15, fontWeight: "600" },
  gridDesc: { fontSize: 12, marginTop: 2 },
  fabWrap: {
    position: "absolute",
    right: 20,
    bottom: 96,
    borderRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  fab: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 14, borderRadius: 28 },
  fabTxt: { color: "#fff", fontWeight: "700", marginLeft: 8 },
});
