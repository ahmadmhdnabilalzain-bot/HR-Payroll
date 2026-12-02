import { useState, type FormEvent } from "react";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import c from "./filedrop.module.css";
import {
  PROBLEM_KEY,
  say,
  validateDestination,
  type Lang,
} from "./index";
import { DEFAULT_PATTERN } from "./state";

/** The problems with the host and path typed so far (never the key). */
function draftProblems(host: string, path: string, lang: Lang): string[] {
  if (host === "" && path === "") return [];
  return validateDestination({ id: "draft", name: "draft",
    host: host.trim(), path: path.trim(), keyRef: "Demo key 1",
    encrypt: true, namePattern: DEFAULT_PATTERN })
    .map((p) => say(lang, PROBLEM_KEY[p.code]));
}

/**
 * The destinations page: the list, and the add form. The key is typed
 * once into a password field. The form keeps it only until the save,
 * which sends the reducer the name, host and path alone; the reducer
 * makes a reference label, and the list then shows "Key stored" only.
 */
export function Destinations() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [path, setPath] = useState("");
  const [key, setKey] = useState("");
  const may = !state.readOnly;
  const problems = draftProblems(host, path, lang);
  const nameOk = name.trim() !== "" && name.trim().length <= 60;
  const canSave = may && nameOk && problems.length === 0 && key !== "";
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    dispatch({ type: "filedrop", op: "destination", name, host, path,
      by: personFor(data, state.role), role: state.role,
      at: data.people.asOf });
    setKey("");
    setName("");
    setHost("");
    setPath("");
  };
  return (
    <div className={t.page}>
      <PageHead title={say(lang, "ui.title")} lede={say(lang, "ui.demo")} />
      <Card as="section" labelledBy="fd-dest" informational>
        <SectionHeader level={2} id="fd-dest"
          title={say(lang, "dest.title")} />
        {state.filedrop.destinations.length === 0 ? (
          <Empty compact title={say(lang, "dest.none")} />
        ) : (
          <ul className={c.list} aria-labelledby="fd-dest">
            {state.filedrop.destinations.map((d) => (
              <li key={d.id} className={c.row} data-dest={d.id}>
                <span>{d.name}</span>
                <span>{d.host}</span>
                <span>{d.path}</span>
                <StatusChip tone="positive" quiet>
                  {say(lang, "dest.keyStored")}</StatusChip>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {may && (
        <Card as="section" labelledBy="fd-add" container>
          <form onSubmit={save} className={t.form}
            aria-labelledby="fd-add">
            <SectionHeader level={2} id="fd-add"
              title={say(lang, "dest.add")} />
            <label className={t.field}>
              <span>{say(lang, "dest.name")}</span>
              <input value={name} maxLength={60}
                onChange={(e) => setName(e.target.value)} />
            </label>
            <label className={t.field}>
              <span>{say(lang, "dest.host")}</span>
              <input value={host} dir="ltr"
                onChange={(e) => setHost(e.target.value)} />
            </label>
            <label className={t.field}>
              <span>{say(lang, "dest.path")}</span>
              <input value={path} dir="ltr"
                onChange={(e) => setPath(e.target.value)} />
            </label>
            <label className={t.field}>
              <span>{say(lang, "dest.key")}</span>
              <input type="password" value={key} autoComplete="off"
                onChange={(e) => setKey(e.target.value)} />
            </label>
            {problems.length > 0 && (
              <ul className={t.error}>
                {problems.map((p) => <li key={p}>{p}</li>)}
              </ul>
            )}
            {!nameOk && name !== "" && (
              <p className={t.error}>{say(lang, "problem.name")}</p>
            )}
            <div className={t.formActions}>
              <Button type="submit" variant="primary" disabled={!canSave}>
                {say(lang, "dest.add")}</Button>
            </div>
          </form>
        </Card>
      )}
      {!may && <p className={c.note}>{say(lang, "ui.onlyHr")}</p>}
    </div>
  );
}
