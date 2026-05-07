import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import { useTheme } from "../src/theme/ThemeProvider";
import { Card } from "../src/components/Card";
import { Input } from "../src/components/Input";
import { Button } from "../src/components/Button";
import { api } from "../src/lib/api";

export default function VisitorScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState<"guest" | "delivery">("guest");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = () => api.listVisitors().then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!name.trim()) return Alert.alert("Missing", "Enter visitor name");
    setLoading(true);
    try {
      const valid = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      await api.createVisitor({ name, purpose, valid_until: valid });
      setName("");
      load();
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
        <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700" }}>Visitor Pass</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Card>
          <Text style={[styles.label, { color: colors.textSecondary }]}>NEW PASS</Text>
          <View style={{ flexDirection: "row", marginTop: 8, gap: 8 }}>
            {(["guest", "delivery"] as const).map((p) => {
              const active = purpose === p;
              return (
                <TouchableOpacity key={p} testID={`purpose-${p}`} onPress={() => setPurpose(p)} style={[styles.pTab, { backgroundColor: active ? colors.primary : colors.muted }]}>
                  <Ionicons name={p === "guest" ? "person-outline" : "cube-outline"} size={16} color={active ? "#fff" : colors.textSecondary} />
                  <Text style={{ color: active ? "#fff" : colors.textPrimary, fontWeight: "600", marginLeft: 6, textTransform: "capitalize" }}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={{ height: 12 }} />
          <Input label="Visitor name" placeholder="John" value={name} onChangeText={setName} testID="visitor-name" />
          <View style={{ height: 12 }} />
          <Button title="Generate pass" onPress={create} loading={loading} testID="generate-pass" />
        </Card>

        <Text style={[styles.section, { color: colors.textPrimary }]}>History</Text>
        {items.length === 0 && (
          <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: 12 }}>No visitors yet</Text>
        )}
        {items.map((v) => (
          <Card key={v.id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: "700", fontSize: 16 }}>{v.name}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2, textTransform: "capitalize" }}>{v.purpose} · Code {v.code}</Text>
              </View>
              <View style={{ padding: 6, backgroundColor: "#fff", borderRadius: 8 }}>
                <QRCode value={v.qr_payload} size={64} />
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  pTab: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9999 },
  section: { fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 },
});
