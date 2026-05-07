import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { Card } from "../../src/components/Card";
import { Badge } from "../../src/components/Badge";
import { api } from "../../src/lib/api";

const FLOW = ["Submitted", "Assigned", "In Progress", "Resolved"];

export default function TicketDetail() {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [t, setT] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => api.getComplaint(String(id)).then(setT).catch(() => {}), [id]);
  useEffect(() => { load(); }, [load]);

  const send = async () => {
    if (!msg.trim()) return;
    const r = await api.addMessage(String(id), msg.trim());
    setT(r);
    setMsg("");
  };

  const advance = async () => {
    const r = await api.advanceComplaint(String(id));
    setT(r);
  };

  if (!t) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} />;

  const stageIdx = FLOW.indexOf(t.status);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()} testID="back">
            <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700" }} numberOfLines={1}>Ticket Details</Text>
          <TouchableOpacity testID="advance" onPress={advance}>
            <Ionicons name="play-forward-outline" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Badge label={t.status} />
          <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: "800", marginTop: 8 }}>{t.title}</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 6, lineHeight: 22 }}>{t.description}</Text>
          <View style={{ flexDirection: "row", marginTop: 10, gap: 16 }}>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t.issue_type} · {t.priority}</Text>
          </View>

          <Text style={[styles.section, { color: colors.textPrimary }]}>Timeline</Text>
          <Card>
            {FLOW.map((s, i) => {
              const reached = i <= stageIdx;
              return (
                <View key={s} style={styles.stage}>
                  <View style={[styles.stageDot, { backgroundColor: reached ? colors.primary : colors.muted, borderColor: reached ? colors.primary : colors.border }]}>
                    {reached && <Ionicons name="checkmark" size={12} color="#fff" />}
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={{ color: reached ? colors.textPrimary : colors.textMuted, fontWeight: "600" }}>{s}</Text>
                  </View>
                  {i < FLOW.length - 1 && <View style={[styles.stageLine, { backgroundColor: i < stageIdx ? colors.primary : colors.border }]} />}
                </View>
              );
            })}
          </Card>

          <Text style={[styles.section, { color: colors.textPrimary }]}>Conversation</Text>
          {(t.messages || []).length === 0 && (
            <Text style={{ color: colors.textMuted }}>No messages yet — send the first.</Text>
          )}
          {(t.messages || []).map((m: any) => {
            const me = m.from === "user";
            return (
              <View key={m.id} style={{ alignItems: me ? "flex-end" : "flex-start", marginBottom: 8 }}>
                <View style={[styles.bubble, { backgroundColor: me ? colors.primary : colors.muted }]}>
                  <Text style={{ color: me ? "#fff" : colors.textPrimary }}>{m.content}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <TextInput
            testID="ticket-msg"
            value={msg}
            onChangeText={setMsg}
            onSubmitEditing={send}
            placeholder="Send a message…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, color: colors.textPrimary }}
          />
          <TouchableOpacity testID="ticket-send" onPress={send} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="send" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  section: { fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 10 },
  stage: { flexDirection: "row", alignItems: "center", paddingVertical: 8, position: "relative" },
  stageDot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  stageLine: { position: "absolute", left: 10, top: 30, bottom: -4, width: 2 },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, maxWidth: "82%" },
  inputRow: { flexDirection: "row", alignItems: "center", padding: 12, borderTopWidth: 1, gap: 10 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
