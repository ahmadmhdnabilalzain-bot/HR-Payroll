import type { ReactNode } from "react";
import { View } from "react-native";
import { space } from "../theme/tokens";
import { Text } from "./Text";

/** Said plainly, with a next step if there is one. */
export function EmptyState(p: { title: string; detail?: string;
  action?: ReactNode }) {
  return (
    <View accessible accessibilityRole="summary"
      accessibilityLabel={[p.title, p.detail].filter(Boolean).join(". ")}
      style={{ alignItems: "center", gap: space.s2, padding: space.s6 }}>
      <Text variant="headline" align="center">{p.title}</Text>
      {p.detail === undefined ? null
        : <Text variant="body" tone="muted" align="center">{p.detail}</Text>}
      {p.action}
    </View>
  );
}
