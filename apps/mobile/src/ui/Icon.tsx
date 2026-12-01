import { View } from "react-native";
import Svg, { Circle, Line, Path, Polyline, Rect } from "react-native-svg";
import type { JobId } from "../core/views";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/useTheme";

/**
 * Line icons on a 24-unit grid (stroke 2, round caps), drawn with
 * react-native-svg so they look the same on iOS, Android and the web.
 * Decorative: the control that holds an icon carries the label.
 */
export type IconName =
  | "home" | "clock" | "calendar" | "wallet" | "send" | "pen"
  | "folder" | "megaphone" | "chat" | "checkSquare" | "checkCircle"
  | "users" | "hourglass" | "alert" | "plane" | "sliders"
  | "chevron" | "eye" | "eyeOff";

type Shape =
  | { t: "path"; d: string }
  | { t: "circle"; cx: number; cy: number; r: number }
  | { t: "rect"; x: number; y: number; w: number; h: number; rx: number }
  | { t: "line"; x1: number; y1: number; x2: number; y2: number }
  | { t: "poly"; points: string };

const SHAPES: Record<IconName, readonly Shape[]> = {
  home: [{ t: "path", d:
    "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 " +
    "1-1-1z" }],
  clock: [{ t: "circle", cx: 12, cy: 12, r: 9 },
    { t: "poly", points: "12 7 12 12 15 14" }],
  calendar: [{ t: "rect", x: 3, y: 4, w: 18, h: 18, rx: 2 },
    { t: "line", x1: 16, y1: 2, x2: 16, y2: 6 },
    { t: "line", x1: 8, y1: 2, x2: 8, y2: 6 },
    { t: "line", x1: 3, y1: 10, x2: 21, y2: 10 }],
  wallet: [{ t: "rect", x: 3, y: 6, w: 18, h: 14, rx: 2 },
    { t: "line", x1: 3, y1: 10, x2: 21, y2: 10 },
    { t: "line", x1: 16, y1: 15, x2: 18, y2: 15 }],
  send: [{ t: "path", d: "M22 2 11 13" },
    { t: "path", d: "M22 2 15 22l-4-9-9-4 20-7z" }],
  pen: [{ t: "path", d: "M12 20h9" },
    { t: "path", d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" }],
  folder: [{ t: "path", d:
    "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 " +
    "2H5a2 2 0 0 1-2-2z" }],
  megaphone: [{ t: "path", d:
    "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" },
    { t: "path", d: "M16 8.5a5 5 0 0 1 0 7" },
    { t: "path", d: "M19 5.5a9 9 0 0 1 0 13" }],
  chat: [{ t: "path", d:
    "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" }],
  checkSquare: [{ t: "rect", x: 3, y: 3, w: 18, h: 18, rx: 2 },
    { t: "poly", points: "8 12 11 15 16 9" }],
  checkCircle: [{ t: "circle", cx: 12, cy: 12, r: 9 },
    { t: "poly", points: "8 12.5 11 15.5 16 9.5" }],
  users: [{ t: "circle", cx: 9, cy: 8, r: 4 },
    { t: "path", d: "M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1" },
    { t: "path", d: "M16 4.1a4 4 0 0 1 0 7.8" },
    { t: "path", d: "M22 21v-1a6 6 0 0 0-4-5.6" }],
  hourglass: [{ t: "line", x1: 6, y1: 2, x2: 18, y2: 2 },
    { t: "line", x1: 6, y1: 22, x2: 18, y2: 22 },
    { t: "path", d: "M7 2v4l5 6-5 6v4" },
    { t: "path", d: "M17 2v4l-5 6 5 6v4" }],
  alert: [{ t: "path", d:
    "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 " +
    "3.9a2 2 0 0 0-3.4 0z" },
    { t: "line", x1: 12, y1: 9, x2: 12, y2: 13 },
    { t: "line", x1: 12, y1: 17, x2: 12, y2: 17.01 }],
  plane: [{ t: "path", d:
    "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 " +
    "1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 " +
    "1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 " +
    "1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" }],
  sliders: [{ t: "line", x1: 4, y1: 21, x2: 4, y2: 14 },
    { t: "line", x1: 4, y1: 10, x2: 4, y2: 3 },
    { t: "line", x1: 12, y1: 21, x2: 12, y2: 12 },
    { t: "line", x1: 12, y1: 8, x2: 12, y2: 3 },
    { t: "line", x1: 20, y1: 21, x2: 20, y2: 16 },
    { t: "line", x1: 20, y1: 12, x2: 20, y2: 3 },
    { t: "line", x1: 1, y1: 14, x2: 7, y2: 14 },
    { t: "line", x1: 9, y1: 8, x2: 15, y2: 8 },
    { t: "line", x1: 17, y1: 16, x2: 23, y2: 16 }],
  chevron: [{ t: "poly", points: "9 6 15 12 9 18" }],
  eye: [{ t: "path", d: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" },
    { t: "circle", cx: 12, cy: 12, r: 3 }],
  eyeOff: [{ t: "path", d:
    "M17.9 17.9A10.8 10.8 0 0 1 12 19c-7 0-11-7-11-7a19.8 " +
    "19.8 0 0 1 5.1-5.9" },
    { t: "path", d:
      "M9.9 4.2A10.7 10.7 0 0 1 12 4c7 0 11 8 11 8a19.5 19.5 0 " +
      "0 1-2.2 3.2" },
    { t: "path", d: "M14.1 14.1a3 3 0 1 1-4.2-4.2" },
    { t: "line", x1: 1, y1: 1, x2: 23, y2: 23 }],
};

/** The icon of each job: every job has its own. */
export const JOB_ICON: Record<JobId, IconName> = {
  today: "clock", leave: "calendar", payslips: "wallet",
  requests: "send", announcements: "megaphone", messages: "chat",
  tasks: "checkSquare", sign: "pen", papers: "folder",
  approvals: "checkCircle", away: "plane", team: "users",
  waiting: "hourglass", expiries: "alert",
};

function drawShape(s: Shape, i: number, color: string, sw: number) {
  const common = { stroke: color, strokeWidth: sw, fill: "none",
    strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (s.t) {
    case "path": return <Path key={i} d={s.d} {...common} />;
    case "circle": return <Circle key={i} cx={s.cx} cy={s.cy} r={s.r}
      {...common} />;
    case "rect": return <Rect key={i} x={s.x} y={s.y} width={s.w}
      height={s.h} rx={s.rx} {...common} />;
    case "line": return <Line key={i} x1={s.x1} y1={s.y1} x2={s.x2}
      y2={s.y2} {...common} />;
    case "poly": return <Polyline key={i} points={s.points} {...common} />;
  }
}

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * One icon. Directional icons (the chevron) mirror in Arabic, as a
 * whole, so the arrow points the way the reader moves.
 */
export function Icon(p: IconProps) {
  const { colors } = useTheme();
  const { rtl } = useLocale();
  const size = p.size ?? 24;
  const directional = p.name === "chevron";
  const mirror = directional && rtl ? { transform: [{ scaleX: -1 }] } : {};
  return (
    <View accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={mirror}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {SHAPES[p.name].map((s, i) => drawShape(s, i,
          p.color ?? colors.text, p.strokeWidth ?? 2))}
      </Svg>
    </View>
  );
}
