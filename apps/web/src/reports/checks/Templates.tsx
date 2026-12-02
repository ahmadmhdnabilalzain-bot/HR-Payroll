import { useMemo, useRef, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { ALL_AREAS } from "../../nav/areas";
import { mayOpen, routeOf } from "../../nav/registry";
import b from "../../ui/button.module.css";
import { DownloadPdf, type PdfDoc } from "../../pdf";
import { useToast } from "../../ui/Toast";
import { PageHead } from "../../ui/templates";
import { Card, SectionHeader } from "../../ui/kit";
import { useEntrance, useListFlip } from "../../ui/templates/listEnter";
import m from "../../ui/templates/motion.module.css";
import tp from "../../ui/templates/templates.module.css";
import { useMakerChecker } from "../../demo/makerChecker";
import { useReportCrumbs } from "../fmt";
import s from "./checks.module.css";
import { seatOf } from "../../nav/seats";
import { ScheduleViewLink } from "../../schedule/ScheduleLink";

/** X12: ready report templates; each opens a report that exists. */
export function TemplatesScreen() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const crumbs = useReportCrumbs();
  const choices = useMemo(() => data.checks.templateChoices(), [data]);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const filterOf = (id: string, kind: string): string => picked[id] ??
    (kind === "month" ? choices.months[0]!.value : "");
  const ctx = { data, state };
  const hrefFor = (areaId: string, filter: string): string | null => {
    const area = ALL_AREAS.find((a) => a.id === areaId);
    if (area === undefined || area.status !== "live") return null;
    const r = routeOf(area, ctx);
    if (!mayOpen(seatOf(state), r)) return null;
    return hrefOf(r.section, ...(r.rest ?? []),
      ...(filter === "" ? [] : [filter]));
  };
  const options = (kind: string): { value: string; label: string }[] =>
    kind === "month" ? choices.months
      : [{ value: "", label: t("swReports.tmAllCentres") },
        ...choices.departments];
  const words = (kind: string, filter: string): string =>
    kind === "none" || filter === "" ? "" : options(kind).find((o) =>
      o.value === filter)?.label ?? "";

  const save = (id: string): void => {
    const tpl = data.checks.templates.find((x) => x.id === id)!;
    const filter = filterOf(id, tpl.filter);
    if (state.savedViews.some((v) => v.templateId === id &&
      v.filter === filter)) {
      toast.show(t("swReports.tmAlready"));
      return;
    }
    const name = data.checks.viewName(tpl, words(tpl.filter, filter));
    const vid = `view-${state.nextView}`;
    dispatch({ type: "view-save", view: { name, templateId: id, filter,
      by: mc.makerId, role: state.role, on: mc.today } });
    toast.show(t("swReports.tmSaved", { name }), () =>
      dispatch({ type: "view-remove", id: vid }));
  };
  const remove = (id: string): void => {
    const v = state.savedViews.find((x) => x.id === id);
    if (v === undefined) return;
    dispatch({ type: "view-remove", id });
    toast.show(t("swReports.tmRemoved", { name: v.name }), () =>
      dispatch({ type: "view-save",
      view: { name: v.name, templateId: v.templateId, filter: v.filter,
        by: v.by, role: v.role, on: v.on } }));
  };
  const cards = data.checks.templates.filter((x) =>
    hrefFor(x.areaId, "") !== null);
  const views = state.savedViews.flatMap((v) => {
    const x = data.checks.templates.find((y) => y.id === v.templateId);
    const href = x === undefined ? null : hrefFor(x.areaId, v.filter);
    return href === null ? [] : [{ v, href }];
  });
  // The shared list motion: the cards rise in once, a saved view
  // slides in and a removed one fades where it stood (listEnter.ts).
  const page = useRef<HTMLDivElement>(null);
  const viewsHost = useRef<HTMLDivElement>(null);
  useEntrance(page, `ul.${s.gallery} > li`, { scope: "cards" });
  useListFlip(viewsHost, views.map(({ v }) => v.id));
  return (
    <div className={tp.page} ref={page}>
      <PageHead title={t("swReports.tmTitle")} crumbs={crumbs}
        actions={<DownloadPdf menu={false} doc={(): PdfDoc => ({
          kind: "list", title: t("swReports.tmTitle"),
          subtitle: t("swReports.tmPdfSub"),
          sections: [{ table: { columns: [t("swReports.tmPdfTemplate"),
            t("swReports.acThAsks"), t("swReports.tmPdfSetTo")],
          rows: cards.map((c) => [c.title, c.asks,
            words(c.filter, filterOf(c.id, c.filter)) ||
              t("swReports.tmEverything")]),
          align: ["start", "start", "start"] } },
          { heading: t("swReports.tmMyViews"), ...(views.length === 0
            ? { paragraphs: [t("swReports.tmNoViewsPdf")] }
            : { table: { columns: [t("swReports.tmColView"),
              t("swReports.tmColSaved")], rows: views.map(
              ({ v }) => [v.name, formatDate(v.on, lang)]) } }) }] })} />}
        lede={t("swReports.tmLede")} />
      <ul className={s.gallery} aria-label={t("swReports.tmGallery")}>
        {cards.map((c) => {
          const filter = filterOf(c.id, c.filter);
          const id = `tpl-${c.id}`;
          return (
            <Card as="li" key={c.id} container className={s.card}>
              <SectionHeader level={2} title={c.title} />
              <p>{c.asks}</p>
              {c.filter !== "none" && (
                <label className={tp.field} htmlFor={id}>
                  <span>{c.filterLabel}</span>
                  <select id={id} value={filter}
                    onChange={(e) => setPicked({ ...picked,
                      [c.id]: e.target.value })}>
                    {options(c.filter).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className={s.cardActs}>
                <a className={`${b.btn} ${b.secondary}`}
                  href={hrefFor(c.areaId, filter)!}
                  aria-label={t("swReports.tmOpenAria", { title: c.title })}>
                  {t("swReports.tmOpen")}</a>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={t("swReports.tmSaveAria", { title: c.title })}
                  onClick={() => save(c.id)}>
                  {t("swReports.tmSave")}</button>
              </div>
            </Card>
          );
        })}
      </ul>
      <div className={s.wrap}>
        <Card container>
        <SectionHeader level={2} title={t("swReports.tmMyViews")} />
        <div className={m.host} ref={viewsHost}>
        {views.length === 0 ? (
          <p className={s.basis}>{t("swReports.tmNoViews")}</p>
        ) : (
          <ul className={s.views} aria-label={t("swReports.tmMyViews")}>
            {views.map(({ v, href }) => (
              <li key={v.id} data-key={v.id}>
                <a href={href}>{v.name}</a>
                <span className={s.muted}>{t("swReports.tmSavedOn",
                  { date: formatDate(v.on, lang) })}</span>
                <ScheduleViewLink viewId={v.id} />
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={t("swReports.tmRemoveAria", { name: v.name })}
                  onClick={() => remove(v.id)}>
                  {t("swReports.tmRemove")}</button>
              </li>
            ))}
          </ul>
        )}
        </div>
        <div className={s.foot}>
          <p className={s.basis}>
            {t("swReports.tmFoot")}
          </p>
        </div>
        </Card>
      </div>
    </div>
  );
}
