import { Text as RNText } from "react-native";
import { WORDMARK_FONT, useBrandFont } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";

/** "MubinFlow" in Montserrat; the system bold font until it loads. */
export function Wordmark(p: { size?: number }) {
  const font = useBrandFont();
  const { colors } = useTheme();
  const size = p.size ?? 22;
  return (
    <RNText accessibilityRole="header" style={{
      color: colors.text, fontSize: size, lineHeight: size + 6,
      ...(font === "loaded"
        ? { fontFamily: WORDMARK_FONT } : { fontWeight: "700" as const }),
    }}>
      MubinFlow
    </RNText>
  );
}
