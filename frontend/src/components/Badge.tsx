import React from "react";
import { View, Text } from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import { radius } from "../theme/tokens";

const STATUS_MAP: Record<string, "success" | "warning" | "info" | "error" | "primary" | "muted"> = {
  Submitted: "info",
  Assigned: "warning",
  "In Progress": "primary",
  Resolved: "success",
  pending: "warning",
  paid: "success",
  Confirmed: "success",
  Owner: "primary",
  Tenant: "info",
  Family: "muted",
};

export function Badge({ label, tone }: { label: string; tone?: keyof typeof STATUS_MAP | "success" | "warning" | "info" | "error" | "primary" | "muted" }) {
  const { colors } = useTheme();
  const t = (tone as any) || STATUS_MAP[label] || "muted";
  const bg: Record<string, string> = {
    success: "rgba(22,163,74,0.12)",
    warning: "rgba(245,158,11,0.14)",
    info: "rgba(59,130,246,0.12)",
    error: "rgba(220,38,38,0.12)",
    primary: colors.primarySoft,
    muted: colors.muted,
  };
  const fg: Record<string, string> = {
    success: colors.success,
    warning: colors.warning,
    info: colors.info,
    error: colors.error,
    primary: colors.primary,
    muted: colors.textSecondary,
  };
  return (
    <View style={{ backgroundColor: bg[t], paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: "flex-start" }}>
      <Text style={{ color: fg[t], fontSize: 11, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" }}>{label}</Text>
    </View>
  );
}
