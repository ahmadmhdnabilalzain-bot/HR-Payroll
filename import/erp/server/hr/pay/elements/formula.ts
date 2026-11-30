import { AppError } from "@/server/core/errors";
import { D, type Decimal } from "@/server/money";

/**
 * The safe formula language of pay elements: numbers, variables (element codes and the month's
 * facts such as PAID_DAYS), + - * /, brackets and the functions MIN, MAX, ROUND and IF. It is
 * parsed by hand into a tree and evaluated with decimals; nothing is ever passed to `eval`, so a
 * formula cannot reach anything outside the variables it is given.
 *
 * IF(condition, then, else) treats a condition above zero as true; comparisons are written with
 * the functions GT(a, b), GE, LT, LE and EQ, which return 1 or 0.
 */

type Node =
  | { type: "num"; value: Decimal }
  | { type: "var"; name: string }
  | { type: "neg"; arg: Node }
  | { type: "bin"; op: "+" | "-" | "*" | "/"; left: Node; right: Node }
  | { type: "call"; name: string; args: Node[] };

const FUNCTIONS: Record<string, number> = { MIN: 2, MAX: 2, ROUND: 1, IF: 3, GT: 2, GE: 2, LT: 2, LE: 2, EQ: 2 };
const MAX_LENGTH = 300;
const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/(),]))/y;

type Token = { kind: "num" | "name" | "sym"; text: string };

function tokenize(source: string): Token[] {
  if (source.length > MAX_LENGTH) throw invalid(`a formula can have at most ${MAX_LENGTH} characters`);
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    if (/^\s*$/.test(source.slice(TOKEN.lastIndex))) break;
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(source);
    if (!match) throw invalid(`"${source.slice(start).trim().slice(0, 12)}" is not allowed`);
    if (match[1]) tokens.push({ kind: "num", text: match[1] });
    else if (match[2]) tokens.push({ kind: "name", text: match[2].toUpperCase() });
    else tokens.push({ kind: "sym", text: match[3] });
  }
  return tokens;
}

function invalid(reason: string): AppError {
  return new AppError(`The formula cannot be used: ${reason}.`, "VALIDATION");
}

/** Recursive-descent parser over the token list: expression > term > factor. */
class Parser {
  private index = 0;
  constructor(private readonly tokens: Token[]) {}

  parse(): Node {
    if (this.tokens.length === 0) throw invalid("it is empty");
    const node = this.expression();
    if (this.index < this.tokens.length) throw invalid(`unexpected "${this.tokens[this.index].text}"`);
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private take(text: string): boolean {
    if (this.peek()?.text !== text) return false;
    this.index += 1;
    return true;
  }

  private expression(): Node {
    let node = this.term();
    for (let op = this.peek()?.text; op === "+" || op === "-"; op = this.peek()?.text) {
      this.index += 1;
      node = { type: "bin", op, left: node, right: this.term() };
    }
    return node;
  }

  private term(): Node {
    let node = this.factor();
    for (let op = this.peek()?.text; op === "*" || op === "/"; op = this.peek()?.text) {
      this.index += 1;
      node = { type: "bin", op, left: node, right: this.factor() };
    }
    return node;
  }

  private factor(): Node {
    const token = this.peek();
    if (!token) throw invalid("it ends too early");
    this.index += 1;
    if (token.kind === "num") return { type: "num", value: D(token.text) };
    if (token.text === "-") return { type: "neg", arg: this.factor() };
    if (token.text === "(") {
      const inner = this.expression();
      if (!this.take(")")) throw invalid("a bracket is not closed");
      return inner;
    }
    if (token.kind === "name") return this.take("(") ? this.call(token.text) : { type: "var", name: token.text };
    throw invalid(`unexpected "${token.text}"`);
  }

  private call(name: string): Node {
    const arity = FUNCTIONS[name];
    if (arity === undefined) throw invalid(`${name} is not a function (use ${Object.keys(FUNCTIONS).join(", ")})`);
    const args: Node[] = [];
    if (!this.take(")")) {
      do args.push(this.expression());
      while (this.take(","));
      if (!this.take(")")) throw invalid(`the brackets of ${name} are not closed`);
    }
    if (args.length !== arity) throw invalid(`${name} takes ${arity} value${arity === 1 ? "" : "s"}`);
    return { type: "call", name, args };
  }
}

/** Parses a formula; throws an AppError saying what is wrong. */
export function parseFormula(source: string): Node {
  return new Parser(tokenize(source)).parse();
}

/** Every variable name a formula uses (to check them and to order elements that refer to each other). */
export function formulaVariables(source: string): string[] {
  const names = new Set<string>();
  const walk = (node: Node): void => {
    if (node.type === "var") names.add(node.name);
    else if (node.type === "neg") walk(node.arg);
    else if (node.type === "bin") [node.left, node.right].forEach(walk);
    else if (node.type === "call") node.args.forEach(walk);
  };
  walk(parseFormula(source));
  return [...names];
}

const flag = (value: boolean): Decimal => D(value ? 1 : 0);

function applyCall(name: string, values: Decimal[]): Decimal {
  const [a, b, c] = values;
  switch (name) {
    case "MIN":
      return a.lessThan(b) ? a : b;
    case "MAX":
      return a.greaterThan(b) ? a : b;
    case "ROUND":
      return a.toDecimalPlaces(2);
    case "IF":
      return a.greaterThan(0) ? b : c;
    case "GT":
      return flag(a.greaterThan(b));
    case "GE":
      return flag(a.greaterThanOrEqualTo(b));
    case "LT":
      return flag(a.lessThan(b));
    case "LE":
      return flag(a.lessThanOrEqualTo(b));
    default:
      return flag(a.equals(b));
  }
}

function evaluateNode(node: Node, variables: ReadonlyMap<string, Decimal>): Decimal {
  if (node.type === "num") return node.value;
  if (node.type === "var") {
    const value = variables.get(node.name);
    if (value === undefined) throw invalid(`${node.name} is not a known element code or value`);
    return value;
  }
  if (node.type === "neg") return evaluateNode(node.arg, variables).negated();
  if (node.type === "call")
    return applyCall(
      node.name,
      node.args.map((arg) => evaluateNode(arg, variables)),
    );
  const left = evaluateNode(node.left, variables);
  const right = evaluateNode(node.right, variables);
  if (node.op === "+") return left.plus(right);
  if (node.op === "-") return left.minus(right);
  if (node.op === "*") return left.times(right);
  // Division by zero gives zero, so a month without attendance does not stop the payroll.
  return right.isZero() ? D(0) : left.dividedBy(right);
}

/** Evaluates a formula with the given variables (names in capitals). */
export function evaluateFormula(source: string, variables: ReadonlyMap<string, Decimal>): Decimal {
  return evaluateNode(parseFormula(source), variables);
}
