import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../src/theme/ThemeProvider";
import { Button } from "../src/components/Button";
import { api } from "../src/lib/api";

function nextDays(n: number) {
  const out: { d: string; label: string; sub: string }[] = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const dt = new Date(today);
    dt.setDate(today.getDate() + i);
    const iso = dt.toISOString().slice(0, 10);
    out.push({
      d: iso,
      label: dt.toLocaleDateString(undefined, { weekday: "short" }),
      sub: dt.getDate().toString(),
    });
  }
  return out;
}

export default function BookingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [data, setData] = useState<any>({ amenities: [], slots: [] });
  const [facility, setFacility] = useState<string>("");
  const [date, setDate] = useState<string>(nextDays(7)[0].d);
  const [slot, setSlot] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const days = nextDays(7);

  useEffect(() => {
    api.amenities().then((r) => {
      setData(r);
      setFacility(r.amenities?.[0]?.id || "");
      setSlot(r.slots?.[0] || "");
    });
  }, []);

  const submit = async () => {
    if (!facility || !slot) return;
    setLoading(true);
    try {
      const a = data.amenities.find((x: any) => x.id === facility);
      await api.createBooking({ facility: a?.name || facility, date, slot });
      Alert.alert("Booked", `Your ${a?.name} booking on ${date} at ${slot} is confirmed.`);
      router.back();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()} testID="back">
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700" }}>Book Amenity</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>FACILITY</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          {data.amenities.map((a: any) => {
            const active = facility === a.id;
            return (
              <TouchableOpacity
                key={a.id}
                testID={`fac-${a.id}`}
                onPress={() => setFacility(a.id)}
                style={[styles.fac, { backgroundColor: active ? colors.primary : colors.muted }]}
              >
                <Ionicons name={a.icon} size={18} color={active ? "#fff" : colors.textSecondary} />
                <Text style={{ color: active ? "#fff" : colors.textPrimary, fontWeight: "600", marginLeft: 6 }}>{a.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>DATE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {days.map((d) => {
            const active = date === d.d;
            return (
              <TouchableOpacity
                key={d.d}
                testID={`day-${d.d}`}
                onPress={() => setDate(d.d)}
                style={[styles.day, { backgroundColor: active ? colors.primary : colors.muted }]}
              >
                <Text style={{ color: active ? "#fff" : colors.textMuted, fontSize: 11, fontWeight: "700" }}>{d.label.toUpperCase()}</Text>
                <Text style={{ color: active ? "#fff" : colors.textPrimary, fontSize: 18, fontWeight: "700" }}>{d.sub}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={[styles.label, { color: colors.textSecondary }]}>TIME SLOT</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {data.slots.map((s: string) => {
            const active = slot === s;
            return (
              <TouchableOpacity
                key={s}
                testID={`slot-${s}`}
                onPress={() => setSlot(s)}
                style={[styles.slot, { backgroundColor: active ? colors.primary : colors.muted, borderColor: active ? colors.primary : colors.border }]}
              >
                <Text style={{ color: active ? "#fff" : colors.textPrimary, fontWeight: "600", fontSize: 13 }}>{s}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 28 }} />
        <Button title="Confirm booking" onPress={submit} loading={loading} testID="confirm-booking" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 },
  fac: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9999 },
  day: { width: 56, height: 70, alignItems: "center", justifyContent: "center", borderRadius: 14, marginRight: 8 },
  slot: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
});
