import type { ReactNode } from "react";
import { View } from "react-native";
import { radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

/** A white (dark: raised) panel with a hairline border. */
export function Card(p: { children: ReactNode; padded?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{
      backgroundColor: colors.surface, borderRadius: radius.panel,
      borderWidth: 1, borderColor: colors.hairline,
      padding: p.padded === false ? 0 : space.s4, overflow: "hidden",
    }}>
      {p.children}
    </View>
  );
}
