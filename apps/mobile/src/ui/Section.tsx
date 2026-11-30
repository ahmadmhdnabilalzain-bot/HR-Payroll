import type { ReactNode } from "react";
import { View } from "react-native";
import { space } from "../theme/tokens";
import { Text } from "./Text";

/** A titled group of content with a heading for screen readers. */
export function Section(p: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.s2 }}>
      <Text variant="meta" tone="muted" bold accessibilityRole="header">
        {p.title}
      </Text>
      {p.children}
    </View>
  );
}
