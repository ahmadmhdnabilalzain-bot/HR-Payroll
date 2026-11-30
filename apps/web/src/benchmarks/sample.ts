import { SAMPLE_LABEL } from "./model";

/**
 * The demo's sample survey: invented round numbers for the demo
 * company's ten grades, in monthly basic pay, AED. It is NOT market
 * data and says so in its own source column. A few rows are set so the
 * demo shows a person below a minimum and above a maximum. Loaded only
 * when the user clicks; nothing is stored until then.
 */
const D = "2026-09-30";
const row = (g: string, fam: string, a: string, b: string, c: string):
  string => `${g},${fam},"${a}","${b}","${c}","${SAMPLE_LABEL}",${D}`;

export const SAMPLE_CSV = [
  "grade,job family,min,mid,max,source label,survey date",
  row("1", "All", "3,600", "4,300", "5,000"),
  row("2", "All", "5,200", "6,400", "7,600"),
  row("3", "All", "7,000", "8,600", "10,200"),
  row("3", "Retail and branches", "7,200", "8,800", "10,400"),
  row("4", "All", "9,500", "11,600", "13,700"),
  row("5", "All", "13,000", "15,800", "18,600"),
  row("6", "All", "17,500", "21,000", "24,500"),
  row("7", "All", "23,500", "28,000", "32,500"),
  row("7", "Corporate banking", "24,500", "29,500", "34,500"),
  row("8", "All", "31,000", "36,500", "42,000"),
  row("9", "All", "52,000", "60,000", "68,000"),
  row("10", "All", "56,000", "65,000", "74,000"),
].join("\n");
