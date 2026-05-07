import React from "react";
import { TextInput, View, Text, StyleSheet } from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import { radius } from "../theme/tokens";

type Props = React.ComponentProps<typeof TextInput> & {
  label?: string;
  errorText?: string;
};

export function Input({ label, errorText, style, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ width: "100%" }}>
      {label && <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.textMuted}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            backgroundColor: colors.muted,
            color: colors.textPrimary,
            borderColor: focused ? colors.primary : "transparent",
            borderRadius: radius.md,
          },
          style,
        ]}
      />
      {errorText ? <Text style={[styles.err, { color: colors.error }]}>{errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  input: { minHeight: 52, paddingHorizontal: 16, fontSize: 16, borderWidth: 2 },
  err: { fontSize: 12, marginTop: 4 },
});
