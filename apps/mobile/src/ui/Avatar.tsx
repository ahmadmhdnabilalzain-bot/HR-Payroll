import { View } from "react-native";
import { initialsOf } from "../core/viewmodels/home-tiles";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";

/**
 * A round badge of the person's initials: ink on onInk. Decorative:
 * the name next to it carries the meaning.
 */
export function Avatar(p: { name: string; size?: number }) {
  const { colors } = useTheme();
  const size = p.size ?? 40;
  return (
    <View accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2,
        backgroundColor: colors.ink, alignItems: "center",
        justifyContent: "center" }}>
      <Text variant={size >= 48 ? "title" : "headline"} bold tone="onInk">
        {initialsOf(p.name)}
      </Text>
    </View>
  );
}
