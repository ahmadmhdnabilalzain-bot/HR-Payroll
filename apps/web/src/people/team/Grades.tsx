import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { G } from "./org-words";
import { RoleSheet } from "./RoleSheet";
import s from "./grades.module.css";

/** Pay bands are for HR and the General manager only; never IT. */
export function useMaySeeBands(): boolean {
  const role = useDemo().state.role;
  return role === "hr" || role === "gm";
}

/**
 * The grade ladder: each grade's level and what it means, its
 * sub-grades A, B and C, the roles held at it and those that start
 * there; then every position's starting grade, each opening its role
 * description. Pay bands only for HR and the General manager, through
 * <Money> so Hide amounts masks them. `setup` is the Setup page title.
 */
export function GradesView(p: { setup?: boolean }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const pay = useMaySeeBands();
  const [role, setRole] = useState<string | null>(null);
  const w = G.grades;
  const ladder = data.grades.ladder();
  const mine = data.grades.of(personFor(data, state.role));
  return (
    <div className={s.page}>
      <PageHead title={p.setup === true ? w.setupTitle : w.title}
        lede={p.setup === true ? w.setupLede : w.lede} />
      {mine !== null && (
        <Card as="div" informational pad="md">
          <p className={s.mine} data-my-grade="">
            <span className={s.muted}>{w.yours}</span>
            <span className={s.big}>{mine.code}</span>
            <span>{mine.levelName}</span>
          </p>
        </Card>
      )}
      {!pay && <p className={s.muted}>{w.noPay}</p>}
      <Card as="section" labelledBy="ladder-title" pad="md" informational>
        <SectionHeader id="ladder-title" title={w.ladder} />
        <ol className={s.ladder} reversed>
          {[...ladder].reverse().map((g) => (
            <li key={g.grade} data-grade={g.grade}
              data-mine={mine?.grade === g.grade}>
              <Card as="div" informational pad="md"
                variant={mine?.grade === g.grade ? "tinted" : "flat"}
                tone={mine?.grade === g.grade ? "accent" : undefined}>
                <div className={s.step}>
                  <span className={s.code}>{g.code}</span>
                  <div className={s.stepBody}>
                    <h3 className={s.stepTitle}>{g.display.title}</h3>
                    <p className={s.body}>{g.summary}</p>
                    <p className={s.muted}>
                      {`${g.display.headcount}. ${w.jobs}: ` +
                        (g.jobs.length === 0 ? "none" : g.jobs.join(", "))}
                    </p>
                    {g.startingFor.length > 0 && (
                      <p className={s.muted}>{`${w.startsHere} ` +
                        g.startingFor.join(", ")}</p>
                    )}
                    {pay && (
                      <div data-bands="">
                        <p className={s.muted}>{w.band}{": "}
                          <Money value={g.basicMin} size="sm" />{" to "}
                          <Money value={g.basicMax} size="sm" /></p>
                        <ul className={s.subs} aria-label={w.subBands}>
                          {g.subGrades.map((x) => (
                            <li key={x.code}>
                              <strong>{x.code}</strong>
                              <span>
                                <Money value={x.basicMin} size="sm" />
                                {" to "}
                                <Money value={x.basicMax} size="sm" />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </Card>
      <Card as="section" labelledBy="start-title" pad="md" container>
        <SectionHeader id="start-title" title={w.starting} />
        <ul className={s.table}>
          {data.grades.starting().map((x) => (
            <li key={x.jobKey} data-start={x.jobKey}>
              <span>
                <button type="button" className={s.linkBtn}
                  onClick={() => setRole(x.jobKey)}>{x.title}</button>
                <span className={s.muted}>{` · ${x.departmentText}`}</span>
              </span>
              <span>{`${w.startsAt} ${x.code}, ${x.levelName}`}</span>
            </li>
          ))}
        </ul>
      </Card>
      <p className={s.links}>
        <a href={hrefOf("people", "team",
          "org")}>{t("swPeopleRest.gradesOrgChart")}</a>
        <a href={hrefOf("me", "policies")}>{G.role.guidelines}</a>
      </p>
      <RoleSheet jobKey={role} onClose={() => setRole(null)} />
    </div>
  );
}

export const CompanyGrades = () => <GradesView />;
export const SetupGrades = () => <GradesView setup />;
