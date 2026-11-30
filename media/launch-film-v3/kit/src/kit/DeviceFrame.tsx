import React from "react";
import { Img, staticFile } from "remotion";
import { C, FONT } from "./theme";
import { DepthShadow } from "./Stage";
import { EaseSpec, lerp, prog, resolveEase, useKitFrame } from "./time";

export type CursorPoint = { f: number; x: number; y: number };

export type DeviceFrameProps = {
  kind?: "browser" | "phone";
  /** image in /public (a real product capture). If omitted, children fill the screen. */
  src?: string;
  /** height / width of the image file. Default per kind: browser 0.625 (the 2880x1800 capture), phone 4.1667 (the 1080x4500 capture). Pass it for any other capture or it will be stretched. */
  srcAspect?: number;
  /** width of the whole device in px (height follows the aspect ratio) */
  width?: number;
  /** centre position in px of the parent */
  x?: number;
  y?: number;
  /** vertical scroll over the image: [from, to] as 0..1 of the scrollable range, over [startFrame, startFrame+durFrames] */
  scroll?: { from: number; to: number; start: number; dur: number; ease?: EaseSpec };
  /** cursor keyframes in SCREEN coordinates as 0..1 fractions of the screen box. Interpolated with ease and a slight arc. */
  cursor?: CursorPoint[];
  /** kit frames at which the cursor clicks (ripple + press) */
  clicks?: number[];
  /** arc: sideways bow of the cursor path as a fraction of path length. Odoo cursor paths are curved (0.08-0.15). */
  arc?: number;
  elevation?: number;
  children?: React.ReactNode;
};

const ASPECT = { browser: 1.6, phone: 9 / 19.5 };

/** Device frame with real capture, cursor path, click ripple and layered depth shadow. */
export const DeviceFrame: React.FC<DeviceFrameProps> = ({
  kind = "browser",
  src,
  srcAspect,
  width = 1200,
  x = 960,
  y = 540,
  scroll,
  cursor,
  clicks = [],
  arc = 0.1,
  elevation = 0.6,
  children,
}) => {
  const f = useKitFrame();
  const bar = kind === "browser" ? 40 : 0;
  const bezel = kind === "phone" ? 14 : 0;
  const screenW = width - bezel * 2;
  const screenH = kind === "browser" ? screenW / ASPECT.browser : screenW / ASPECT.phone;
  const height = screenH + bar + bezel * 2;
  const radius = kind === "phone" ? 52 : 16;

  // image fit: cover width; image height from file aspect is unknown at build time, so fit-width + scroll range by `imgAspect`
  const imgAspect = srcAspect ?? (kind === "phone" ? 4500 / 1080 : 1800 / 2880); // h / w of the image file
  const imgH = screenW * imgAspect;
  const range = Math.max(0, imgH - screenH);
  const s = scroll ? lerp(scroll.from, scroll.to, prog(f, scroll.start, scroll.dur, scroll.ease ?? "inOut")) : 0;

  // cursor position (screen fractions) -> px inside the screen
  let cx = 0;
  let cy = 0;
  let show = false;
  if (cursor && cursor.length) {
    show = f >= cursor[0].f;
    let i = 0;
    while (i < cursor.length - 1 && f > cursor[i + 1].f) i++;
    const a = cursor[i];
    const b = cursor[Math.min(i + 1, cursor.length - 1)];
    const u = a === b ? 1 : resolveEase("inOut")(Math.max(0, Math.min(1, (f - a.f) / Math.max(1, b.f - a.f))));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const bow = Math.sin(Math.PI * u) * arc;
    cx = (lerp(a.x, b.x, u) + -dy * bow) * screenW;
    cy = (lerp(a.y, b.y, u) + dx * bow) * screenH;
  }
  const lastClick = [...clicks].filter((c) => c <= f).pop();
  const press = lastClick === undefined ? 0 : 1 - prog(f - lastClick, 0, 5, "out");

  return (
    <div style={{ position: "absolute", left: x - width / 2, top: y - height / 2, width, height }}>
      <DepthShadow elevation={elevation} radius={radius} style={{ width, height }}>
        <div
          style={{
            width,
            height,
            borderRadius: radius,
            overflow: "hidden",
            background: kind === "phone" ? "#0B0B0A" : C.paper2,
            padding: bezel,
            boxSizing: "border-box",
            border: kind === "phone" ? "1px solid #3A3935" : `1px solid ${C.line}`,
          }}
        >
          {kind === "browser" ? (
            <div style={{ height: bar, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", background: C.paper2, borderBottom: `1px solid ${C.line}`, margin: -bezel, marginBottom: 0, boxSizing: "content-box", width }}>
              {["#D9D5CB", "#D9D5CB", "#D9D5CB"].map((c, i) => (
                <span key={i} style={{ width: 11, height: 11, borderRadius: 11, background: c }} />
              ))}
              <span style={{ marginLeft: 18, flex: 1, height: 22, borderRadius: 11, background: C.paper, border: `1px solid ${C.line}`, fontFamily: FONT, fontSize: 12, color: C.ink3, display: "flex", alignItems: "center", paddingLeft: 12 }}>
                app.mubinflow.example
              </span>
            </div>
          ) : null}
          <div style={{ position: "relative", width: screenW, height: screenH, overflow: "hidden", borderRadius: kind === "phone" ? radius - bezel : 0, background: C.paper }}>
            {src ? (
              <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: -s * range, width: screenW, height: imgH }} />
            ) : (
              children
            )}
            {kind === "phone" ? (
              <div style={{ position: "absolute", top: 10, left: "50%", marginLeft: -48, width: 96, height: 26, borderRadius: 13, background: "#0B0B0A" }} />
            ) : null}
            {clicks.map((c) => (
              <ClickRipple key={c} at={c} x={interpAt(cursor, c, "x") * screenW} y={interpAt(cursor, c, "y") * screenH} />
            ))}
            {show ? <Cursor x={cx} y={cy} press={press} /> : null}
          </div>
        </div>
      </DepthShadow>
    </div>
  );
};

