import React, { useContext } from "react";
import { useCurrentFrame } from "remotion";
import { FONT, NUMS, PAPER, Tone, easeUI, prog } from "../theme";
import { HideCtx } from "../lib/anim";
import { useTone } from "../lib/scene";

export const SW = 1440; // product design width

export const Icon: React.FC<{ n: string; s?: number; c?: string }> = ({ n, s = 20, c = "currentColor" }) => {
  const p: Record<string, React.ReactNode> = {
    home: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
    inbox: <path d="M3 13h5l1.5 3h5L16 13h5M3 13l2.5-8h13L21 13v7H3z" />,
    people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.500 2.4 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.300c2 .8 3.500 2.600 3.500 5.700" /></>,
    time: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" /></>,
    pay: <><rect x="2.500" y="5.500" width="19" height="13" rx="2" /><path d="M2.500 10h19M6 15h4" /></>,
    reports: <path d="M5 20V10M12 20V4M19 20v-7" />,
    setup: <><circle cx="12" cy="12" r="3" /><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100" /></>,
    search: <><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></>,
    grid: <><rect x="4" y="4" width="6.500" height="6.500" /><rect x="13.500" y="4" width="6.500" height="6.500" /><rect x="4" y="13.500" width="6.500" height="6.500" /><rect x="13.500" y="13.500" width="6.500" height="6.500" /></>,
    left: <path d="m15 5-7 7 7 7" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    theme: <><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500v17" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
    doc: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  };
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">{p[n]}</svg>
  );
};

export const Switch: React.FC<{ on: number; label: string; tone: Tone }> = ({ on, label, tone }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: tone.ink }}>
    <div style={{ width: 32, height: 20, borderRadius: 10, border: `1px solid ${tone.ink}`, position: "relative", background: on > 0.5 ? tone.ink : "transparent" }}>
      <div style={{ position: "absolute", top: 3, left: 3 + on * 12, width: 12, height: 12, borderRadius: 6, background: on > 0.5 ? tone.bg : tone.ink }} />
    </div>
    {label}
  </div>
);

export const RAIL = [["home", "Home"], ["inbox", "Inbox"], ["people", "People"], ["time", "Time"], ["pay", "Pay"], ["reports", "Reports"], ["setup", "Setup"]] as const;
const BADGE: Record<string, string> = { Inbox: "4", Pay: "2" };

