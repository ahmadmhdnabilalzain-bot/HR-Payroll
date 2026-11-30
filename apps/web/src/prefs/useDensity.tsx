import { useCallback, useEffect, useState } from "react";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import {
  densityKey,
  other,
  readDensity,
  writeDensity,
  type Density,
} from "./density";
import "./density.css";

/** Same-page signal so every toggle and the grid agree at once. */
const CHANGED = "mubinflow:density";

/** The signed-in person's density, applied on <html> as data-density. */
export function useDensity(): { density: Density; set(d: Density): void;
  toggle(): void } {
  const demo = useOptionalDemo()?.state;
  const key = densityKey(demo?.role ?? "hr", demo?.meId ?? null);
  const [density, setDensity] = useState<Density>(() => readDensity(key));
  useEffect(() => setDensity(readDensity(key)), [key]);
  useEffect(() => {
    document.documentElement.dataset["density"] = density;
  }, [density]);
  useEffect(() => {
    const on = (): void => setDensity(readDensity(key));
    addEventListener(CHANGED, on);
    return () => removeEventListener(CHANGED, on);
  }, [key]);
  const set = useCallback((d: Density) => {
    writeDensity(key, d);
    setDensity(d);
    dispatchEvent(new Event(CHANGED));
  }, [key]);
  const toggle = useCallback(() => set(other(density)), [set, density]);
  return { density, set, toggle };
}

/** Applies the saved density; renders nothing. Mounted once in the shell. */
export function DensityApply() {
  useDensity();
  return null;
}

/** Rows drawn close or loose: the glyph shows the density it is in. */
function Glyph(p: { compact: boolean }) {
  const ys = p.compact ? [5, 9, 13, 17, 21] : [6, 12, 18];
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.5} strokeLinecap="round"
      aria-hidden="true" focusable="false">
      {ys.map((y) => <path key={y} d={`M4 ${y}h16`} />)}
    </svg>
  );
}

/** Icon button for the bar: names the density it switches to. */
export function DensityToggle(p: { className?: string | undefined }) {
  const { density, toggle } = useDensity();
  const { t } = useLocale();
  const label = t("swMisc.gridCompactRows");
  return (
    <button type="button" className={p.className} aria-label={label}
      title={label} aria-pressed={density === "compact"}
      data-testid="density-toggle" onClick={toggle}>
      <Glyph compact={density === "compact"} />
    </button>
  );
}

/** The same switch as a row of the phone menu. */
export function DensityMenuItem(p: { className?: string | undefined }) {
  const { density, toggle } = useDensity();
  const { t } = useLocale();
  return (
    <button type="button" role="menuitemcheckbox" className={p.className}
      aria-checked={density === "compact"} onClick={toggle}>
      <Glyph compact={density === "compact"} />
      <span style={{ flex: 1, textAlign: "start" }}>
        {t("swMisc.prefsCompactDensity")}</span>
      {density === "compact" && <Icon name="check" size={16} />}
    </button>
  );
}
