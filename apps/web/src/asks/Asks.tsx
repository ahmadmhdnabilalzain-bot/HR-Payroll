import { AskForm } from "./AskForm";
import { AskRecord } from "./AskRecord";
import { Catalogue } from "./Catalogue";

/** `#/me/ask`, `#/me/ask/new/<template>`, `#/me/ask/<request>`. */
export function Asks(p: { rest: string[] }) {
  const [head, id] = p.rest;
  if (head === undefined) return <Catalogue />;
  if (head === "new" && id !== undefined) {
    return <AskForm key={id} templateId={id} />;
  }
  return <AskRecord key={head} id={head} />;
}