export const Shell: React.FC<{
  active: string; tabs?: string[]; tab?: number; hide?: number; children: React.ReactNode; height?: number; footer?: boolean;
  askText?: string; askFocus?: boolean;
}> = ({ active, tabs = ["Home", "October pay run", "Priya Nair"], tab = 0, hide, children, height = 900, footer = true, askText, askFocus }) => {
  const tone = useTone();
  const hideCtx = useContext(HideCtx);
  const h = hide ?? hideCtx;
  return (
    <div style={{ position: "relative", width: SW, height, background: tone.bg, fontFamily: FONT, color: tone.ink, overflow: "hidden", fontSize: 15 }}>
      {/* top bar */}
      <div style={{ position: "absolute", inset: "0 0 auto 0", height: 56, borderBottom: `1px solid ${tone.line}`, display: "flex", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, width: 216, paddingLeft: 16, fontWeight: 600, fontSize: 17, letterSpacing: "-0.01em" }}>
          <div style={{ width: 28, height: 28, borderRadius: 4, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>M</div>
          MubinFlow
        </div>
        <div style={{ position: "absolute", left: 240, top: 10, width: 640, height: 36, border: `1px solid ${askFocus ? tone.ink : tone.lineStrong}`, borderRadius: 4, display: "flex", alignItems: "center", paddingLeft: 12, gap: 10, color: askText ? tone.ink : tone.ink3, fontSize: 14 }}>
          <Icon n="search" s={18} c={tone.ink2} />
          {askText ?? "Ask, search or run a command"}
          <div style={{ marginLeft: "auto", marginRight: 10, fontSize: 11, border: `1px solid ${tone.lineStrong}`, borderRadius: 3, padding: "1px 6px", color: tone.ink2 }}>⌘K</div>
        </div>
        <div style={{ position: "absolute", right: 24, top: 0, height: 56, display: "flex", alignItems: "center", gap: 20, fontSize: 13 }}>
          <span style={{ borderBottom: `2px solid ${tone.ink}`, paddingBottom: 2 }}>العربية</span>
          <Icon n="theme" s={20} c={tone.ink} />
          <Switch on={h} label="Hide amounts" tone={tone} />
          <div style={{ width: 36, height: 36, borderRadius: 18, border: `1px solid ${tone.ink}`, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 600 }}>HA</div>
        </div>
      </div>
      {/* rail */}
      <div style={{ position: "absolute", left: 0, top: 56, bottom: 0, width: 216, borderRight: `1px solid ${tone.line}`, padding: "12px 8px", boxSizing: "border-box" }}>
        {RAIL.map(([ic, name]) => {
          const on = name === active;
          return (
            <div key={name} style={{ height: 40, marginBottom: 0, display: "flex", alignItems: "center", gap: 14, padding: "0 14px", borderRadius: 4, fontSize: 15, fontWeight: on ? 500 : 400,
              background: on ? tone.ink : "transparent", color: on ? tone.onInk : tone.ink }}>
              <Icon n={ic} s={20} />
              <span style={{ flex: 1 }}>{name}</span>
              {BADGE[name] && <span style={{ fontSize: 12, color: on ? tone.onInk : tone.ink2 }}>{BADGE[name]}</span>}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 8, right: 8, bottom: 12, fontSize: 12, color: tone.ink3, lineHeight: 1.4 }}>
          <div style={{ padding: "0 12px 14px" }}>G then a letter jumps to a space. ⌘\ folds this rail.</div>
          <div style={{ borderTop: `1px solid ${tone.line}`, padding: "12px 14px", display: "flex", gap: 14, alignItems: "center", fontSize: 13, color: tone.ink }}><Icon n="grid" s={18} />All pages</div>
          <div style={{ padding: "6px 14px", display: "flex", gap: 14, alignItems: "center", fontSize: 13, color: tone.ink }}><Icon n="left" s={18} />Fold the rail</div>
        </div>
      </div>
      {/* tabs */}
      <div style={{ position: "absolute", left: 216, right: 0, top: 56, height: 40, borderBottom: `1px solid ${tone.line}`, display: "flex", alignItems: "stretch", paddingLeft: 16, gap: 4, fontSize: 13 }}>
        {tabs.map((t, i) => (
          <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 14px", color: i === tab ? tone.ink : tone.ink2, fontWeight: i === tab ? 500 : 400, borderBottom: i === tab ? `2px solid ${tone.ink}` : "2px solid transparent", marginBottom: -1 }}>{t}</div>
        ))}
        <div style={{ display: "flex", alignItems: "center", padding: "0 12px" }}><Icon n="plus" s={16} /></div>
      </div>
      <div style={{ position: "absolute", left: 216, right: 0, top: 96, bottom: footer ? 48 : 0 }}>{children}</div>
      {footer && (
        <div style={{ position: "absolute", left: 216, right: 0, bottom: 0, height: 48, borderTop: `1px solid ${tone.line}`, display: "flex", alignItems: "center", padding: "0 48px", fontSize: 12, color: tone.ink2, gap: 14, background: tone.bg }}>
          <span style={{ width: 8, height: 8, background: tone.warning }} /> Fictional data <span>As of 28 Oct 2026, 14:02</span>
          <span style={{ marginLeft: "auto" }}>Density</span>
          <span style={{ display: "flex", border: `1px solid ${tone.lineStrong}`, borderRadius: 4, overflow: "hidden" }}>
            <span style={{ padding: "5px 14px" }}>Compact</span><span style={{ padding: "5px 14px", background: tone.ink, color: tone.onInk }}>Comfortable</span>
          </span>
        </div>
      )}
    </div>
  );
};

/** Small status mark beside a word (state colour only as a mark). */
export const Mark: React.FC<{ kind?: "warn" | "none" | "done"; tone: Tone; size?: number }> = ({ kind = "none", tone, size = 8 }) => (
  <span style={{ display: "inline-block", width: size, height: size, marginRight: 8, background: kind === "warn" ? tone.warning : kind === "done" ? tone.ink : "transparent", border: kind === "none" ? `1px solid ${tone.ink}` : "none" }} />
);

export const Btn: React.FC<{ label: string; arrow?: boolean; press?: number; h?: number; style?: React.CSSProperties }> = ({ label, arrow, press = 0, h = 44, style }) => {
  const tone = useTone();
  return (
    <div style={{ height: h, padding: "0 24px", background: press > 0.5 ? tone.ink2 : tone.ink, color: tone.onInk, borderRadius: 4, display: "inline-flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: 500, transform: `scale(${1 - press * 0.02})`, ...style }}>
      {label}{arrow && <Icon n="arrow" s={18} />}
    </div>
  );
};

export const Link: React.FC<{ children: React.ReactNode; size?: number }> = ({ children, size = 13 }) => {
  const tone = useTone();
  return <span style={{ fontSize: size, color: tone.ink, borderBottom: `1px solid ${tone.ink}`, paddingBottom: 2 }}>{children}</span>;
};

export { PAPER, easeUI, prog, NUMS };
