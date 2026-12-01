import { gsap } from "gsap";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type KeyboardEvent, type RefObject } from "react";
import type { OrgChartNode } from "../../demo/data/team-types";
import { useDemo } from "../../demo/state";
import { trailArrow } from "../../i18n/arrow";
import b from "../../ui/button.module.css";
import { Icon } from "../../ui/Icon";
import { PageHead } from "../../ui/templates";
import { type PdfDoc } from "../../pdf";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { profileHref } from "./common";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./org.module.css";
import { Avatar } from "../../ui/Avatar";
import { Footnote } from "../../components/explain";
import { canSee, personFor } from "../../demo/time-off";
import { GradeChip } from "../../ui/GradeChip";
import { Picker } from "../Picker";
import { RoleSheet } from "./RoleSheet";

/** Everyone at and below a node, counting the node itself. */
function sizeOf(n: OrgChartNode): number {
  return 1 + n.children.reduce((sum, k) => sum + sizeOf(k), 0);
}

function flat(n: OrgChartNode, parent: string | null,
  out: Map<string, { node: OrgChartNode; parent: string | null }>) {
  out.set(n.employeeId, { node: n, parent });
  n.children.forEach((k) => flat(k, n.employeeId, out));
  return out;
}

/**
 * P05, Organisation chart. A plain outline you can read at a glance:
 * the General manager, then each department head with a count of the
 * team, opening to the people. Tab goes row by row; the arrow keys walk
 * the visible rows (right opens a team, left closes it or goes up);
 * touch has 44 px targets. A search shows only the branches with a hit.
 */
