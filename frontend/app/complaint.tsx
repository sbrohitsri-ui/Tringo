import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, TextInput, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../src/theme/ThemeProvider";
import { Button } from "../src/components/Button";
import { Input } from "../src/components/Input";
import { api } from "../src/lib/api";

const TYPES = ["Plumbing", "Electrical", "Cleaning", "Security", "Lift", "Other"];
const PRIORITIES: Array<"Low" | "Medium" | "High" | "Urgent"> = ["Low", "Medium", "High", "Urgent"];

export default function ComplaintScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [issueType, setIssueType] = useState("Plumbing");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Urgent">("Medium");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!title.trim() || !desc.trim()) return Alert.alert("Missing", "Please add a title and description");
    setLoading(true);
    try {
      await api.createComplaint({ issue_type: issueType, title, description: desc, priority });
      router.replace("/(tabs)/activity");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity testID="back" onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: "700" }}>Raise Complaint</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>ISSUE TYPE</Text>
          <View style={styles.chips}>
            {TYPES.map((t) => {
              const active = issueType === t;
              return (
                <TouchableOpacity key={t} testID={`type-${t}`} onPress={() => setIssueType(t)} style={[styles.chip, { backgroundColor: active ? colors.primary : colors.muted }]}>
                  <Text style={{ color: active ? "#fff" : colors.textSecondary, fontWeight: "600", fontSize: 13 }}>{t}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ height: 16 }} />
          <Input label="Title" placeholder="Short summary" value={title} onChangeText={setTitle} testID="comp-title" />
          <View style={{ height: 12 }} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>DESCRIPTION</Text>
          <TextInput
            testID="comp-desc"
            multiline
            value={desc}
            onChangeText={setDesc}
            placeholder="Add details so the team can resolve faster…"
            placeholderTextColor={colors.textMuted}
            style={[styles.textarea, { backgroundColor: colors.muted, color: colors.textPrimary }]}
          />

          <View style={{ height: 12 }} />
          <Text style={[styles.label, { color: colors.textSecondary }]}>PRIORITY</Text>
          <View style={styles.chips}>
            {PRIORITIES.map((p) => {
              const active = priority === p;
              return (
                <TouchableOpacity key={p} testID={`prio-${p}`} onPress={() => setPriority(p)} style={[styles.chip, { backgroundColor: active ? colors.primary : colors.muted }]}>
                  <Text style={{ color: active ? "#fff" : colors.textSecondary, fontWeight: "600", fontSize: 13 }}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ height: 24 }} />
          <Button title="Submit complaint" onPress={submit} loading={loading} testID="submit-comp" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9999 },
  textarea: { minHeight: 120, borderRadius: 12, padding: 14, textAlignVertical: "top", fontSize: 15 },
});
