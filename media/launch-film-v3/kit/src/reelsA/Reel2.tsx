import React from "react";
import vo from "./reel2/vo.json";
import { Figure, Foot, Mark, Plane, Reel, Say, Shot, cues } from "./kit";

/* Reel 2. MubinFlow - CRM and Sales. Beat sheet: media/launch-film-v3/reelsA/reel2/beats.md. */
const { W, at, sting } = cues(vo);
export const R2_STING = sting, R2_FRAMES = sting + 150;
export const R2_SHOTS: Shot[] = [
  { at: 0, fx: "none", el: (len) => <Foot file="F10a_take1" from={24} len={len} fx={0.7}><Say kicker="Sales" lines={["It starts with", "a conversation."]} hot={1} /></Foot> },
  { at: at("h2"), fx: "sweep", el: (len) => <Foot file="F13_take2" from={20} len={len} fx={0.5} dark={0.34}><Say lines={["Who follows", "it up?"]} /></Foot> },
  { at: at("h2", "what", 0.45, 1), fx: "iris", el: (len) => <Foot file="F27_take1" from={30} len={len} fx={0.3}><Say lines={["What is", "it worth?"]} hot={1} /></Foot> },
  { at: at("w"), fx: "fade", el: () => <Mark /> },
  { at: at("a1"), fx: "up", el: (len) => <Plane len={len} src="m-crm-leads" region={[0, 728, 430, 440]} kicker="Leads" head={["Source and owner,", "on every lead."]} bg="F10a_take2" bgFrom={20} fx={0.6} side={1} /> },
  { at: at("a2"), fx: "left", el: (len) => <Plane len={len} src="m-crm-contacts" region={[0, 620, 430, 440]} kicker="Contacts · Companies" head={["One place."]} side={-1} /> },
  { at: at("a3"), fx: "scale", el: (len) => <Plane len={len} src="m-crm-pipeline" region={[0, 512, 430, 380]} kicker="Pipeline" head={["Stage. Value.", "Probability."]} bg="F27_take2" bgFrom={20} fx={0.25} side={1} /> },
  { at: at("b1"), fx: "right", el: (len) => <Plane len={len} src="m-crm" region={[0, 408, 430, 385]} kicker="CRM overview" head={["Two figures,", "always current."]} side={-1} /> },
  { at: at("b2"), fx: "sweep", el: () => <Figure value="380,550.00" kicker="WEIGHTED FORECAST" sub="Worked out stage by stage" /> },
  { at: at("b3"), fx: "push", el: (len) => <Plane len={len} src="m-crm-activities" region={[0, 405, 430, 440]} kicker="Activities" head={["An owner.", "A due date."]} bg="F09_take1" bgFrom={30} side={1} /> },
  { at: at("b4"), fx: "down", el: (len) => <Plane len={len} src="m-crm-quotes" region={[0, 622, 430, 430]} kicker="Quotations" head={["Every version,", "on record."]} side={-1} /> },
  { at: at("b4", "above"), fx: "focus", el: (len) => <Plane len={len} src="m-crm-quotes" region={[0, 788, 430, 122]} kicker="Above the limit" head={["A second person", "signs off."]} mark={[262, 800, 150, 30]} bg="F05b_take2" bgFrom={30} fx={0.33} side={1} /> },
  { at: at("b5"), fx: "left", el: (len) => <Plane len={len} src="m-crm-renewals" region={[0, 785, 430, 225]} kicker="Renewals" head={["Flagged before", "the term ends."]} bg="F17_take2" bgFrom={30} fx={0.78} side={-1} /> },
  { at: at("b6"), fx: "up", el: (len) => <Plane len={len} src="m-crm-reports" region={[0, 232, 430, 485]} kicker="Sales reports" head={["The weekly", "questions."]} side={1} /> },
  { at: at("c1"), fx: "right", el: (len) => <Plane len={len} src="m-sales-customers" region={[0, 425, 430, 430]} kicker="Customers" head={["Terms and", "open invoices."]} bg="F10b_take2" bgFrom={20} fx={0.45} side={-1} /> },
  { at: at("c2"), fx: "scale", el: (len) => <Plane len={len} src="m-sales-aging" region={[0, 275, 430, 112]} kicker="Aged receivables" head={["What customers", "owe."]} side={1} /> },
  { at: at("c3"), fx: "focus", el: (len) => <Foot file="F02b_take1" from={30} len={len} fx={0.5}><Say lines={["Conversation", "to invoice."]} hot={1} /></Foot> },
];
export const Reel2: React.FC<{ audio?: boolean }> = ({ audio = true }) => <Reel shots={R2_SHOTS} stingAt={R2_STING} total={R2_FRAMES} mix="reelsA/reel2_mix.wav" audio={audio} />;
