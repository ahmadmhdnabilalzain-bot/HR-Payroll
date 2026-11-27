import { hrefOf, useRoute } from "../demo/route";
import { useOptionalDemo, type Role } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { mayOpen } from "../nav/registry";
import type { AreaRoute } from "../nav/types";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";

/** Whose page it is, in the order the words are tried. */
const OWNER: readonly [Role, MessageKey][] = [["hr", "shell.forHr"],
  ["gm", "shell.forGm"], ["it", "shell.forIt"],
  ["manager", "shell.forManager"]];

/** The word for the people a page is for ("HR"), or null for none. */
export function ownerOf(r: AreaRoute): MessageKey | null {
  return OWNER.find(([role]) => mayOpen(role, r))?.[1] ?? null;
}

const ROW = { display: "flex", flexWrap: "wrap", gap: "var(--space-2)" } as
  const;
const ACCESS: AreaRoute = { section: "me", rest: ["access-request"] };

/**
 * What a deep link shows when the signed-in person may not open the
 * page (the shell's route guard, nav/registry.ts `mayOpen`): whose page
 * it is, a way to ask for access (line manager, HR, then IT sign it),
 * and a way back to Home. Never a dead end.
 */
export function Outside(p: { missing?: boolean;
  back?: { label: string; href: string } } = {}) {
  const { t: tr } = useLocale();
  const route = useRoute();
  const role = useOptionalDemo()?.state.role ?? null;
  const owner = p.missing === true ? null : ownerOf(route);
  const ask = role !== null && mayOpen(role, ACCESS);
  const title = p.missing === true ? tr("shell.missingTitle")
    : owner !== null ? tr("shell.outsideFor", { who: tr(owner) })
      : tr("shell.outsideTitle");
  const lede = p.missing === true ? tr("shell.missingHelp")
    : ask ? tr("shell.outsideForHelp") : tr("shell.outsideHelp");
  return (
    <div className={t.page}>
      <PageHead title={title} back={p.back} lede={lede} />
      <p style={ROW}>
        {ask && p.missing !== true && (
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("me", "access-request")}>
            {tr("shell.outsideRequest")}</a>
        )}
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
          {tr("shell.outsideBack")}</a>
      </p>
    </div>
  );
}
