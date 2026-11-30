/**
 * The few drawn marks the rail, tabs and index need beyond ui/Icon:
 * one stroke, 1.5 wide, round caps, 24 box, like the kit's icons.
 */
const PATHS = {
  grid: "M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 " +
    "13.5H20V20h-6.5z",
  fold: "M14.5 6l-6 6 6 6",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12a7 7 0 0 0-.1-1.2l1.9" +
    "-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3.2h-4l-.5 2.4a7 7 0 0 0-2 " +
    "1.2l-2.3-.9-2 3.4 1.9 1.5a7 7 0 0 0 0 2.4l-1.9 1.5 2 3.4 2.3-.9a7 " +
    "7 0 0 0 2 1.2l.5 2.4h4l.5-2.4a7 7 0 0 0 2-1.2l2.3.9 2-3.4-1.9-1.5" +
    "A7 7 0 0 0 19 12Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  history: "M4 12a8 8 0 1 0 2.6-5.9M4 4.5V9h4.5M12 8v4.5l3 1.5",
  filter: "M4 6h16M7 12h10M10 18h4",
  sliders: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.5v5M9 13.5v5",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  ask: "M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 " +
    "3.5v-3.5a2 2 0 0 1-1.5-2ZM9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.7" +
    "-.9 1.2M12 14.5h.01",
  letter: "M5 5.5h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-11a1" +
    " 1 0 0 1 1-1ZM4.5 7l7.5 6 7.5-6",
  doc: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM" +
    "14 3v5h5M9 13h6M9 17h6",
  clockin: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  plane: "M3.5 12 20 4.5 16.5 20l-4.7-5.2L3.5 12ZM11.8 14.8 20 4.5",
  slip: "M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17ZM9 8h6M9 12h6",
  pin: "M9 4.5h6M10 4.5v5l-3 4h10l-3-4v-5M12 13.5V20",
  external: "M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a" +
    "1.5 1.5 0 0 0 1.5-1.5V14M13 5h6v6M19 5l-8 8",
} as const;

export type GlyphName = keyof typeof PATHS;

export function Glyph(p: { name: GlyphName; size?: number }) {
  const size = p.size ?? 20;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.5} strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[p.name]} />
    </svg>
  );
}
