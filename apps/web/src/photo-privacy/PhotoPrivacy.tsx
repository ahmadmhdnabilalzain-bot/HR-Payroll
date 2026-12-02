import { useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { Card, SectionHeader } from "../ui/kit";
import { Guide, PageHead } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { readBytes, reportOf, stripPhotoBytes, type PhotoReport }
  from "./strip";
import { useSay } from "./words";
import s from "./photo.module.css";

/**
 * `#/photo-privacy`: pick a picture on your own device and see what
 * its metadata held and that it is gone. Nothing is stored or sent;
 * only a count line (no name, no picture) is logged.
 */
export function PhotoPrivacy(_p: ViewProps) {
  const say = useSay();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const [rep, setRep] = useState<PhotoReport | null>(null);
  const [notPicture, setNotPicture] = useState(false);
  const [open, setOpen] = useState(false);
  const canTry = state.role === "hr" || state.role === "gm" ||
    state.role === "employee";
  const yn = (v: boolean) => say(v ? "yes" : "no");
  const pick = async (f: File | undefined): Promise<void> => {
    if (f === undefined) return;
    const before = await readBytes(f);
    const after = stripPhotoBytes(before);
    const r = reportOf(before, after);
    if (r.kind === "other") {
      setRep(null);
      setNotPicture(true);
      return;
    }
    setNotPicture(false);
    setRep(r);
    dispatch({ type: "photo-stripped", line: { on: data.people.asOf,
      role: state.role, gpsFound: r.gpsFound,
      bytesBefore: r.bytesBefore, bytesAfter: r.bytesAfter } });
  };
  const gps = state.photoLog.filter((l) => l.gpsFound).length;
  return (
    <>
      <div className={s.head}>
        <PageHead title={say("title")} lede={say("lede")} />
      </div>
      <div className={s.page}>
        {/* Information plus a file picker: no page behind the tile. */}
        <Card as="section" ariaLabel={say("pick")} container>
          <div className={s.stack}>
            <p className={s.note}>{say("alwaysOn")}</p>
            {canTry ? (
              <div className={s.pick}>
                <label htmlFor="pp-file">{say("pick")}</label>
                <input id="pp-file" type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => {
                    void pick(e.target.files?.[0]);
                    e.target.value = "";
                  }} />
                <span className={s.note}>{say("pickHelp")}</span>
              </div>
            ) : <p className={s.note}>{say("readOnly")}</p>}
            <div role="status" aria-live="polite">
              {notPicture && <p className={s.note}>{say("notPicture")}</p>}
              {rep === null && !notPicture && (
                <Guide title={say("none")} why={say("noneWhy")}
                  steps={[say("noneS1"), say("noneS2"), say("noneS3")]} />)}
              {rep !== null && (
                <div className={s.facts}>
                  <p className={s.big}>{rep.gpsFound ? say("gpsGone")
                    : say("gpsNone")}</p>
                  <p>{say("camera")}: {yn(rep.cameraFound)}</p>
                  <p>{say("time")}: {yn(rep.timeFound)}</p>
                  <p>{say("other")}: {yn(rep.otherFound)}</p>
                  <p>{say("sizes", { before: rep.bytesBefore,
                    after: rep.bytesAfter })}</p>
                  <p className={s.note}>{say("pixels")}</p>
                  <button type="button"
                    className={`${b.btn} ${b.secondary} ${s.tap}`}
                    onClick={() => setOpen(true)}>{say("explain")}</button>
                </div>)}
            </div>
          </div>
        </Card>
        {/* A count log: read-only information, nothing to open. */}
        <Card as="section" ariaLabel={say("log")} informational>
          <SectionHeader level={2} title={say("log")} />
          <div className={s.stack}>
            <p className={s.note}>{say("logLede")}</p>
            <p className={s.note}>{say("logTotal", { n: state.photoLog.length,
              gps })}</p>
            {state.photoLog.length > 0 && (
              <div className={s.scroll} role="region" tabIndex={0}
                aria-label={say("logTable")}>
                <table className={s.table}>
                  <thead><tr>
                    <th scope="col">{say("colNo")}</th>
                    <th scope="col">{say("colDay")}</th>
                    <th scope="col">{say("colRole")}</th>
                    <th scope="col">{say("colLoc")}</th>
                    <th scope="col">{say("colBefore")}</th>
                    <th scope="col">{say("colAfter")}</th>
                  </tr></thead>
                  <tbody>
                    {state.photoLog.map((l) => (
                      <tr key={l.seq}>
                        <td>{l.seq}</td>
                        <td>{formatDate(l.on, lang)}</td>
                        <td>{l.role}</td>
                        <td>{yn(l.gpsFound)}</td>
                        <td>{l.bytesBefore}</td>
                        <td>{l.bytesAfter}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>)}
          </div>
        </Card>
      </div>
      <Drawer open={open && rep !== null} onClose={() => setOpen(false)}
        title={say("why")}>
        {rep !== null && (<>
          <p>{say("sizes", { before: rep.bytesBefore,
            after: rep.bytesAfter })}</p>
          <p>{say("removedBytes", { n: rep.bytesBefore - rep.bytesAfter })}
          </p>
          <p>{say("whyText")}</p>
        </>)}
      </Drawer>
    </>
  );
}
