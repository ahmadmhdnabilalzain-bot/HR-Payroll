import type { Assign, Card, QSet, Slot } from "./model";

/**
 * Fictional starting data, shown only while the switch is on. People
 * are the demo's own: the candidates and panels of the recruiting seed
 * (cand-005 is in the final round; emp-016 is on that panel, emp-011
 * and emp-029 are the other two). The links are on a fictional host.
 */
export const SEED_SLOTS: readonly Slot[] = [
  { id: "slot-s1", candidateId: "cand-005", interviewId: "cand-005-i2",
    startsAt: "2026-11-02T10:30",
    link: "https://meet.example.com/demo/final-round",
    panelIds: ["emp-011", "emp-029", "emp-016"] },
  { id: "slot-s2", candidateId: "cand-007", interviewId: "cand-007-i1",
    startsAt: "2026-11-03T14:00", link: "",
    panelIds: ["emp-011", "emp-029"] },
];

export const SEED_CARDS: readonly Card[] = [
  { id: "card-s1", slotId: "slot-s1", interviewerId: "emp-029",
    ratings: { skills: 4, comm: 5, judgement: 4, fit: 4 },
    notes: { skills: "Worked the case through clearly." },
    on: "2026-10-27" },
  { id: "card-s2", slotId: "slot-s1", interviewerId: "emp-011",
    ratings: { skills: 3, comm: 4, judgement: 3, fit: 4 }, notes: {},
    on: "2026-10-27" },
];

export const SEED_SETS: readonly QSet[] = [
  { id: "set-s1", title: "Customer data handling check",
    questions: [
      { id: "q1", text: "A customer asks for another customer's " +
        "balance by phone. What do you do?", multiple: false, points: 2,
      options: [{ id: "a", text: "Read it out if they sound sure" },
        { id: "b", text: "Decline and follow the identity steps" },
        { id: "c", text: "Send it by chat" }], correct: ["b"] },
      { id: "q2", text: "Which of these may be kept on a shared " +
        "drive?", multiple: true, points: 3,
      options: [{ id: "a", text: "Meeting notes without names" },
        { id: "b", text: "A list of customer ID numbers" },
        { id: "c", text: "The team rota" }], correct: ["a", "c"] },
      { id: "q3", text: "A file was sent to the wrong person. First " +
        "step?", multiple: false, points: 1,
      options: [{ id: "a", text: "Say nothing" },
        { id: "b", text: "Report it to your manager at once" }],
      correct: ["b"] },
    ] },
];

export const SEED_ASSIGNS: readonly Assign[] = [
  { id: "asg-s1", setId: "set-s1", candidateId: "cand-005",
    answers: { q1: ["b"], q2: ["a"], q3: ["b"] },
    answeredOn: "2026-10-27" },
];
