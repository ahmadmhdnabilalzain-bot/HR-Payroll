import type { Kudo } from "./types";

/**
 * Ten recognition posts for the demo (FICTIONAL). Thanks in words only:
 * there is no amount, price or point value anywhere in this module.
 */
const k = (n: number, from: string, to: string,
  category: Kudo["category"], on: string, message: string): Kudo =>
  ({ id: `kd-${String(n).padStart(2, "0")}`, from, to, category, on,
    message });

export const KUDOS: Kudo[] = [
  k(1, "emp-016", "emp-017", "ownership", "2026-10-26",
    "Jose chased every unmatched line until the month's file was clean."),
  k(2, "emp-018", "emp-019", "teamwork", "2026-10-23",
    "Thank you for covering my queue on Thursday without being asked."),
  k(3, "emp-003", "emp-005", "customer-care", "2026-10-22",
    "Maria stayed with a worried customer until the card was sorted."),
  k(4, "emp-001", "emp-016", "ownership", "2026-10-21",
    "Arjun took the settlement backlog on and gave us a clear plan."),
  k(5, "emp-021", "emp-023", "learning", "2026-10-19",
    "Priya ran a short session on the new credit checklist for us all."),
  k(6, "emp-028", "emp-029", "teamwork", "2026-10-16",
    "Grace helped three new joiners find their way in their first week."),
  k(7, "emp-004", "emp-010", "customer-care", "2026-10-14",
    "Moza handled a long queue with patience and a smile."),
  k(8, "emp-024", "emp-025", "safety", "2026-10-12",
    "Youssef spotted a blocked fire exit and had it cleared the same hour."),
  k(9, "emp-017", "emp-020", "learning", "2026-10-08",
    "Nimal walked me through the reconciliation screens step by step."),
  k(10, "emp-011", "emp-013", "teamwork", "2026-10-05",
    "Aisha pulled the team together for a tight client deadline."),
];
