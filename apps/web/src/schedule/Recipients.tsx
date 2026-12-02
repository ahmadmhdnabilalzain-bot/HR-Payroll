import type { Ctx } from "./rules";
import { ROLE_RECIPIENTS, type Recipient } from "./model";
import { useFmt } from "./bits";
import { useDemo } from "../demo/state";
import { Card } from "../ui/kit";
import s from "./schedule.module.css";

const same = (a: Recipient, b: Recipient): boolean => a.kind === b.kind &&
  (a.kind === "person" ? a.id === (b as typeof a).id
    : a.role === (b as typeof a).role);

/**
 * The recipients: people of the demo directory and roles, as ticks. A
 * manager sees themselves and their team and no roles. There is no free
 * text: an outside address cannot be typed.
 */
export function Recipients(p: { ctx: Ctx; value: readonly Recipient[];
  onChange(v: Recipient[]): void }) {
  const { data } = useDemo();
  const f = useFmt();
  const office = p.ctx.role === "hr" || p.ctx.role === "gm";
  const people = data.people.people().filter((x) => x.leftOn === null &&
    (office || p.ctx.team.includes(x.id)));
  const on = (r: Recipient): boolean => p.value.some((x) => same(x, r));
  const flip = (r: Recipient): void => p.onChange(on(r)
    ? p.value.filter((x) => !same(x, r)) : [...p.value, r]);
  const box = (r: Recipient, label: string, key: string) => (
    <label key={key} className={s.check}>
      <input type="checkbox" checked={on(r)} onChange={() => flip(r)} />
      <span>{label}</span>
    </label>
  );
  return (
    <>
      {office && (
        <Card as="section">
          <fieldset className={s.reset}>
            <legend className={s.legend}>{f.say("f.roles")}</legend>
            <div className={s.checks}>
              {ROLE_RECIPIENTS.map((role) => box({ kind: "role", role },
                f.role(role), `r-${role}`))}
            </div>
          </fieldset>
        </Card>)}
      <Card as="section">
        <fieldset className={s.reset}>
          <legend className={s.legend}>{f.say("f.people")}</legend>
          <div className={s.checks}>
            {people.map((x) => box({ kind: "person", id: x.id },
              x.name[f.lang], x.id))}
          </div>
        </fieldset>
      </Card>
    </>
  );
}