export function OrgChart(q0: { focus?: string | undefined }) {
  const { data, state } = useDemo();
  const root = data.team.chart();
  const all = useMemo(() => flat(root, null, new Map()), [root]);
  const me = personFor(data, state.role);
  const pathOf = (id: string): string[] => {
    const out: string[] = [];
    for (let at: string | null = all.get(id)?.parent ?? null; at !== null;
      at = all.get(at)?.parent ?? null) out.push(at);
    return out;
  };
  const [focus, setFocus] = useState<string | null>(
    () => q0.focus !== undefined && all.has(q0.focus) ? q0.focus : null);
  const [open, setOpen] = useState<Set<string>>(() => new Set([
    root.employeeId, ...(focus === null ? [] : pathOf(focus))]));
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [grade, setGrade] = useState("");
  const [place, setPlace] = useState("");
  const [sheet, setSheet] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = words.length > 0 || dept !== "" || grade !== "" ||
    place !== "";
  const hay = (n: OrgChartNode): string => [n.name, n.title,
    n.departmentText, data.grades.of(n.employeeId)?.code ?? ""].join(" ")
    .toLowerCase();
  const hit = (n: OrgChartNode): boolean => words.every((w) =>
    hay(n).includes(w)) && (dept === "" || n.departmentText === dept) &&
    (grade === "" || String(n.grade) === grade) &&
    (place === "" || n.locationText === place);
  const path = new Set(focus === null ? [] : pathOf(focus));
  useEffect(() => {
    if (focus === null) return undefined;
    // A frame later, after the shell's own scroll on a route change.
    const raf = requestAnimationFrame(() => {
      const el = box.current?.querySelector<HTMLElement>(
        `[data-person="${focus}"]`);
      el?.scrollIntoView?.({ block: "center", behavior: "auto" });
      el?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [focus]);
  const findMe = (): void => {
    setQ(""); setDept(""); setGrade(""); setPlace("");
    setOpen((prev) => new Set([...prev, ...pathOf(me)]));
    setFocus(me);
  };
  const nodes = [...all.values()].map((x) => x.node);
  const opts = (xs: string[], any: string) => [{ value: "", label: any },
    ...[...new Set(xs)].sort().map((v) => ({ value: v, label: v }))];
  const keep = useMemo(() => {
    if (!filtered) return null;
    const ids = new Set<string>();
    for (const [id, x] of all) {
      if (!hit(x.node)) continue;
      for (let at: string | null = id; at !== null;
        at = all.get(at)?.parent ?? null) ids.add(at);
    }
    return ids;
  }, [q, dept, grade, place, all]);
  const matches = keep === null ? all.size
    : [...all.values()].filter((x) => hit(x.node)).length;
  const toggle = (id: string, to?: boolean): void => {
    setOpen((prev) => {
      const next = new Set(prev);
      const want = to ?? !next.has(id);
      if (want) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const isOpen = (id: string): boolean => keep !== null || open.has(id);
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    const here = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-person]");
    if (here === null || e.target !== here) return;
    const rows = [...(box.current?.querySelectorAll<HTMLElement>(
      "[data-person]") ?? [])];
    const at = rows.indexOf(here);
    const id = here.dataset.person ?? "";
    const node = all.get(id)?.node;
    // Right to left, "open" is the left arrow and "up a level" the right.
    const rtl = getComputedStyle(here).direction === "rtl";
    const go = (el: HTMLElement | undefined): void => {
      if (el === undefined) return;
      e.preventDefault();
      el.focus();
    };
    if (e.key === "ArrowDown") go(rows[at + 1]);
    else if (e.key === "ArrowUp") go(rows[at - 1]);
    else if (e.key === "Home") go(rows[0]);
    else if (e.key === "End") go(rows.at(-1));
    else if (e.key === (rtl ? "ArrowLeft" : "ArrowRight") &&
      node !== undefined && node.children.length > 0) {
      e.preventDefault();
      if (!isOpen(id)) toggle(id, true);
      else go(rows[at + 1]);
    } else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (node !== undefined && node.children.length > 0 && isOpen(id) &&
        keep === null) {
        e.preventDefault();
        toggle(id, false);
      } else {
        const up = all.get(id)?.parent ?? null;
        go(rows.find((r) => r.dataset.person === up));
      }
    }
  };
  const depts = [...new Set(root.children.map((k) => k.departmentText))];
  const tone = (d: string): number => (depts.indexOf(d) % 4) + 1;
  const { t } = useLocale();
  const withKids = [...all.values()].filter((x) =>
    x.node.children.length > 0).map((x) => x.node.employeeId);
  return (
    <div className={s.page}>
      <PageHead title={t("team.orgTitle")} lede={t("team.orgLede")} actions={(
        <DownloadDoc doc={(): PdfDoc => ({ kind: "list",
          title: t("team.orgTitle"),
          subtitle: t("team.orgLede"), sections: [{ table: { columns: [
            t("team.orgColPerson"), t("team.orgColTitle"),
            t("team.orgColDept"), t("team.orgColReports"),
            t("team.orgColTeam")],
          rows: [...all.values()].map((x) => [x.node.name, x.node.title,
            x.node.departmentText, x.parent === null ? "\u2013"
              : all.get(x.parent)?.node.name ?? "",
            sizeOf(x.node) - 1]) } }] })} />
      )} />
      <div className={s.tools}>
        <label className={s.search} htmlFor={searchId}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">{t("team.orgFind")}</span>
          <input id={searchId} type="search" value={q} autoComplete="off"
            spellCheck={false} placeholder={t("team.orgFindHint")}
            onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className={s.expand}>
          <button type="button" className={`${b.btn} ${b.secondary} ${s.tall}`}
            onClick={() => setOpen(new Set(withKids))}>
            {t("team.orgExpandAll")}</button>
          <button type="button" className={`${b.btn} ${b.quiet} ${s.tall}`}
            onClick={() => setOpen(new Set([root.employeeId]))}>
            {t("team.orgCollapseAll")}</button>
        </div>
        {all.has(me) && (
          <button type="button" className={`${b.btn} ${b.secondary} ${s.tall}`}
            onClick={findMe} data-find-me="">{t("team.orgFindMe")}</button>)}
        <span className={s.count} aria-live="polite">
          {t("team.orgShown", { n: matches, total: all.size })}
        </span>
      </div>
      <div className={s.filters} role="group"
        aria-label={t("team.orgFilters")}>
        <Picker label={t("team.orgDept")} value={dept} onChange={setDept}
          options={opts(nodes.map((n) => n.departmentText),
            t("team.orgAnyDept"))} />
        <Picker label={t("team.orgPlace")} value={place} onChange={setPlace}
          options={opts(nodes.map((n) => n.locationText),
            t("team.orgAnyPlace"))} />
        <Picker label={t("team.orgGrade")} value={grade} onChange={setGrade}
          options={[{ value: "", label: t("team.orgAnyGrade") },
            ...data.grades.ladder().map((g) => ({ value: String(g.grade),
              label: g.display.title }))]} />
      </div>
      {focus !== null && path.size > 0 && (
        <p className={s.trail} data-trail="">
          {t("team.orgPath", { path: [...pathOf(focus)].reverse()
            .map((id) => all.get(id)!.node.name)
            .concat(all.get(focus)!.node.name)
            .join(` ${trailArrow()} `) })}
        </p>
      )}
      {keep !== null && matches === 0 ? (
        <div className={s.empty}>
          <p>{t("team.orgNone", { q: q.trim() })}</p>
          <button type="button" className={s.clear}
            onClick={() => {
              setQ(""); setDept(""); setGrade(""); setPlace("");
            }}>{t("team.orgClear")}</button>
        </div>
      ) : (
        <div className={s.card} ref={box} onKeyDown={onKey}
          role="group" aria-label={t("team.orgTree")}>
          <ul className={s.tree}>
            <Branch node={root} depth={0} parentPlace={null} keep={keep}
              hit={hit} isOpen={isOpen} toggle={toggle} tone={tone}
              lead={filtered} me={me} focus={focus} path={path}
              onRole={setSheet} />
          </ul>
        </div>
      )}
      <RoleSheet jobKey={sheet === null ? null
        : data.grades.roleOf(sheet)?.jobKey ?? null} personId={sheet}
        onClose={() => setSheet(null)} />
      <Footnote />
    </div>
  );
}

interface BranchProps {
  node: OrgChartNode;
  depth: number;
  parentPlace: string | null;
  keep: Set<string> | null;
  hit(n: OrgChartNode): boolean;
  isOpen(id: string): boolean;
  toggle(id: string): void;
  lead: boolean;
  /** Department name to grey tone (1 to 4), fixed per chart. */
  tone(dept: string): number;
  me: string;
  focus: string | null;
  path: Set<string>;
  onRole(id: string): void;
}

/**
 * The person: face, name and grade, title (and place when it
 * changes). Opens the profile where the viewer may see it, else the
 * role description; a small button opens the role description too.
 */
function Person(p: { n: OrgChartNode; depth: number; place: string | null;
  match: boolean; me: boolean; focus: boolean; onPath: boolean;
  onRole(id: string): void }) {
  const { n } = p;
  const { data, state } = useDemo();
  const { t } = useLocale();
  const see = canSee(data, state, n.employeeId);
  const body = (
    <>
      <Avatar id={n.employeeId} name={n.name} className={s.avatar}
        size={p.depth === 0 ? "lg" : p.depth === 1 ? "md" : "sm"} />
      <span className={s.who}>
        <span className={s.nameRow}>
          <span className={s.name}>{n.name}</span>
          <GradeChip id={n.employeeId} />
          {p.me && <span className={s.you} data-you="">
            {t("team.orgYou")}</span>}
        </span>
        <span className={s.title}>
          {n.title}{p.place === null || p.depth === 0 ? ""
            : `, ${p.place}`}
        </span>
        {p.depth === 1 && <span className={s.dept}>{n.departmentText}</span>}
      </span>
    </>
  );
  const marks = { "data-person": n.employeeId,
    "data-match": p.match ? "true" : undefined,
    "data-me": p.me ? "true" : undefined,
    "data-focus": p.focus ? "true" : undefined,
    "data-path": p.onPath ? "true" : undefined };
  return (
    <span className={s.box}>
      {see ? <a className={s.person} href={profileHref(n.employeeId)}
        aria-current={p.me ? "true" : undefined} {...marks}>{body}</a>
        : <button type="button" className={s.person} {...marks}
          onClick={() => p.onRole(n.employeeId)}>{body}</button>}
      <button type="button" className={s.info}
        aria-label={t("team.orgRoleOpenFor", { name: n.name })}
        onClick={() => p.onRole(n.employeeId)}>
        <Icon name="info" size={16} />
      </button>
    </span>
  );
}

/**
 * A team opening: its people settle in (240 ms, 30 ms apart), once per
 * opening. Under reduced motion they are simply there.
 */
function useOpening(ref: RefObject<HTMLUListElement | null>,
  open: boolean): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null || !open) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(el.children, { opacity: 0, y: -6, duration: 0.24,
        ease: "power2.out", stagger: 0.03, clearProps: "all" });
    });
    return () => mm.revert();
  }, [ref, open]);
}

