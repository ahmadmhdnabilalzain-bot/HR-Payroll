import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { useFeed } from "./useFeed";
import { useSay } from "./words";
import { hrefOf } from "../demo/route";
import s from "./bankfeed.module.css";
import l from "../recon/recon.module.css";

/** A link from the reconciliation page to the feed status page. */
export function FeedLink() {
  const say = useSay();
  return <a className={s.link} href={hrefOf("ledger", "feed")}>
    {say("recon.status")}</a>;
}

/**
 * On the reconciliation's "Load bank statement" card: read the Demo feed
 * instead of picking a file. The statement lines arrive by themselves
 * and are matched at once; a link goes to the feed status page.
 */
export function ReconRead() {
  const api = useFeed();
  const say = useSay();
  const toast = useToast();
  if (!api.canRead) return null;
  return (
    <div className={l.stack} aria-label={say("demo.badge")}>
      <p className={l.note}><strong>{say("demo.badge")}</strong>{" "}
        {say("recon.hint", { name: say("demo.name") })}{" "}
        {say("demo.note", { account: api.account })}</p>
      <div className={l.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            void api.readDemo().then((r) => toast.show(say("toast.read",
              { added: r.added, dups: r.duplicates })));
          }}>{say("recon.read")}</button>
        <FeedLink />
      </div>
    </div>
  );
}
