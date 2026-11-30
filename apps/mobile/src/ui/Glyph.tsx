import { View, type ViewStyle } from "react-native";
import type { JobId } from "../core/views";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/useTheme";

export type GlyphName =
  | "clock" | "doc" | "calendar" | "bell" | "chat" | "check"
  | "people" | "alert" | "chevron";

/** Which glyph each job uses. */
export const JOB_GLYPH: Record<JobId, GlyphName> = {
  today: "clock", leave: "calendar", payslips: "doc", requests: "doc",
  announcements: "bell", messages: "chat", tasks: "check", sign: "doc",
  papers: "doc", approvals: "check", away: "calendar", team: "people",
  waiting: "clock", expiries: "alert",
};

const box = (w: number, h: number, c: string, r = 2): ViewStyle =>
  ({ width: w, height: h, borderWidth: 2, borderColor: c, borderRadius: r });
const bar = (w: number, c: string): ViewStyle =>
  ({ width: w, height: 2, backgroundColor: c, borderRadius: 1 });

/** Simple View-drawn glyphs (no icon font); decorative, not read. */
export function Glyph(p: { name: GlyphName; size?: number; color?: string }) {
  const { colors } = useTheme();
  const { rtl } = useLocale();
  const c = p.color ?? colors.text;
  const s = p.size ?? 24;
  const frame: ViewStyle = { width: s, height: s,
    alignItems: "center", justifyContent: "center", gap: 3 };
  const hidden = { accessibilityElementsHidden: true,
    importantForAccessibility: "no-hide-descendants" as const };
  switch (p.name) {
    case "chevron":
      // Drawn shape: physical borders, mirrored as a whole in RTL.
      return (
        <View {...hidden} style={[frame,
          { transform: [{ scaleX: rtl ? -1 : 1 }] }]}>
          <View style={{ width: 9, height: 9, borderTopWidth: 2,
            borderRightWidth: 2, borderColor: c,
            transform: [{ rotate: "45deg" }] }} />
        </View>
      );
    case "clock":
      return (
        <View {...hidden} style={frame}>
          <View style={[box(s - 4, s - 4, c, s), { alignItems: "center" }]}>
            <View style={{ width: 2, height: 7, backgroundColor: c,
              marginTop: 3 }} />
          </View>
        </View>
      );
    case "calendar":
      return (
        <View {...hidden} style={frame}>
          <View style={[box(s - 4, s - 6, c, 3), { paddingTop: 5, gap: 3 }]}>
            <View style={bar(s - 10, c)} />
          </View>
        </View>
      );
    case "bell":
      return (
        <View {...hidden} style={frame}>
          <View style={box(s - 8, s - 8, c, s)} />
          <View style={bar(s - 4, c)} />
        </View>
      );
    case "chat":
      return (
        <View {...hidden} style={frame}>
          <View style={[box(s - 4, s - 8, c, 5), { padding: 4, gap: 3 }]}>
            <View style={bar(s - 14, c)} />
          </View>
        </View>
      );
    case "check":
      return (
        <View {...hidden} style={frame}>
          <View style={{ width: 12, height: 7, borderLeftWidth: 2,
            borderBottomWidth: 2, borderColor: c,
            transform: [{ rotate: "-45deg" }] }} />
        </View>
      );
    case "people":
      return (
        <View {...hidden} style={frame}>
          <View style={{ width: 9, height: 9, borderRadius: 5,
            borderWidth: 2, borderColor: c }} />
          <View style={box(s - 6, 8, c, 6)} />
        </View>
      );
    case "alert":
      return (
        <View {...hidden} style={frame}>
          <View style={box(s - 4, s - 4, c, s)} />
          <View style={{ position: "absolute", width: 2, height: 8,
            backgroundColor: c }} />
        </View>
      );
    case "doc":
      return (
        <View {...hidden} style={frame}>
          <View style={[box(s - 8, s - 2, c, 3), { padding: 3, gap: 4 }]}>
            <View style={bar(s - 18, c)} />
            <View style={bar(s - 18, c)} />
          </View>
        </View>
      );
  }
}