const interpAt = (cursor: CursorPoint[] | undefined, frame: number, k: "x" | "y"): number => {
  if (!cursor?.length) return 0.5;
  let best = cursor[0];
  for (const p of cursor) if (p.f <= frame) best = p;
  return best[k];
};

export const Cursor: React.FC<{ x: number; y: number; press?: number; size?: number }> = ({ x, y, press = 0, size = 30 }) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 20 28" style={{ position: "absolute", left: x - 2, top: y - 2, transform: `scale(${1 - 0.12 * press})`, transformOrigin: "2px 2px", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))" }}>
    <path d="M2 2 L2 22 L7.4 17.2 L11 25.6 L14.2 24.2 L10.6 16 L18 15.4 Z" fill="#15140F" stroke="#FAF9F6" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

/** Click ripple: 8 thin spokes radiate from the click point while a ring expands (Odoo click starburst: spokes live ~4 frames). */
export const ClickRipple: React.FC<{ at: number; x: number; y: number; frames?: number; spokes?: number; color?: string }> = ({ at, x, y, frames = 9, spokes = 8, color = C.ink }) => {
  const f = useKitFrame();
  const t = f - at;
  if (t < 0 || t > frames) return null;
  const p = prog(t, 0, frames, "out");
  const r0 = 8 + 8 * p;
  const r1 = 22 + 46 * p;
  return (
    <svg width={200} height={200} style={{ position: "absolute", left: x - 100, top: y - 100, overflow: "visible", opacity: 1 - p * 0.9 }}>
      {Array.from({ length: spokes }).map((_, i) => {
        const a = (i / spokes) * Math.PI * 2 + 0.2;
        return <line key={i} x1={100 + Math.cos(a) * r0} y1={100 + Math.sin(a) * r0} x2={100 + Math.cos(a) * r1} y2={100 + Math.sin(a) * r1} stroke={color} strokeWidth={2.2} strokeLinecap="round" />;
      })}
      <circle cx={100} cy={100} r={10 + 40 * p} fill="none" stroke={C.accent} strokeWidth={3 * (1 - p) + 0.5} />
    </svg>
  );
};
