import { ActivityIndicator, View } from "react-native";
import { MIN_TARGET, radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  /** While true the button shows `workingLabel` and ignores taps. */
  working?: boolean;
  workingLabel?: string;
  disabled?: boolean;
  hint?: string;
}

/** Primary (ink) or secondary (grey); shows its working word. */
export function Button(p: ButtonProps) {
  const { colors } = useTheme();
  const primary = (p.variant ?? "primary") === "primary";
  const working = p.working === true;
  const off = p.disabled === true;
  const bg = off ? colors.disabledBg
    : primary ? colors.ink : colors.buttonSecondary;
  const fg = off ? colors.disabledText
    : primary ? colors.onInk : colors.onButtonSecondary;
  const tone = off ? "faint" : primary ? "onInk" : "text";
  const label = working ? (p.workingLabel ?? p.label) : p.label;
  return (
    <Pressy
      label={label}
      hint={p.hint}
      disabled={off || working}
      onPress={p.onPress}
      style={{ backgroundColor: bg, borderRadius: radius.control,
        minHeight: MIN_TARGET + 4, paddingHorizontal: space.s4,
        justifyContent: "center" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center",
        justifyContent: "center", gap: space.s2 }}>
        {working ? <ActivityIndicator size="small" color={fg} /> : null}
        <Text variant="headline" bold align="center" tone={tone}>
          {label}
        </Text>
      </View>
    </Pressy>
  );
}
