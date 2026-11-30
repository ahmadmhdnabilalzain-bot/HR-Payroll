import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { C, FONT, NUMS, cropStyle } from "../main/parts";

/* Cover art. 9:16 covers keep everything that matters inside the central 1080x1350 (the profile grid crops to
 * it); 16:9 thumbnails use the whole frame. Two grounds: ink (option A) and paper (option B). One focal visual:
 * a real screen in depth, or a figure. Hook of three to six words, readable at 200 px wide. */
type Region = [number, number, number, number];
export type CoverProps = { ground: "ink" | "paper"; label: string; hook: string[]; kicker?: string; src?: string; region?: Region; figure?: string; wall?: string[]; rtl?: boolean };
export const Cover: React.FC<CoverProps> = ({ ground, label, hook, kicker, src, region = [232, 150, 1000, 625], figure, wall, rtl }) => {
  const { width: W, height: H } = useVideoConfig(), tall = H > W, ink = ground === "ink";
  const fg = ink ? C.paper : C.ink, sub = ink ? C.g3 : "#4a515c";
  const sy = tall ? (H - 1350) / 2 : 0, sh = tall ? 1350 : H;                       // the safe band
  const hs = tall ? (hook.join("").length > 26 ? 128 : 150) : 132;
  const textH = 150 + hook.length * hs + (kicker ? 100 : 0);
  const room = tall ? sh - textH - 70 - 250 : 9999, pw0 = tall ? 900 : 880, ph0 = (pw0 * region[3]) / region[2], k = Math.min(1, room / ph0), pw = pw0 * Math.max(0.6, k), ph = (pw * region[3]) / region[2];
  return (
    <AbsoluteFill style={{ backgroundColor: ink ? "#0a0d12" : "#eef0f2", fontFamily: FONT, direction: rtl ? "rtl" : "ltr" }}>
      <AbsoluteFill style={{ background: ink ? "radial-gradient(ellipse 90% 55% at 50% 62%, rgba(201,204,209,0.2) 0%, rgba(201,204,209,0) 70%)" : "linear-gradient(160deg, #ffffff 0%, #f0f2f4 50%, #d8dce1 100%)" }} />
      <div style={{ position: "absolute", width: 4, height: 4, overflow: "hidden", opacity: 0.01 }}>{[...(src ? [src] : []), ...(wall ?? [])].map((s) => <Img key={s} src={staticFile(`cap/${s}.png`)} style={{ width: 4 }} />)}</div>
      {/* label and hook */}
      <div style={{ position: "absolute", left: tall ? 70 : 110, right: tall ? 70 : undefined, width: tall ? undefined : 860, top: sy + (tall ? 70 : 150), textAlign: tall ? "center" : rtl ? "right" : "left" }}>
        <div style={{ display: "inline-block", fontSize: tall ? 38 : 30, letterSpacing: rtl ? 0 : 6, textTransform: "uppercase", fontWeight: 600, color: ink ? C.warm : C.ink, borderBottom: `5px solid ${C.warm}`, paddingBottom: 12, marginBottom: 42 }}>{label}</div>
        {hook.map((l, i) => <div key={i} style={{ fontSize: hs, fontWeight: 700, letterSpacing: rtl ? 0 : -hs * 0.035, lineHeight: rtl ? 1.18 : 1.0, color: fg }}>{l}</div>)}
        {kicker ? <div style={{ marginTop: 34, fontSize: tall ? 46 : 38, color: sub, fontWeight: 500 }}>{kicker}</div> : null}
      </div>
      {/* focal visual */}
      {src ? (
        <div style={{ position: "absolute", left: tall ? W / 2 - pw / 2 : W - pw - 90, top: tall ? sy + 70 + textH + 50 : H / 2 - ph / 2 + 10, width: pw, height: ph, perspective: 1800, direction: "ltr" }}>
          <div style={{ width: pw, height: ph, borderRadius: 26, backgroundColor: "#fff", ...cropStyle(src, region, pw), transform: `rotateX(${tall ? 10 : 5}deg) rotateY(${tall ? -9 : -16}deg) rotateZ(${tall ? 1.5 : 0}deg)`, boxShadow: ink ? "0 70px 160px rgba(0,0,0,0.75), 0 0 0 2px rgba(255,255,255,0.16)" : "40px 70px 140px rgba(16,21,28,0.32), 0 0 0 1px rgba(16,21,28,0.08)" }} />
        </div>
      ) : null}
      {figure ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: tall ? sy + sh - 520 : undefined, bottom: tall ? undefined : 190, textAlign: tall ? "center" : "right", paddingRight: tall ? 0 : 110, direction: "ltr", fontFeatureSettings: NUMS, color: fg }}>
          <span style={{ fontSize: tall ? 56 : 54, color: sub, fontWeight: 500, marginRight: 18, verticalAlign: "top", position: "relative", top: 30 }}>AED</span>
          <span style={{ fontSize: tall ? 172 : 220, fontWeight: 600, letterSpacing: -6 }}>{figure.split(".")[0]}</span><span style={{ fontSize: tall ? 74 : 96, color: sub, fontWeight: 500 }}>.{figure.split(".")[1]}</span>
          <div style={{ margin: tall ? "8px auto 0" : "8px 0 0 auto", width: tall ? 760 : 820, height: 8, background: C.warm, borderRadius: 4 }} />
        </div>
      ) : null}
      {wall ? (
        <div style={{ position: "absolute", left: tall ? 70 : W - 980, top: tall ? sy + sh - 760 : 170, width: tall ? 940 : 890, display: "flex", flexWrap: "wrap", gap: 18, direction: "ltr", transform: tall ? undefined : "perspective(1800px) rotateY(-12deg)" }}>
          {wall.map((s) => <div key={s} style={{ width: tall ? 301 : 284, height: tall ? 188 : 178, borderRadius: 12, backgroundColor: "#fff", ...cropStyle(s, [216, 96, 1224, 765], tall ? 301 : 284), boxShadow: "0 24px 60px rgba(0,0,0,0.6)" }} />)}
        </div>
      ) : null}
      <Img src={staticFile(ink ? "brand/mubinflow-wordmark-paper.svg" : "brand/mubinflow-wordmark-ink.svg")} style={{ position: "absolute", left: tall ? W / 2 - 150 : 110, top: tall ? sy + sh - 120 : H - 130, width: 300 }} />
      {tall ? null : <div style={{ position: "absolute", right: 110, bottom: 92, fontSize: 24, color: sub }}>Sample data</div>}
    </AbsoluteFill>
  );
};
