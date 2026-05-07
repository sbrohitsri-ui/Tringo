import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { lightColors, darkColors, ThemeColors } from "./tokens";

type Mode = "light" | "dark" | "system";

type Ctx = {
  mode: Mode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (m: Mode) => void;
};

const ThemeCtx = createContext<Ctx | null>(null);

const KEY = "tringo-theme-mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<Mode>("system");

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === "light" || v === "dark" || v === "system") setModeState(v);
    });
  }, []);

  const setMode = (m: Mode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m);
  };

  const isDark = mode === "system" ? system === "dark" : mode === "dark";
  const colors = useMemo(() => (isDark ? darkColors : (lightColors as ThemeColors)), [isDark]);

  return (
    <ThemeCtx.Provider value={{ mode, isDark, colors: colors as ThemeColors, setMode }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("ThemeProvider missing");
  return ctx;
}
