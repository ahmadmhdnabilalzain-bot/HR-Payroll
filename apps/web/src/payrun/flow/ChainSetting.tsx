import { CHAIN_IDS, isChainId, type ChainId } from "./chain";
import { useRunFlow } from "./useRunFlow";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import f from "./flow.module.css";
import s from "../PayRun.module.css";

/**
 * Setup, Who signs off what: the chain a pay run follows and the chain
 * an Other payment follows. HR and the General Manager read it, the
 * General Manager changes it, each change is audited. The run in hand
 * keeps the chain it was signed under.
 */
export function ChainSetting() {
  const api = useRunFlow();
  const { v, say, act } = api;
  const toast = useToast();
  const gm = v.seat === "gm";
  const locked = v.signedOff || v.flow.file !== null;
  const pick = (which: "run" | "other", value: string): void => {
    if (!isChainId(value)) return;
    act({ type: "rf-chain", which, chain: value, run: v.run, by: v.me,
      on: api.stamp() });
    toast.show(say("setup.saved"));
  };
  const select = (which: "run" | "other", at: ChainId) => (
    <label className={s.field}>
      {which === "run" ? say("setup.run") : say("setup.other")}
      <select value={at} disabled={!gm || (which === "run" && locked)}
        onChange={(e) => pick(which, e.target.value)}>
        {CHAIN_IDS.map((c) => (
          <option key={c} value={c}>{say(`chain.${c}`)}</option>))}
      </select>
    </label>
  );
  return (
    <Card variant="flat" as="section" labelledBy="chain-set-title"
      className={f.card}>
      <SectionHeader id="chain-set-title" title={say("setup.title")}
        sub={say("setup.sub")} />
      <div className={s.lifeForm}>
        {select("run", v.flow.chain)}
        {select("other", v.flow.otherChain)}
        {!gm && <p className={s.blockSub}>{say("setup.gm")}</p>}
        {gm && locked && <p className={s.blockSub}>{say("setup.locked")}</p>}
      </div>
    </Card>
  );
}
