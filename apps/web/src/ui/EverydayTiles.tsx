import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { areasFor, routeOf } from "../nav/registry";
import { seatOf } from "../nav/seats";
import { openCommand } from "../shell/commandBus";
import { Glyph, type GlyphName } from "../shell/glyphs";
import { IconChip } from "./kit/IconChip";
import {
  ChartPie, Inbox, Signature, Users, Wallet, Wrench, type LucideIcon,
} from "./kit/icons";
import s from "./EverydayTiles.module.css";

interface Tile {
  id: string;
  label: MessageKey;
  glyph: GlyphName;
  /** The registry area it opens; none for Ask (opens the command surface). */
  area?: string;
}

const TILES: readonly Tile[] = [
  { id: "attendance", label: "nav.tileAttendance", glyph: "clockin",
    area: "me.clock" },
  { id: "leave", label: "nav.tileLeave", glyph: "plane", area: "me.leave" },
  { id: "payslip", label: "nav.tilePayslip", glyph: "slip",
    area: "me.payslips" },
  { id: "letters", label: "nav.tileLetters", glyph: "letter",
    area: "me.ask" },
  { id: "documents", label: "nav.tileDocuments", glyph: "doc",
    area: "me.documents" },
  { id: "ask", label: "nav.tileAsk", glyph: "ask" },
];

/**
 * The everyday jobs as a 2 by 3 grid of 44 px-plus targets (the phone
 * Home, LEDGER 24ct): Log attendance, Request leave, Payslip, Letters,
 * Documents, Ask. A tile whose page this seat cannot open is left out,
 * so no tile is a dead end; Ask opens the command surface ready for a
 * question. The Home workstream places it.
 */
/** The HR seat's quick actions: the work it has waiting, in six tiles. */
const HR_TILES: readonly {
  id: string; label: MessageKey; icon: LucideIcon; href: string;
}[] = [
  { id: "fix", label: "home.fixTitle", icon: Wrench,
    href: hrefOf("pay-run", "fix") },
  { id: "decisions", label: "home.approvalsTitle", icon: Signature,
    href: hrefOf("home", "decisions") },
  { id: "people", label: "shell.navPeople", icon: Users,
    href: hrefOf("people") },
  { id: "pay-run", label: "home.kindPayRun", icon: Wallet,
    href: hrefOf("pay-run") },
  { id: "reports", label: "shell.navReports", icon: ChartPie,
    href: hrefOf("reports") },
  { id: "inbox", label: "nav.inbox", icon: Inbox,
    href: hrefOf("home", "tasks") },
];

export function EverydayTiles(p: { className?: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  if (state.role === "hr") {
    return (
      <ul className={`${s.grid} ${p.className ?? ""}`}
        aria-label={t("nav.tilesLabel")}>
        {HR_TILES.map((x) => (
          <li key={x.id} className={s.cell}>
            <a className={s.tile} href={x.href}>
              <IconChip icon={x.icon} tone="accent" size={44} />
              <span>{t(x.label)}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  }
  const seat = seatOf(state);
  const reach = areasFor(seat);
  const tiles = TILES.flatMap((x): { x: Tile; href: string | null }[] => {
    if (x.area === undefined) return [{ x, href: null }];
    const a = reach.find((r) => r.id === x.area);
    if (a === undefined) return [];
    const r = routeOf(a, { data, state });
    return [{ x, href: hrefOf(r.section, ...(r.rest ?? [])) }];
  });
  return (
    <ul className={`${s.grid} ${p.className ?? ""}`}
      aria-label={t("nav.tilesLabel")}>
      {tiles.map(({ x, href }) => (
        <li key={x.id} className={s.cell}>
          {href !== null ? (
            <a className={s.tile} href={href}>
              <Glyph name={x.glyph} size={22} />
              <span>{t(x.label)}</span>
            </a>
          ) : (
            // Opens the command surface (a dialog), not a page.
            <button type="button" className={s.tile} aria-haspopup="dialog"
              onClick={() => openCommand("ask")}>
              <Glyph name={x.glyph} size={22} />
              <span>{t(x.label)}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
