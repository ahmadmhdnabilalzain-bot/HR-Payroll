import type { ReactNode } from "react";
import { View } from "react-native";
import { MIN_TARGET, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Glyph } from "./Glyph";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export interface RowProps {
  title: string;
  detail?: string;
  /** Anything at the far end: a Badge, a Money. */
  trailing?: ReactNode;
  /** Tapping opens something: shows the (mirrored) chevron. */
  onPress?: () => void;
  /** Spoken label; defaults to title and detail. */
  label?: string;
  hint?: string;
}

/** A list row: title, detail, trailing content, chevron if tappable. */
export function Row(p: RowProps) {
  const { colors } = useTheme();
  const label = p.label ?? [p.title, p.detail].filter(Boolean).join(", ");
  const body = (
    <View style={{ flexDirection: "row", alignItems: "center",
      minHeight: MIN_TARGET, gap: space.s3, paddingVertical: space.s2,
      paddingHorizontal: space.s4 }}>
      <View style={{ flex: 1 }}>
        <Text variant="body">{p.title}</Text>
        {p.detail === undefined ? null
          : <Text variant="meta" tone="muted">{p.detail}</Text>}
      </View>
      {p.trailing}
      {p.onPress === undefined ? null
        : <Glyph name="chevron" size={16} color={colors.textFaint} />}
    </View>
  );
  if (p.onPress === undefined) {
    return <View accessible accessibilityLabel={label}>{body}</View>;
  }
  return (
    <Pressy label={label} hint={p.hint} onPress={p.onPress}>{body}</Pressy>
  );
}
