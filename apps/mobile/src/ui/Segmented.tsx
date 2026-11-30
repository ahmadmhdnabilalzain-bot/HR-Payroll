import { View } from "react-native";
import { MIN_TARGET, radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export interface Choice<T extends string> { value: T; label: string }

/** A short either-or choice (e.g. the language); one is selected. */
export function Segmented<T extends string>(p: {
  choices: readonly Choice<T>[]; value: T; onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup"
      style={{ flexDirection: "row", gap: space.s2 }}>
      {p.choices.map((c) => {
        const on = c.value === p.value;
        return (
          <Pressy key={c.value} label={c.label} role="radio" selected={on}
            onPress={() => p.onChange(c.value)}
            style={{ flex: 1, minHeight: MIN_TARGET,
              borderRadius: radius.control, justifyContent: "center",
              backgroundColor: on ? colors.ink : colors.buttonSecondary }}>
            <Text variant="body" bold align="center"
              tone={on ? "onInk" : "text"}>{c.label}</Text>
          </Pressy>
        );
      })}
    </View>
  );
}
