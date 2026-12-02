import type { ReactNode } from "react";
import { Card } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import s from "./connectors.module.css";

/**
 * One message in a tinted card: a refusal, a check result, a note about
 * amounts. The tone tints the box; the words say what happened. Nothing
 * in it is pressable, so the card is informational.
 */
export function Banner(p: {
  tone: KitTone;
  role?: "alert" | "status" | "note";
  children: ReactNode;
}) {
  return (
    <Card variant="tinted" tone={p.tone} pad="sm" informational>
      <p className={s.banner} role={p.role}>{p.children}</p>
    </Card>
  );
}
