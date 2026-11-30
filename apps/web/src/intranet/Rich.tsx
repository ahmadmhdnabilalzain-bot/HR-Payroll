import { parseBody } from "./text";
import s from "./intranet.module.css";

/**
 * A body drawn as plain text. Each piece is a React text node, so markup
 * typed in the body is shown as the characters it is; only a safe link
 * becomes an anchor (text.ts decides which).
 */
export function Rich(p: { body: string; testId?: string }) {
  return (
    <div className={s.rich} data-testid={p.testId}>
      {parseBody(p.body).map((para, i) => (
        <p key={i}>
          {para.map((x, j) => x.kind === "text" ? x.text : (
            <a key={j} href={x.href}
              {...(x.href.startsWith("#") ? {}
                : { target: "_blank", rel: "noopener noreferrer" })}>
              {x.text}</a>))}
        </p>))}
    </div>
  );
}
