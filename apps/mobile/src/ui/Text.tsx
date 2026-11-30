import type { ReactNode } from "react";
import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import type { Palette, TextStep } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";

export type TextTone = "text" | "muted" | "faint" | "danger"
  | "warning" | "success" | "onInk";

const TONE: Record<TextTone, keyof Palette> = {
  text: "text", muted: "textMuted", faint: "textFaint",
  danger: "danger", warning: "warning", success: "success",
  onInk: "onInk",
};

export interface TextProps extends Omit<RNTextProps, "style"> {
  variant?: TextStep;
  tone?: TextTone;
  bold?: boolean;
  /** "start" follows the reading direction (right in Arabic). */
  align?: "start" | "center";
  children?: ReactNode;
}

/** Text in one step of the type scale; colour by tone, never raw. */
export function Text(p: TextProps) {
  const { variant = "body", tone = "text", bold = false, align,
    children, ...rest } = p;
  const { colors, type } = useTheme();
  const step = type[variant];
  const heading = variant === "title" || variant === "largeTitle"
    || variant === "display";
  return (
    <RNText
      {...rest}
      style={{
        color: colors[TONE[tone]],
        fontSize: step.size,
        lineHeight: step.lineHeight,
        fontWeight: bold || heading ? "600" : "400",
        ...(align === "center" ? { textAlign: "center" as const } : {}),
      }}
    >
      {children}
    </RNText>
  );
}