/**
 * One person and, when open, their team. The General manager is a card
 * at the head; the people reporting to them are cards in a row under
 * one connecting line, each with its department as a grey edge and the
 * team's size on the button that opens it; deeper levels open inside
 * the card as an indented list. On a phone it all reads as one
 * indented list. The DOM is one nested list either way.
 */
function Branch(p: BranchProps) {
  const n = p.node;
  const { keep } = p;
  const kids = n.children.filter((k) => keep === null ||
    keep.has(k.employeeId));
  const expanded = kids.length > 0 && p.isOpen(n.employeeId);
  const list = useRef<HTMLUListElement>(null);
  const { t } = useLocale();
  useOpening(list, expanded);
  if (keep !== null && !keep.has(n.employeeId)) return null;
  const team = sizeOf(n) - 1;
  const place = p.parentPlace !== n.locationText ? n.locationText : null;
  const size = t("team.orgPeople", { n: team, count: team });
  const toggle = kids.length > 0 ? (
    <button type="button" className={s.toggle}
      aria-expanded={expanded} aria-controls={`team-${n.employeeId}`}
      disabled={keep !== null}
      aria-label={`${p.depth <= 1 ? `${size}. ` : ""}${t(expanded
        ? "team.orgClose" : "team.orgOpen", { name: n.name })}`}
      onClick={() => p.toggle(n.employeeId)}>
      {p.depth <= 1 && <span className={s.toggleText}>{size}</span>}
      <Icon name={expanded ? "chevronDown" : "chevronEnd"} size={16} />
    </button>
  ) : null;
  return (
    <li className={s.node} data-depth={Math.min(p.depth, 2)}
      data-tone={p.depth === 1 ? p.tone(n.departmentText) : undefined}>
      <div className={s.row}>
        {p.depth >= 2 && (toggle ?? (
          <span className={s.spacer} aria-hidden="true" />))}
        <Person n={n} depth={p.depth} place={place}
          match={p.lead && p.hit(n)} me={n.employeeId === p.me}
          focus={n.employeeId === p.focus}
          onPath={p.path.has(n.employeeId)} onRole={p.onRole} />
        {p.depth >= 2 && team > 0 && <span className={s.team}>{size}</span>}
      </div>
      {p.depth <= 1 && (
        <div className={s.foot}>
          {toggle ?? (team === 0 && p.depth === 1 && (
            <span className={s.solo}>{t("team.orgNoTeam")}</span>))}
        </div>
      )}
      {expanded && (
        <ul className={p.depth === 0 ? s.level1 : s.nested} ref={list}
          id={`team-${n.employeeId}`}>
          {kids.map((k) => (
            <Branch key={k.employeeId} {...p} node={k}
              depth={p.depth + 1} parentPlace={n.locationText} />
          ))}
        </ul>
      )}
    </li>
  );
}
