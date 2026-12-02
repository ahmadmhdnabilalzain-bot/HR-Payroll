import type { ReactNode } from "react";
import { Card, SectionHeader } from "../ui/kit";
import s from "./warnings.module.css";

/**
 * One titled block on a warnings page: a kit card whose head is the
 * kit's SectionHeader.
 */
export function Block(p: { title: string; children: ReactNode }) {
  return (
    <Card as="section" pad="md" ariaLabel={p.title} className={s.block}>
      <SectionHeader level={2} title={p.title} />
      {p.children}
    </Card>
  );
}
