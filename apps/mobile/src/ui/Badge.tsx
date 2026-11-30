import { View } from "react-native";
import { radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Text, type TextTone } from "./Text";

export type BadgeTone = "neutral" | "danger" | "warning" | "success"
  | "ink";

/** A small pill: a count or a state word (colour never alone). */
export function Badge(p: { text: string; tone?: BadgeTone;
  label?: string }) {
  const { colors } = useTheme();
  const tone = p.tone ?? "neutral";
  const look: Record<BadgeTone, [string, TextTone]> = {
    neutral: [colors.surface2, "muted"],
    danger: [colors.dangerSoft, "danger"],
    warning: [colors.warningSoft, "warning"],
    success: [colors.successSoft, "success"],
    ink: [colors.ink, "onInk"],
  };
  const [bg, fg] = look[tone];
  return (
    <View
      accessible
      accessibilityLabel={p.label ?? p.text}
      style={{ backgroundColor: bg, borderRadius: radius.pill,
        minWidth: 24, minHeight: 24, paddingHorizontal: space.s2,
        alignItems: "center", justifyContent: "center" }}
    >
      <Text variant="caption" bold tone={fg}>{p.text}</Text>
    </View>
  );
}
