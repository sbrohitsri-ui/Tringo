import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../src/auth/AuthProvider";
import { useTheme } from "../src/theme/ThemeProvider";

export default function Index() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();

  if (loading)
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  if (!user) return <Redirect href="/(auth)/phone" />;
  if (!user.onboarded) return <Redirect href="/(auth)/onboarding" />;
  return <Redirect href="/(tabs)/home" />;
}
