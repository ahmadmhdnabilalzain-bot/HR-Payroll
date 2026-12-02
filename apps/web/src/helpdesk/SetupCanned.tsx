import { useState } from "react";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Empty } from "./bits";
import type { Canned } from "./model";
import { Area, Btn, Pick, Problems, Text } from "./setup-ui";
import type { Desk } from "./useDesk";
import s from "./helpdesk.module.css";
import c from "./setup.module.css";

function Editor(p: { desk: Desk; x: Canned; done: () => void }) {
  const { desk, x } = p;
  const { say } = desk;
  const [tEn, setTEn] = useState(x.title.en);
  const [tAr, setTAr] = useState(x.title.ar);
  const [bEn, setBEn] = useState(x.text.en);
  const [bAr, setBAr] = useState(x.text.ar);
  const [q, setQ] = useState(x.queueId ?? "");
  const lines = [...(tEn.trim() === "" ? [say("set.err.ctitle")] : []),
    ...(bEn.trim() === "" ? [say("set.err.ctext")] : [])];
  const save = (): void => {
    desk.act({ type: "hd-canned-save", by: desk.me, at: desk.now,
      canned: { id: x.id, title: { en: tEn, ar: tAr },
        text: { en: bEn, ar: bAr }, queueId: q === "" ? null : q } });
    p.done();
  };
  return (
    <Card container variant="flat" pad="md">
      <div className={s.grid2}>
        <Text label={say("set.c.titleEn")} value={tEn} dir="ltr"
          onChange={setTEn} />
        <Text label={say("set.c.titleAr")} value={tAr} dir="rtl"
          onChange={setTAr} />
        <Area label={say("set.c.textEn")} value={bEn} dir="ltr"
          onChange={setBEn} />
        <Area label={say("set.c.textAr")} value={bAr} dir="rtl"
          onChange={setBAr} />
      </div>
      <Pick label={say("set.c.queue")} value={q}
        options={[["", say("set.c.all")], ...desk.w.queues.map(
          (z): [string, string] => [z.id, z.name[desk.lang]])]}
        onChange={setQ} />
      <Problems title={say("set.problems")} lines={lines} />
      <div className={s.actions}>
        <Btn primary disabled={lines.length > 0} onClick={save}>
          {say("set.c.save")}</Btn>
        <Btn onClick={p.done}>{say("set.cancel")}</Btn>
      </div>
    </Card>
  );
}

const BLANK: Canned = { id: "", title: { en: "", ar: "" },
  text: { en: "", ar: "" }, queueId: null };

/** Canned replies: list, add, edit and remove. */
export function SetupCanned(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [edit, setEdit] = useState<Canned | null>(null);
  return (
    <div className={c.section} id="canned">
    <Card as="section" labelledBy="set-c" pad="md">
      <SectionHeader level={2} id="set-c" title={say("set.c")} />
      <p className={s.muted}>{say("set.c.intro")}</p>
      {desk.w.canned.length === 0 ? <Empty text={say("set.c.none")} />
        : <ul className={s.list}>
          {desk.w.canned.map((x) => (
            <li key={x.id} className={s.item}>
              <div className={s.itemMain}>
                <strong>{x.title[desk.lang]}</strong>
                <span className={s.muted}>{x.text[desk.lang]}</span>
                <span className={s.when}>{x.queueId === null
                  ? say("set.c.all") : desk.queueName(x.queueId)}</span>
              </div>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={say("set.c.editFor",
                    { name: x.title[desk.lang] })}
                  onClick={() => setEdit(x)}>{say("set.edit")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("set.c.removeFor",
                    { name: x.title[desk.lang] })}
                  onClick={() => desk.act({ type: "hd-canned-remove",
                    id: x.id, by: desk.me, at: desk.now })}>
                  {say("set.c.remove")}</button>
              </div>
            </li>))}
        </ul>}
      {edit === null ? <div className={s.actions}>
        <Btn onClick={() => setEdit(BLANK)}>{say("set.c.add")}</Btn></div>
        : <Editor key={edit.id} desk={desk} x={edit}
          done={() => setEdit(null)} />}
    </Card>
    </div>
  );
}
