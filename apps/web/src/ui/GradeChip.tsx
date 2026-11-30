import { hrefOf } from "../demo/route";
import { useOptionalDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { canSee } from "../demo/time-off";
import { Avatar } from "./Avatar";
import s from "./GradeChip.module.css";

/**
 * A person's grade beside their name ("5C"), read from the person's
 * id, so any row or card that knows who it is about can show it. Says
 * "Grade 5C, Specialist" to a screen reader and on hover. Renders
 * nothing for an id that is not a person (a pay run, an empty id) or
 * outside the demo provider.
 */
export function GradeChip(p: { id: string | null | undefined;
  className?: string | undefined }) {
  const demo = useOptionalDemo();
  const { t } = useLocale();
  if (demo === null || p.id === null || p.id === undefined ||
    p.id === "") return null;
  const g = demo.data.grades.of(p.id);
  if (g === null) return null;
  return (
    <span className={`${s.chip} ${p.className ?? ""}`} title={g.text}
      data-grade={g.code}>
      <span className="visually-hidden">{` ${t("swMisc.uiGrade")} `}</span>
      {g.code}
      <span className="visually-hidden">, {g.levelName}</span>
    </span>
  );
}

/** Where a person's manager link goes: the profile when the viewer may
 * open it, else the org chart opened at that person. */
export function personHref(allowed: boolean, id: string): string {
  return allowed ? hrefOf("people", id) : hrefOf("people", "team", "org",
    id);
}

/**
 * "Reports to Arjun Menon 7C, Operations manager", with a dotted line
 * when there is one. For approval cards, request records and the
 * profile head. Nothing for an id that is not a person.
 */
export function ReportsToLine(p: { id: string | null | undefined;
  className?: string | undefined; links?: boolean }) {
  const demo = useOptionalDemo();
  const { t } = useLocale();
  if (demo === null || p.id === null || p.id === undefined ||
    p.id === "") return null;
  const { data, state } = demo;
  const r = data.grades.reportsTo(p.id);
  if (r === null) return null;
  const who = (id: string, name: string) => p.links === false
    ? <span>{name}</span>
    : <a href={personHref(canSee(data, state, id), id)}>{name}</a>;
  return (
    <p className={`${s.line} ${p.className ?? ""}`} data-reports-to="">
      <span>{t("swMisc.uiReportsTo")}</span>{" "}
      {r.manager === null ? <span>{r.managerText}</span> : (
        <span>
          {who(r.manager.employeeId, r.manager.name)}
          <GradeChip id={r.manager.employeeId} />
          {`, ${r.manager.title}`}
        </span>
      )}
      {r.dotted !== null && " "}
      {r.dotted !== null && (
        <span data-dotted="">
          {`· ${t("swMisc.uiDotted")} `}
          {who(r.dotted.employeeId, r.dotted.name)}
          <GradeChip id={r.dotted.employeeId} />
          {` for ${r.dotted.for}`}
        </span>
      )}
    </p>
  );
}

/**
 * The person a record is about, under its title: their name and grade,
 * then who they report to. Used by RecordTabs when it has a face.
 */
export function PersonMeta(p: { id: string; name?: string }) {
  const demo = useOptionalDemo();
  if (demo === null || demo.data.grades.of(p.id) === null) return null;
  const name = p.name ?? demo.data.people.person(p.id)?.name.en ?? "";
  return (
    <div className={s.meta} data-person-meta="">
      <span className={s.metaName}>{name}<GradeChip id={p.id} /></span>
      <ReportsToLine id={p.id} />
    </div>
  );
}

/** A face with the person's grade on its lower edge (list rows). */
export function FaceWithGrade(p: { id: string; name: string }) {
  return (
    <span className={s.face}>
      <Avatar id={p.id} name={p.name} />
      <GradeChip id={p.id} className={s.onFace} />
    </span>
  );
}
