import { useDemo } from "../demo/state";
import { ItAskForm } from "../it/ItAskForm";
import { ItRecord } from "../it/ItRecord";
import { isItType } from "../it/model";
import { AskForm } from "./AskForm";
import { AskRecord } from "./AskRecord";
import { Catalogue } from "./Catalogue";
import { askById, templateById } from "./model";

/** `#/me/ask`, `#/me/ask/new/<template>[/<held tag>]`,
 * `#/me/ask/<request>`. IT requests use the IT form and page. */
export function Asks(p: { rest: string[] }) {
  const { data, state } = useDemo();
  const [head, id, extra] = p.rest;
  if (head === undefined) return <Catalogue />;
  if (head === "new" && id !== undefined) {
    const tpl = templateById(data, state, id);
    if (tpl !== null && isItType(tpl.signing)) {
      return <ItAskForm key={id} templateId={id}
        {...(extra === undefined ? {} : { held: extra })} />;
    }
    return <AskForm key={id} templateId={id} />;
  }
  const a = askById(state, head);
  if (a !== null && isItType(a.type)) return <ItRecord key={head} id={head} />;
  return <AskRecord key={head} id={head} />;
}
