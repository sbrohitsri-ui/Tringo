import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../src/theme/ThemeProvider";
import { useAuth } from "../../src/auth/AuthProvider";
import { Card } from "../../src/components/Card";
import { Badge } from "../../src/components/Badge";
import { api } from "../../src/lib/api";

const TABS: Array<{ key: "announcements" | "feed"; label: string }> = [
  { key: "announcements", label: "Announcements" },
  { key: "feed", label: "Community" },
];

export default function CommunityScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [tab, setTab] = useState<"announcements" | "feed">("announcements");
  const [anns, setAnns] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [composer, setComposer] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, p] = await Promise.all([api.listAnnouncements(), api.listPosts()]);
      setAnns(a);
      setPosts(p);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const post = async () => {
    if (!composer.trim()) return;
    await api.createPost({ content: composer.trim() });
    setComposer("");
    load();
  };

  const like = async (id: string) => {
    const r = await api.likePost(id);
    setPosts((ps) => ps.map((p) => (p.id === id ? r : p)));
  };

  const vote = async (id: string, idx: number) => {
    try {
      const r = await api.votePost(id, idx);
      setPosts((ps) => ps.map((p) => (p.id === id ? r : p)));
    } catch {}
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 32, fontWeight: "800", color: colors.textPrimary, letterSpacing: -0.5 }}>Community</Text>
      </View>

      <View style={{ flexDirection: "row", paddingHorizontal: 20, gap: 8 }}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              testID={`comm-tab-${t.key}`}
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
        {tab === "announcements" && (
          <>
            {anns.map((a) => (
              <Card key={a.id} style={{ marginBottom: 12 }}>
                <Badge label={a.category} tone="primary" />
                <Text style={[styles.title, { color: colors.textPrimary }]}>{a.title}</Text>
                <Text style={{ color: colors.textSecondary, marginTop: 6, lineHeight: 20 }}>{a.body}</Text>
              </Card>
            ))}
          </>
        )}

        {tab === "feed" && (
          <>
            <Card style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>{(user?.name || "T").charAt(0).toUpperCase()}</Text>
                </View>
                <TextInput
                  testID="composer"
                  placeholder="Share something with your neighbours…"
                  placeholderTextColor={colors.textMuted}
                  value={composer}
                  onChangeText={setComposer}
                  multiline
                  style={{ flex: 1, marginLeft: 12, color: colors.textPrimary, minHeight: 40, fontSize: 14 }}
                />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8 }}>
                <TouchableOpacity testID="post-btn" onPress={post} style={[styles.postBtn, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: "#fff", fontWeight: "700" }}>Post</Text>
                </TouchableOpacity>
              </View>
            </Card>

            {posts.length === 0 && (
              <Text style={{ color: colors.textMuted, textAlign: "center", marginTop: 20 }}>
                No posts yet. Be the first!
              </Text>
            )}

            {posts.map((p) => {
              const liked = p.likes?.includes(user?.id);
              const totalVotes = p.poll?.options?.reduce((s: number, o: any) => s + o.votes, 0) || 0;
              return (
                <Card key={p.id} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={[styles.avatar, { backgroundColor: colors.muted }]}>
                      <Text style={{ color: colors.textPrimary, fontWeight: "700" }}>{p.user_name?.charAt(0) || "R"}</Text>
                    </View>
                    <View style={{ marginLeft: 10 }}>
                      <Text style={{ color: colors.textPrimary, fontWeight: "600" }}>{p.user_name || "Resident"}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>Flat {p.flat_number}</Text>
                    </View>
                  </View>
                  <Text style={{ color: colors.textPrimary, marginTop: 12, fontSize: 15, lineHeight: 22 }}>{p.content}</Text>

                  {p.poll && (
                    <View style={{ marginTop: 12 }}>
                      {p.poll.options.map((o: any, i: number) => {
                        const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
                        return (
                          <TouchableOpacity key={i} onPress={() => vote(p.id, i)} testID={`vote-${p.id}-${i}`} style={[styles.poll, { borderColor: colors.border }]}>
                            <View style={[styles.pollFill, { width: `${pct}%`, backgroundColor: colors.primarySoft }]} />
                            <Text style={{ color: colors.textPrimary, fontWeight: "600" }}>{o.label}</Text>
                            <Text style={{ color: colors.textMuted, fontWeight: "600" }}>{pct}%</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  <View style={{ flexDirection: "row", marginTop: 12, gap: 16 }}>
                    <TouchableOpacity testID={`like-${p.id}`} onPress={() => like(p.id)} style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons name={liked ? "heart" : "heart-outline"} size={20} color={liked ? colors.primary : colors.textMuted} />
                      <Text style={{ color: liked ? colors.primary : colors.textMuted, marginLeft: 6, fontWeight: "600" }}>{p.likes?.length || 0}</Text>
                    </TouchableOpacity>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons name="chatbubble-outline" size={18} color={colors.textMuted} />
                      <Text style={{ color: colors.textMuted, marginLeft: 6, fontWeight: "600" }}>{p.comments?.length || 0}</Text>
                    </View>
                  </View>
                </Card>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999 },
  title: { fontSize: 17, fontWeight: "700", marginTop: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  postBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  poll: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderWidth: 1, borderRadius: 12, marginBottom: 8, overflow: "hidden", position: "relative" },
  pollFill: { position: "absolute", left: 0, top: 0, bottom: 0 },
});
