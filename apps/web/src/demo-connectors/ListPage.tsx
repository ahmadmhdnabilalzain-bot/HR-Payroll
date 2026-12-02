import { Page } from "../ledger/bits";
import { Card, StatusChip } from "../ui/kit";
import { RowChevron, RowLink } from "../ui/RowLink";
import { PageFoot, PageHead } from "../ui/templates";
import { CONNECTORS } from "./registry";
import { useDc } from "./useDc";
import s from "./demo-connectors.module.css";

/** The notice every connector page carries: information only. */
export function Notice() {
  const { say } = useDc();
  return (
    <Card variant="flat" pad="sm" informational>
      <p className={s.note} role="note">{say("l.notice")}</p>
    </Card>
  );
}

/** `#/demo-connectors`: the two connectors, each opens its page. */
export function ListPage() {
  const dc = useDc();
  const { say } = dc;
  return (
    <Page>
      <PageHead title={say("l.title")} lede={say("l.lede")} />
      <Card as="section" ariaLabel={say("l.title")} pad="md">
        <Notice />
        <div className={`${s.item} ${s.head}`} aria-hidden="true">
          <span>{say("l.col.name")}</span>
          <span>{say("l.col.target")}</span>
          <span>{say("l.col.status")}</span>
          <span>{say("l.col.when")}</span>
        </div>
        <ul className={s.list}>
          {CONNECTORS.map((c) => {
            const last = dc.runs(c.id)[0];
            const name = dc.nameOf(c);
            return (
              <li key={c.id}>
                <RowLink href={`#/demo-connectors/${c.id}`}
                  className={s.item}
                  label={say("l.open", { name })}>
                  <span className={`${s.cell} ${s.name}`}>{name}
                    <span className={s.tag}>{say("tag")}</span>
                  </span>
                  <span className={s.cell}>{say(`l.target.${c.target}`)}
                  </span>
                  <span className={s.cell}>{last === undefined
                    ? <StatusChip tone="neutral" quiet>
                      {say("l.st.never")}</StatusChip>
                    : last.failed === 0
                      ? <StatusChip tone="positive" quiet>
                        {say("l.st.ok")}</StatusChip>
                      : <StatusChip tone="attention" quiet>
                        {say("l.st.problems", { n: last.failed })}
                      </StatusChip>}</span>
                  <span className={s.cell}>{last === undefined
                    ? say("l.when.none") : dc.day(last.on)}</span>
                  <RowChevron />
                </RowLink>
              </li>);
          })}
        </ul>
      </Card>
      <PageFoot />
    </Page>
  );
}
