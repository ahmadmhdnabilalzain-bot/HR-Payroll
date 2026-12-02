import type { ReactNode } from "react";
import { Card, SectionHeader } from "../ui/kit";
import s from "./warnings.module.css";

/**
 * One titled block on a warnings page: a kit card whose head is the
 * kit's SectionHeader. The block has no accessible name of its own:
 * its heading names it, and a field inside (a statement box, say) keeps
 * its own label, so a label never resolves to two elements.
 */
export function Block(p: { title: string; children: ReactNode }) {
  return (
    <Card as="section" pad="md" className={s.block}>
      <SectionHeader level={2} title={p.title} />
      {p.children}
    </Card>
  );
}
