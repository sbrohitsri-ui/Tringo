import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../src/theme/ThemeProvider";
import { api } from "../src/lib/api";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "How do I raise a complaint?",
  "Book the gym for tomorrow",
  "How do visitor passes work?",
  "Show my pending dues",
];

export default function AskScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm Tringo Assistant. How can I help with your home today?" },
  ]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async (q?: string) => {
    const question = (q ?? text).trim();
    if (!question) return;
    setText("");
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setLoading(true);
    try {
      const r = await api.ask(question);
      setMsgs((m) => [...m, { role: "assistant", content: r.answer }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: "Sorry, I couldn't reach the server." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()} testID="back">
            <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <LinearGradient colors={colors.gradient as unknown as [string, string]} style={styles.dot}>
              <Ionicons name="sparkles" size={14} color="#fff" />
            </LinearGradient>
            <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700", marginLeft: 8 }}>Ask Tringo</Text>
          </View>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          {msgs.map((m, i) => (
            <View key={i} style={{ alignItems: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 10 }}>
              <View
                style={[
                  styles.bubble,
                  m.role === "user"
                    ? { backgroundColor: colors.primary, borderBottomRightRadius: 4 }
                    : { backgroundColor: colors.muted, borderBottomLeftRadius: 4 },
                ]}
              >
                <Text style={{ color: m.role === "user" ? "#fff" : colors.textPrimary, fontSize: 15, lineHeight: 21 }}>{m.content}</Text>
              </View>
            </View>
          ))}
          {loading && <Text style={{ color: colors.textMuted }}>Thinking…</Text>}

          {msgs.length <= 1 && (
            <View style={{ marginTop: 20 }}>
              <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: "700", letterSpacing: 1, marginBottom: 8 }}>SUGGESTED</Text>
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity key={s} testID={`sugg-${s}`} onPress={() => send(s)} style={[styles.sugg, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={{ color: colors.textPrimary, fontWeight: "500" }}>{s}</Text>
                  <Ionicons name="arrow-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <TextInput
            testID="ask-input"
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => send()}
            placeholder="Ask anything about your home…"
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, color: colors.textPrimary, fontSize: 15 }}
          />
          <TouchableOpacity testID="send" onPress={() => send()} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="arrow-up" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, maxWidth: "82%" },
  sugg: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  inputRow: { flexDirection: "row", alignItems: "center", padding: 12, borderTopWidth: 1, gap: 10 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
