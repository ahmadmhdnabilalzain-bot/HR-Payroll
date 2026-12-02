import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./DemoOnly.module.css";
import { demoControlsShown } from "./controls";

/**
 * The one container for a demo-only control: a quiet inset (the kit's
 * flat card surface) named for the demonstration. It renders nothing
 * when the demo-controls switch is OFF (demo/controls.ts).
 */
export function DemoOnly(p: { children: ReactNode;
  className?: string | undefined }) {
  const { t } = useLocale();
  if (!demoControlsShown()) return null;
  return (
    <div role="group" aria-label={t("demo.onlyLabel")}
      data-demo-only="" className={`${s.inset} ${p.className ?? ""}`}>
      <p className={s.tag} aria-hidden="true">{t("demo.onlyTag")}</p>
      {p.children}
    </div>
  );
}
