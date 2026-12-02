import { switchLabel } from "../../demo/sign-in";
import type { HiringOffer } from "../../demo/data/moves-types";
import { useSwitchRole } from "../../demo/actions";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { Money } from "../../ui/Money";
import { Card } from "../../ui/kit";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { FilterList, KeyValues, RecordTabs, type StatusTone }
  from "../../ui/templates";
import { Dot } from "./Dot";
import { Letter } from "./Letter";
import { Missing } from "./Missing";
import { offerNow, OFFER_SHORT, OFFER_WORD, stepWho, useActor, type OfferNow,
  type Tone } from "./view";
import { signTab } from "../esign/Sign";

const TONE: Record<OfferNow, Tone> = { draft: "neutral", waiting: "warn",
  sent: "info", accepted: "ok", declined: "neutral" };

const hrefOffer = (id: string): string =>
  hrefOf("people", "moves", "offers", id);

const OFFER_TONE: Record<OfferNow, StatusTone> = { draft: "neutral",
  waiting: "warn", sent: "neutral", accepted: "ok", declined: "neutral" };

/** The one thing that happens next, said beside the buttons. */
const OFFER_NEXT: Record<OfferNow, MessageKey> = {
  draft: "swHiring.ofNextDraft", waiting: "swHiring.ofNextWaiting",
  sent: "swHiring.ofNextSent", accepted: "swHiring.ofNextAccepted",
  declined: "swHiring.ofNextDeclined" };

/** Offers and offer letters (P12). */
export function Offers(p: { id?: string | undefined }) {
  return p.id === undefined ? <OfferList /> : <OfferRecord id={p.id} />;
}

function OfferList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const now = (o: HiringOffer): OfferNow => offerNow(o, state);
  return (
    <FilterList title={t("swHiring.gOffers")} rows={data.moves.offers()}
      lede={t("swHiring.ofLede")}
      rowKey={(o) => o.id} rowHref={(o) => hrefOffer(o.id)}
      searchText={(o) => `${o.candidateName} ${o.title} ${o.number}`}
      segments={[{ id: "all", label: t("swHiring.gAll"),
        match: () => true },
        { id: "draft", label: t("swHiring.ofToSend"), match: (o) =>
          now(o) === "draft" || now(o) === "waiting" },
        { id: "sent", label: t("swHiring.ofOut"),
          match: (o) => now(o) === "sent" },
        { id: "answered", label: t("swHiring.ofAnswered"), match: (o) =>
          now(o) === "accepted" || now(o) === "declined" }]}
      columns={[
        { key: "c", label: t("swHiring.gCandidate"),
          render: (o) => o.candidateName },
        { key: "t", label: t("swHiring.gRole"), render: (o) => o.title },
        { key: "n", label: t("swHiring.ofLetter"),
          render: (o) => o.number },
        { key: "p", label: t("swHiring.gMonthlyPay"), end: true,
          render: (o) => <Money value={o.gross} size="sm" /> },
        { key: "s", label: t("swHiring.gStatus"), end: true,
          render: (o) => (
          <Dot tone={TONE[now(o)]}>{OFFER_WORD[now(o)]}</Dot>
        ) }]}
      empty={t("swHiring.ofEmpty")} />
  );
}

