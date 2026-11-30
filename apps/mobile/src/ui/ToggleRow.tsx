import { Switch, View } from "react-native";
import { MIN_TARGET, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";

/** A label (and hint) with a switch; the whole row is the target. */
export function ToggleRow(p: { label: string; hint?: string;
  value: boolean; onChange: (next: boolean) => void;
  disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center",
      minHeight: MIN_TARGET + space.s2, gap: space.s3,
      paddingHorizontal: space.s4, paddingVertical: space.s2 }}>
      <View style={{ flex: 1 }}>
        <Text variant="body">{p.label}</Text>
        {p.hint === undefined ? null
          : <Text variant="meta" tone="muted">{p.hint}</Text>}
      </View>
      <Switch
        value={p.value}
        disabled={p.disabled === true}
        onValueChange={p.onChange}
        accessibilityLabel={p.label}
        trackColor={{ true: colors.ink, false: colors.border }}
        thumbColor={colors.surface}
      />
    </View>
  );
}
