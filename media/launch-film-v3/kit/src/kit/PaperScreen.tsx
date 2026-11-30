import React from "react";
import { C, FONT, NUMS } from "./theme";
import { DepthShadow } from "./Stage";
import { EaseSpec, prog, useKitFrame } from "./time";

/**
 * Placeholder paper product screen (code-drawn, MubinFlow placeholder content).
 * For the real film use DeviceFrame with a capture instead; this exists so every kit component
 * has something paper-like to move while the captures are produced.
 */
export type PaperVariant = "run" | "people" | "ledger";

const ROWS: Record<PaperVariant, { title: string; figure: string; rows: [string, string][] }> = {
  run: { title: "Payroll run", figure: "933,730.94", rows: [["Gross", "938,680.94"], ["Held", "25,300.00"], ["In file", "908,430.94"], ["Step", "3 of 5"]] },
  people: { title: "People", figure: "148", rows: [["Priya Nair", "Finance"], ["Omar Haddad", "Operations"], ["Lena Fischer", "Sales"], ["Tariq Aziz", "Support"]] },
  ledger: { title: "Ledger", figure: "5 lines", rows: [["Salaries", "908,430.94"], ["Social", "12,880.00"], ["Advances", "6,400.00"], ["Fees", "1,120.00"]] },
};

export const CountUp: React.FC<{ to: number; start?: number; dur?: number; decimals?: number; ease?: EaseSpec; style?: React.CSSProperties }> = ({ to, start = 0, dur = 14, decimals = 2, ease = "out", style }) => {
  const f = useKitFrame();
  const v = to * prog(f, start, dur, ease);
  return <span style={{ fontVariantNumeric: "tabular-nums", fontFeatureSettings: NUMS, ...style }}>{v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>;
};

export const PaperScreen: React.FC<{ variant?: PaperVariant; width?: number; x?: number; y?: number; countStart?: number; elevation?: number }> = ({
  variant = "run",
  width = 1100,
  x = 960,
  y = 540,
  countStart = 6,
  elevation = 0.5,
}) => {
  const d = ROWS[variant];
  const height = width * 0.64;
  const num = parseFloat(d.figure.replace(/,/g, ""));
  const countable = !Number.isNaN(num) && variant !== "ledger";
  return (
    <div style={{ position: "absolute", left: x - width / 2, top: y - height / 2, width, height }}>
      <DepthShadow elevation={elevation} radius={14} style={{ width, height }}>
        <div style={{ width, height, background: C.paper, borderRadius: 14, border: `1px solid ${C.line}`, padding: width * 0.05, boxSizing: "border-box", fontFamily: FONT, color: C.ink, overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `2px solid ${C.ink}`, paddingBottom: 12 }}>
            <span style={{ fontSize: width * 0.026, fontWeight: 600 }}>{d.title}</span>
            <span style={{ fontSize: width * 0.016, color: C.ink3 }}>October 2026</span>
          </div>
          <div style={{ marginTop: width * 0.03, fontSize: width * 0.078, fontWeight: 400, letterSpacing: "-0.01em" }}>
            {countable ? <CountUp to={num} start={countStart} decimals={variant === "run" ? 2 : 0} /> : d.figure}
            <span style={{ fontSize: width * 0.022, color: C.ink3, marginLeft: 12 }}>{variant === "run" ? "AED" : ""}</span>
          </div>
          <div style={{ marginTop: width * 0.03 }}>
            {d.rows.map(([a, b]) => (
              <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: `${width * 0.012}px 0`, borderBottom: `1px solid ${C.line}`, fontSize: width * 0.019 }}>
                <span style={{ color: C.ink2 }}>{a}</span>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>{b}</span>
              </div>
            ))}
          </div>
        </div>
      </DepthShadow>
    </div>
  );
};
