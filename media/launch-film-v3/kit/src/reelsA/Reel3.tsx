import React from "react";
import vo from "./reel3/vo.json";
import { Figure, Foot, Mark, Plane, Reel, Say, Shot, cues } from "./kit";

/* Reel 3. MubinFlow - Purchase and Inventory. Beat sheet: media/launch-film-v3/reelsA/reel3/beats.md. */
const { W, at, sting } = cues(vo);
export const R3_STING = sting, R3_FRAMES = sting + 150;
export const R3_SHOTS: Shot[] = [
  { at: 0, fx: "none", el: (len) => <Foot file="F14b_take1" from={24} len={len} fx={0.5}><Say kicker="Purchasing" lines={["The bill", "arrives."]} hot={1} /></Foot> },
  { at: at("h2"), fx: "iris", el: (len) => <Foot file="F17_take2" from={30} len={len} fx={0.78} dark={0.34}><Say lines={["Did we", "order this?"]} /></Foot> },
  { at: at("h2", "is"), fx: "sweep", el: (len) => <Foot file="F05b_take2" from={40} len={len} fx={0.33}><Say lines={["Is the price", "right?"]} hot={1} /></Foot> },
  { at: at("w"), fx: "fade", el: () => <Mark /> },
  { at: at("a1"), fx: "up", el: (len) => <Plane len={len} src="m-purchase-requisitions" region={[0, 705, 430, 240]} kicker="Requisitions" head={["A request,", "a cost centre."]} bg="F10a_take1" bgFrom={30} fx={0.7} side={1} /> },
  { at: at("a1", "and"), fx: "left", el: (len) => <Plane len={len} src="m-purchase" region={[0, 410, 430, 165]} kicker="Sign-off route" head={["The right people,", "by amount."]} side={-1} /> },
  { at: at("a2"), fx: "scale", el: (len) => <Plane len={len} src="m-purchase-orders" region={[0, 925, 430, 430]} kicker="Purchase orders" head={["Signed off.", "Then sent."]} bg="F02c_take1" bgFrom={50} fx={0.6} side={1} /> },
  { at: at("a3"), fx: "right", el: (len) => <Plane len={len} src="m-purchase-receipts" region={[0, 856, 430, 272]} kicker="Goods received" head={["Recorded against", "the order."]} side={-1} /> },
  { at: at("b1"), fx: "push", el: (len) => <Plane len={len} src="m-purchase-bills" region={[0, 438, 430, 225]} kicker="Bills to match" head={["Order. Goods.", "Bill."]} bg="F05c_take1" bgFrom={20} fx={0.3} side={1} /> },
  { at: at("b2"), fx: "down", el: (len) => <Plane len={len} src="m-purchase-bills" region={[0, 908, 430, 370]} kicker="Three-way match" head={["What does not", "match is flagged."]} mark={[300, 950, 118, 26]} side={-1} /> },
  { at: at("b3"), fx: "sweep", el: () => <Figure value="3,400.00" kicker="OPEN COMMITMENT" sub="Ordered, not yet billed" /> },
  { at: at("b3b"), fx: "focus", el: (len) => <Plane len={len} src="m-purchase" region={[0, 588, 430, 272]} kicker="Deliveries" head={["Against the", "promised date."]} bg="F02a_take1" bgFrom={40} side={1} /> },
  { at: at("b4"), fx: "left", el: (len) => <Plane len={len} src="m-payables-suppliers" region={[0, 395, 430, 430]} kicker="Suppliers" head={["One record.", "Account signed off."]} bg="F27_take2" bgFrom={20} fx={0.25} side={-1} /> },
  { at: at("c1"), fx: "up", el: (len) => <Plane len={len} src="m-stock-items" region={[0, 722, 430, 440]} kicker="Stock items" head={["Code. Unit.", "Reorder level."]} side={1} /> },
  { at: at("c1", "and"), fx: "right", el: (len) => <Plane len={len} src="m-stock-movements" region={[0, 800, 430, 380]} kicker="Movements" head={["Every one", "recorded."]} bg="F09_take2" bgFrom={30} fx={0.3} side={-1} /> },
  { at: at("c3"), fx: "scale", el: (len) => <Plane len={len} src="m-stock-locations" region={[0, 640, 430, 340]} kicker="Locations" head={["Warehouse.", "Shelf. Bin."]} side={1} /> },
  { at: at("c4"), fx: "push", el: (len) => <Plane len={len} src="m-stock-valuation" region={[0, 625, 430, 300]} kicker="Stock valuation" head={["At weighted", "average cost."]} bg="F01_take1" bgFrom={40} side={-1} /> },
  { at: at("c5"), fx: "focus", el: (len) => <Foot file="F31a_take2" from={60} len={len} fx={0.5}><Say lines={["Request.", "Bill. Shelf."]} hot={1} /></Foot> },
];
export const Reel3: React.FC<{ audio?: boolean }> = ({ audio = true }) => <Reel shots={R3_SHOTS} stingAt={R3_STING} total={R3_FRAMES} mix="reelsA/reel3_mix.wav" audio={audio} />;
