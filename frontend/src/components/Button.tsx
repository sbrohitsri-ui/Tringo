import React from "react";
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../theme/ThemeProvider";
import { radius } from "../theme/tokens";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "outline";
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  icon?: React.ReactNode;
};

export function Button({ title, onPress, variant = "primary", loading, disabled, testID, style, icon }: Props) {
  const { colors } = useTheme();

  if (variant === "primary") {
    return (
      <TouchableOpacity
        testID={testID}
        activeOpacity={0.85}
        onPress={onPress}
        disabled={disabled || loading}
        style={[{ borderRadius: radius.md, overflow: "hidden", opacity: disabled ? 0.5 : 1 }, style]}
      >
        <LinearGradient
          colors={colors.gradient as unknown as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.btn}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View style={styles.row}>
              {icon}
              <Text style={[styles.txt, { color: "#fff", marginLeft: icon ? 8 : 0 }]}>{title}</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const bg =
    variant === "secondary" ? colors.muted : variant === "outline" ? "transparent" : "transparent";
  const border = variant === "outline" ? colors.border : "transparent";
  const txt = colors.textPrimary;

  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.7}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.btn,
        { backgroundColor: bg, borderRadius: radius.md, borderWidth: 1, borderColor: border, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={txt} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text style={[styles.txt, { color: txt, marginLeft: icon ? 8 : 0 }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  txt: { fontSize: 16, fontWeight: "600", letterSpacing: -0.1 },
});
