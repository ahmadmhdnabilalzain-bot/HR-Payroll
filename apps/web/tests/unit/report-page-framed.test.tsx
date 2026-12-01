import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ReportPage } from "../../src/ui/templates/ReportPage";
import s from "../../src/ui/templates/templates.module.css";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);

/**
 * The class list a ReportPage draws without `framed`, captured from the
 * template before the Reports merge (HEAD 6aecdbf). A change here means
 * an existing, non-Reports page is drawn differently.
 */
const PLAIN_CLASSES = [
  "_actions_612020", "_btn_7d8c08", "_btn_efff16", "_crumbs_612020",
  "_cur_ccc0e2", "_figure_612020", "_foot_612020", "_frac_ccc0e2",
  "_headRow_612020", "_head_612020", "_lead_ccc0e2", "_lede_612020",
  "_mark_13b61a", "_menuWrap_612020", "_money_ccc0e2", "_moreBtn_612020",
  "_moreText_612020", "_note_612020", "_page_612020", "_primary_7d8c08",
  "_quiet_7d8c08", "_region_792d50", "_reportActs_612020",
  "_report_612020", "_settled_ccc0e2", "_sm_ccc0e2", "_stack_ccc0e2",
  "_state_13b61a", "_tableScroll_612020", "_table_612020",
  "_titleWrap_612020", "_title_612020", "_wrap_efff16", "visually-hidden",
];

function Page(p: { framed?: boolean }) {
  return (
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <ReportPage title="Probe report" period="Period" csvName="p.csv"
            figure={{ label: "Total", value: "1" }}
            columns={[{ label: "Name" }, { label: "Amount", money: true,
              end: true }]}
            rows={[["A", { fils: fils(1000n) }]]}
            note="A note" foot="Foot"
            {...(p.framed === undefined ? {} : { framed: p.framed })} />
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>
  );
}

function classesOf(root: HTMLElement): string[] {
  const names = new Set<string>();
  root.querySelectorAll("[class]").forEach((el) => {
    for (const c of (el.getAttribute("class") ?? "").split(/\s+/)) {
      if (c !== "") names.add(c);
    }
  });
  return [...names].sort();
}

describe("ReportPage framed (Reports, Visual v2)", () => {
  it("without framed draws the class list it had before the merge",
    () => {
      const { container } = render(<Page />);
      expect(classesOf(container)).toEqual([...PLAIN_CLASSES].sort());
    });

  it("with framed false is the same as leaving it out", () => {
    const plain = render(<Page />).container;
    const off = render(<Page framed={false} />).container;
    expect(classesOf(off)).toEqual(classesOf(plain));
  });

  it("with framed carries the framed classes and no plain figure", () => {
    const { container } = render(<Page framed />);
    const names = classesOf(container);
    expect(names).toContain(s.framedCard);
    expect(names).toContain(s.framedScroll);
    expect(names).toContain(s.framedFoot);
    expect(names).toContain(s.framedFigure);
    expect(names).not.toContain(s.figure);
    const region = container.querySelector(`[role="region"]`);
    expect(region?.className).toContain(s.framedScroll);
    expect(region?.className).toContain(s.tableScroll);
  });
});
