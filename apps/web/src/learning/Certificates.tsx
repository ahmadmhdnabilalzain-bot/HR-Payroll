import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { canAddCert } from "./access";
import { useLearnDo } from "./actions";
import { LearnNav, lhref, ProofPicker, Refusal, Section, Strip,
  useExplainCtx } from "./bits";
import { checkCert, type Problem } from "./check";
import { certFigure } from "./explain";
import { NotOpen } from "./NotOpen";
import { expiringCerts } from "./select";
import { useLearning } from "./store";
import { Card } from "../ui/kit";
import s from "./learning.module.css";

function CertForm() {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const act = useLearnDo();
  const [person, setPerson] = useState(viewer.me);
  const [course, setCourse] = useState("");
  const [title, setTitle] = useState("");
  const [issued, setIssued] = useState("");
  const [expires, setExpires] = useState("");
  const [file, setFile] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const who = view.people.filter((x) => x.id === viewer.me ||
    (ids.has(x.id) && canAddCert(viewer, x.id)));
  const save = (): void => {
    const name = course === "" ? title
      : view.course(course)?.title.en ?? title;
    const input = { personId: person, title: name, issuedOn: issued,
      expiresOn: expires === "" ? null : expires, fileName: file };
    const bad = checkCert(viewer, view, input);
    setProblem(bad);
    if (bad !== null) return;
    act({ kind: "cert", ...input, courseId: course === "" ? null : course },
      "learning.toastCert", { title: name });
    setTitle(""); setIssued(""); setExpires(""); setFile(""); setCourse("");
  };
  return (
    <Card variant="flat" pad="md">
    <form className={s.form} aria-label={t("learning.certAdd")}
      onSubmit={(e) => { e.preventDefault(); save(); }}>
      {who.length > 1 && (
        <div className={s.field}>
          <label className={s.label} htmlFor="ce-who">
            {t("learning.pickPerson")}</label>
          <select id="ce-who" className={s.input} value={person}
            onChange={(e) => setPerson(e.target.value)}>
            {who.map((x) => <option key={x.id} value={x.id}>
              {x.name[lang]}</option>)}
          </select>
        </div>)}
      <div className={s.field}>
        <label className={s.label} htmlFor="ce-course">
          {t("learning.certCourse")}</label>
        <select id="ce-course" className={s.input} value={course}
          onChange={(e) => setCourse(e.target.value)}>
          <option value="">{t("learning.certOutside")}</option>
          {view.courses.map((x) => <option key={x.id} value={x.id}>
            {x.title[lang]}</option>)}
        </select>
      </div>
      {course === "" && (
        <div className={s.field}>
          <label className={s.label} htmlFor="ce-title">
            {t("learning.certTitle")}</label>
          <input id="ce-title" className={s.input} value={title}
            onChange={(e) => setTitle(e.target.value)} />
        </div>)}
      <div className={s.field}>
        <label className={s.label} htmlFor="ce-issued">
          {t("learning.certIssued")}</label>
        <input id="ce-issued" type="date" className={s.input}
          value={issued} max={view.asOf}
          onChange={(e) => setIssued(e.target.value)} />
      </div>
      <div className={s.field}>
        <label className={s.label} htmlFor="ce-exp">
          {t("learning.certExpires")}</label>
        <input id="ce-exp" type="date" className={s.input} value={expires}
          onChange={(e) => setExpires(e.target.value)} />
      </div>
      <ProofPicker name={file} onName={setFile}
        label={t("learning.certFile")} sample="certificate-sample.pdf" />
      <Refusal problem={problem} />
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("learning.certSave")}</button>
      </div>
    </form>
    </Card>
  );
}

/**
 * `#/learning/certificates`: certificate records on file (who, which,
 * issued, expires, the file's name) and a form to add one. A person
 * adds their own; HR and a person's manager add for them. A record
 * with an expiry date also feeds the expiring list.
 */
export function Certificates() {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t("learning.subjectCerts"));
  if (viewer.role === "it") return <NotOpen />;
  const mine = view.certs.filter((x) => ids.has(x.personId));
  const lapsing = expiringCerts(view, ids, 90).length;
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lt-h">
      <PageHead id="lt-h" title={t("learning.certsTitle")}
        lede={t("learning.certsLede")}
        back={{ label: t("learning.title"), href: lhref() }} />
      <LearnNav />
      <Strip items={[
        { label: t("learning.fig_certs"), value: mine.length,
          explain: certFigure(c, mine, false) },
        { label: t("learning.fig_certsLapsing"), value: lapsing,
          explain: certFigure(c, mine, true) }]} />
      <Section id="lt-list" title={t("learning.certsOnFile")}>
        {mine.length === 0 ? <p className={s.muted}>
          {t("learning.certsNone")}</p> : (
          <ul className={s.list} data-testid="cert-list">
            {mine.map((x) => (
              <li key={x.id} className={s.line}>
                <span className={s.main}>
                  <a href={lhref("person", x.personId)}>
                    {view.person(x.personId)?.name[lang]}</a>
                  <span className={s.sub}>{x.title}
                    {` · ${t("learning.issuedOn")} ${
                      formatDate(x.issuedOn, lang)}`}</span>
                </span>
                <span className={s.end}>{x.expiresOn === null
                  ? t("learning.noLapse")
                  : `${t("learning.lapsesOn")} ${formatDate(x.expiresOn,
                    lang)}`}{` · ${x.fileName}`}</span>
              </li>))}
          </ul>)}
      </Section>
      <Section id="lt-add" title={t("learning.certAdd")}>
        {viewer.readOnly ? <p className={s.muted}>
          {t("learning.readOnly")}</p> : <CertForm />}
      </Section>
      <PageFoot />
    </section>
  );
}
