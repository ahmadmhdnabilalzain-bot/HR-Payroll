import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import { FilterList } from "../../ui/templates";
import type { AccessData } from "./data";
import { useExternalUsers } from "../auditor/useExternal";
import { Status, stampText, useActor } from "./ui";
import s from "./access.module.css";

/** S24: check each person's access, then sign the review off. */
export function Review(p: { d: AccessData }) {
  const { d } = p;
  const { state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const outside = useExternalUsers();
  const people = [...d.users, ...outside];
  const kept = (id: string): boolean => state.accessKept[id] !== undefined;
  const todo = people.filter((u) => !kept(u.id));
  const signed = state.accessSignoff;
  const keep = (ids: string[], text: string): void => {
    dispatch({ type: "access-keep", ids, stamp: actor.stamp() });
    toast.show(text, () => dispatch({ type: "access-unkeep", ids }));
  };
  const signOff = (): void => {
    dispatch({ type: "access-signoff", stamp: actor.stamp() });
    toast.show(t("swSetup.revToast"),
      () => dispatch({ type: "access-unsign" }));
  };
  const lede = signed !== null
    ? t("swSetup.revLedeSigned", { stamp: stampText(signed),
      last: d.review.text })
    : t("swSetup.revLedeOpen", { last: d.review.text,
      gm: actor.isGm ? "" : t("swSetup.revGmSigns") });
  return (
    <FilterList title={t("swSetup.revTitle")} lede={lede} rows={people}
      rowKey={(u) => u.id} searchText={(u) => `${u.name} ${u.rolesText}`}
      segments={[{ id: "todo", label: t("swSetup.revSegCheck"),
        match: (u) => !kept(u.id) },
        { id: "done", label: t("swSetup.shKept"), match: (u) => kept(u.id) }]}
      actions={signed !== null ? (
        <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
          onClick={() => dispatch({ type: "access-unsign" })}>
          {t("swSetup.revReopen")}</button>
      ) : (
        <>
          {todo.length > 0 && (
            <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
              onClick={() => keep(todo.map((u) => u.id),
                t("swSetup.revKeptMany", { count: todo.length }))}>
              {t("swSetup.revKeepAll")}</button>
          )}
          <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
            disabled={todo.length > 0 || !actor.isGm}
            title={actor.isGm ? undefined
              : t("swSetup.revOnlyGm")}
            onClick={signOff}>{t("swSetup.revSignOff")}</button>
        </>
      )}
      columns={[{ key: "n", label: t("swSetup.shPerson"),
          render: (u) => u.name },
        { key: "r", label: t("swSetup.shRole"),
          render: (u) => u.rolesText },
        { key: "l", label: t("swSetup.shLastSignIn"),
          render: (u) => u.lastSignInText },
        { key: "k", label: t("swSetup.shDecision"), end: true, render: (u) => {
          const k = state.accessKept[u.id];
          return k === undefined ? (
            <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
              onClick={() => keep([u.id],
                t("swSetup.revKeptOne", { name: u.name }))}>
              {t("swSetup.revKeepOne")}</button>
          ) : (
            <span className={s.itemEnd}>
              <Status tone="ok">{t("swSetup.revKeptBy",
                { by: k.by, on: k.on })}</Status>
              <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
                onClick={() => dispatch({ type: "access-unkeep",
                  ids: [u.id] })}>{t("swSetup.shUndo")}</button>
            </span>
          );
        } }]}
      empty={todo.length === 0
        ? t("swSetup.revAllKept")
        : t("swSetup.revNoOne")} />
  );
}