function OfferRecord(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const switchRole = useSwitchRole();
  const { t } = useLocale();
  const o = data.moves.offers().find((x) => x.id === p.id);
  if (o === undefined) return <Missing what="offer" />;
  const now = offerNow(o, state);
  const step = state.moveSteps[`offer:${o.id}`];
  const gm = data.people.person(data.people.personas().gmId);
  const joiner = data.moves.joiners().find((j) => j.candidateId ===
    o.candidateId);
  const go = (to: OfferNow, msg: string): void => {
    dispatch({ type: "move-step", key: `offer:${o.id}`, step: { value: to,
      from: now, by: actor.id, role: actor.role, on: actor.on } });
    toast.show(msg, () => dispatch({ type: "move-undo",
      key: `offer:${o.id}` }));
  };
  const btn = (kind: "primary" | "secondary" | "quiet", label: string,
    on: () => void) => (
    <button type="button" className={`${b.btn} ${b[kind]}`} onClick={on}>
      {label}
    </button>
  );
  const actions = (
    <>
      {step !== undefined && btn("quiet", t("swHiring.gUndo"), () =>
        dispatch({ type: "move-undo", key: `offer:${o.id}` }))}
      {now === "draft" && btn("primary", t("swHiring.ofAskGm",
        { name: gm?.name.en ?? "" }), () => go("waiting",
        t("swHiring.ofToastSentSign")))}
      {now === "waiting" && actor.role === "gm" &&
        btn("primary", t("swHiring.ofSignSend"), () =>
          go("sent", t("swHiring.ofToastSentTo",
            { name: o.candidateName })))}
      {now === "waiting" && actor.role !== "gm" &&
        btn("secondary", switchLabel(data, "gm"),
          () => switchRole("gm"))}
      {now === "sent" && btn("primary", t("swHiring.ofRecAccepted"), () =>
        go("accepted", t("swHiring.ofToastAccepted",
          { name: o.candidateName })))}
      {now === "sent" && btn("secondary", t("swHiring.ofRecDeclined"), () =>
        go("declined", t("swHiring.ofToastDeclined",
          { name: o.candidateName })))}
      {now === "accepted" && joiner !== undefined && (
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("people", "moves", "joiners", joiner.id)}>
          {t("swHiring.ofOpenJoiner")}
        </a>
      )}
    </>
  );
  return (
    <RecordTabs title={o.candidateName} lede={`${o.title}, ${o.number}`}
      back={{ label: t("swHiring.gOffers"),
        href: hrefOf("people", "moves", "offers") }}
      actions={actions}
      status={{ word: OFFER_SHORT[now], tone: OFFER_TONE[now] }}
      next={t(OFFER_NEXT[now])}
      history={[
        { what: t("swHiring.ofPrepared"), when: o.preparedOn.display },
        ...(o.approvedBy === null ? [] : [{ what: t("swHiring.ofSignedBy",
          { name: o.approvedBy.name }), when: o.approvedBy.on.display }]),
        ...(o.sentOn === null ? [] : [{
          what: t("swHiring.ofSentToCand"), when: o.sentOn.display }]),
        ...(o.respondedOn === null ? [] : [{ what: t("swHiring.ofAnswered"),
          when: o.respondedOn.display }]),
        ...(step === undefined ? [] : [{ what: OFFER_WORD[now],
          when: t("swHiring.ofBy", { who: stepWho(data, step) }) }])]}
      stats={[{ label: t("swHiring.gMonthlyPay"), value: <Money
        value={o.gross} size="lg" /> },
      { label: t("swHiring.gStarts"), value: o.joiningDate.display }]}
      tabs={[
        { id: "letter", label: t("swHiring.ofLetter"), render: () => (
          <Letter lines={data.moves.letter(o.id)} /> ) },
        { id: "terms", label: t("swHiring.ofTabTerms"), render: () => (
          <Card variant="flat" pad="md" informational><KeyValues items={[
            { label: t("swHiring.ofBasic"), value: <Money value={o.basic} /> },
            ...o.allowances.map((a) => ({ label: a.code === "conveyance"
              ? t("swHiring.ofTransport")
              : a.code[0]!.toUpperCase() + a.code.slice(1),
            value: <Money value={a.monthly} /> })),
            { label: t("swHiring.ofTotalPay"),
              value: <Money value={o.gross} /> },
            { label: t("swHiring.ofProbation"),
              value: t("swHiring.ofMonths", { n: o.probationMonths }) }]} />
          </Card>
        ) },
        { id: "history", label: t("swHiring.ofTabHistory"), render: () => (
          <Card variant="flat" pad="md" informational><KeyValues items={[
            { label: t("swHiring.ofPrepared"), value: o.preparedOn.display },
            { label: t("swHiring.ofSignedByLabel"), value: o.approvedBy
              === null ? (step?.value === "waiting"
                ? t("swHiring.gWaitingFor", { name: gm?.name.en ?? "" })
                : t("swHiring.gNotYet"))
              : `${o.approvedBy.name}, ${o.approvedBy.on.display}` },
            { label: t("swHiring.ofSent"),
              value: o.sentOn?.display ?? t("swHiring.gNotYet") },
            { label: t("swHiring.ofOpenUntil"),
              value: o.validUntil?.display ?? t("swHiring.gNone") },
            { label: t("swHiring.ofAnswered"),
              value: o.respondedOn?.display ?? t("swHiring.gNotYet") },
            ...(step === undefined ? [] : [{ label: t("swHiring.gNextStep"),
              value: t("swHiring.ofWordBy", { word: OFFER_WORD[now],
                who: stepWho(data, step) }) }]),
            { label: t("swHiring.ofNote"), value: o.note }]} />
          </Card>
        ) }, signTab(`offer:${o.id}`)]} />
  );
}
