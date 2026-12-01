import type { ReactNode } from "react";
import { personFor } from "../../demo/time-off";
import { useDemo, type Role } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import type { Stamp } from "./state";
import { useAccess } from "./useAccess";
import { Loading as Skeleton } from "../../ui/templates";
import { StatusChip, type KitTone } from "../../ui/kit";

export type Tone = "ok" | "warn" | "danger" | "none";

const TONE: Record<Tone, KitTone> = { ok: "positive",
  warn: "attention", danger: "critical", none: "neutral" };

/** A status: the word on its tone's chip (never colour alone). */
export function Status(p: { tone: Tone; children: ReactNode }) {
  return <StatusChip tone={TONE[p.tone]}>{p.children}</StatusChip>;
}

const ROLE_KEY: Record<Role, MessageKey> = { hr: "shell.roleHr",
  gm: "shell.roleGm", it: "shell.roleIt", manager: "shell.roleManager",
  employee: "shell.roleEmployee" };

/** Who is acting in the demo, for every action's stamp. */
export function useActor(): { stamp(): Stamp; name: string;
  roleLabel: string; isGm: boolean } {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const access = useAccess();
  const id = personFor(data, state.role);
  const name = data.employee(id).name.en;
  const roleLabel = t(ROLE_KEY[state.role]);
  return { name, roleLabel, isGm: state.role === "gm",
    stamp: () => ({ by: name, role: roleLabel,
      on: access?.asOfText ?? "" }) };
}

export const stampText = (x: Stamp): string =>
  `${x.by}, ${x.role}, ${x.on}`;

export function Loading() {
  const { t } = useLocale();
  return <Skeleton label={t("reports.loading")} page={false} />;
}
