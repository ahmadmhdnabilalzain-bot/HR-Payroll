import { useRef, type ReactNode } from "react";
import {
  Animated, Platform, Pressable, type AccessibilityRole,
  type StyleProp, type ViewStyle,
} from "react-native";
import { DURATION, motion, useReducedMotion } from "../theme/motion";
import { MIN_TARGET } from "../theme/tokens";

export interface PressyProps {
  onPress?: (() => void) | undefined;
  disabled?: boolean;
  label: string;
  hint?: string | undefined;
  role?: AccessibilityRole;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const APressable = Animated.createAnimatedComponent(Pressable);

/**
 * A pressable with a 44 pt minimum target and press feedback: a quick
 * fade and a slight shrink (opacity and transform only). With reduced
 * motion the fade stays, instantly, and nothing moves.
 */
export function Pressy(p: PressyProps) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  const to = (value: number) => Animated.timing(v, {
    toValue: value,
    duration: motion(DURATION.fast, reduced),
    useNativeDriver: Platform.OS !== "web",
  }).start();
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] });
  const scale = v.interpolate({
    inputRange: [0, 1], outputRange: [1, reduced ? 1 : 0.98],
  });
  return (
    <APressable
      accessibilityRole={p.role ?? "button"}
      accessibilityLabel={p.label}
      accessibilityHint={p.hint}
      accessibilityState={{
        disabled: p.disabled === true,
        ...(p.selected === undefined ? {} : { selected: p.selected }),
      }}
      disabled={p.disabled === true || p.onPress === undefined}
      onPress={p.onPress}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      style={[
        { minHeight: MIN_TARGET, minWidth: MIN_TARGET, opacity,
          transform: [{ scale }] },
        p.style,
      ]}
    >
      {p.children}
    </APressable>
  );
}
