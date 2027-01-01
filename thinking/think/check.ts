import { execFileSync } from "node:child_process";

// A belief is "<clause>" or "if <clause> and <clause>, then <clause>".
// A clause is a plain statement, optionally starting with: not, must, must not, may.
// shortcut: no "or", "all" or "usually"; move to a richer logic if real beliefs keep needing them.
type Clause = { mode: "is" | "not" | "must" | "must not" | "may"; what: string; text: string };
type Belief = { conditions: Clause[]; result: Clause };

export type Result =
  | { verdict: "follows"; because: number[]; assumed: boolean }
  | { verdict: "clash"; because: number[] }
  | { verdict: "missing"; needs: { belief: number; conditions: string[] }[]; opposite: boolean };

// shortcut: "no" and "can't" stay part of the fact, so "I can" and "I can't" are not seen as opposites.
// These inside a statement would be silently read as plain text, so they are refused.
const unclear = /\b(or|and|if|then|unless|except|but|usually|normally|often|sometimes|probably|not|never|must|may|should|have to|has to)\b|\b(must|should)n['’]t\b/i;

function clause(input: string): Clause {
  const text = input.trim().replace(/\s+/g, " ").replace(/[.,]+$/, "");
  const [, mode, what] = text.match(/^(?:(must not|must|may|not) )?(.*)$/i)!;
  const word = what.match(unclear)?.[0];
  if (!what || word) throw new Error(`Rewrite "${text}": ${word ? `"${word}" is not allowed there. A statement may only start with not, must, must not or may` : "it is empty"}.`);
  return { mode: (mode?.toLowerCase() ?? "is") as Clause["mode"], what: what.toLowerCase(), text };
}

function belief(text: string): Belief {
  const rule = text.trim().match(/^if\s+(.+?),?\s+then\s+(.+)$/i);
  if (!rule) return { conditions: [], result: clause(text) };
  return { conditions: rule[1].split(/\s+and\s+/i).map(clause), result: clause(rule[2]) };
}

/** Throws an error starting with "Rewrite" if any line is not in the form described above. */
export function check(beliefLines: string[], conclusionLine: string): Result {
  const beliefs = beliefLines.map(belief);
  const conclusion = clause(conclusionLine);
  const statements = [...new Set([...beliefs.flatMap((b) => [...b.conditions, b.result]), conclusion].map((c) => c.what))];

  const logic = ({ mode, what }: Clause) => {
    const n = statements.indexOf(what);
    return { is: `is${n}`, not: `(not is${n})`, must: `must${n}`, "must not": `mustnot${n}`, may: `(not mustnot${n})` }[mode];
  };
  const setup = [
    "(set-option :produce-unsat-cores true)(set-option :smt.core.minimize true)",
    // Nothing can be both required and forbidden.
    ...statements.map((_, n) =>
      `(declare-const is${n} Bool)(declare-const must${n} Bool)(declare-const mustnot${n} Bool)(assert (not (and must${n} mustnot${n})))`),
    ...beliefs.map((b, i) => `(assert (! (=> (and true ${b.conditions.map(logic).join(" ")}) ${logic(b.result)}) :named b${i + 1}))`),
  ].join("\n");

  /** The beliefs that make `extra` impossible, or undefined if it is possible. */
  const conflict = (extra = "true"): number[] | undefined => {
    const ask = (end: string) => execFileSync("z3", ["-in"], { input: `${setup}(assert ${extra})(check-sat)${end}`, encoding: "utf8", stdio: "pipe" });
    const answer = ask("").trim();
    if (answer === "sat") return undefined;
    if (answer !== "unsat") throw new Error(`Z3 gave no answer: ${answer}`);
    return [...ask("(get-unsat-core)").matchAll(/\bb(\d+)\b/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
  };
  const provenBy = (c: Clause) => conflict(`(not ${logic(c)})`);

  const clash = conflict();
  if (clash) return { verdict: "clash", because: clash };

  const because = provenBy(conclusion);
  if (because) {
    const assumed = because.length === 1 && beliefs[because[0] - 1].conditions.length === 0;
    return { verdict: "follows", because, assumed };
  }

  const needs = beliefs.flatMap((b, i) =>
    logic(b.result) === logic(conclusion)
      ? [{ belief: i + 1, conditions: b.conditions.filter((c) => !provenBy(c)).map((c) => c.text) }]
      : []);
  return { verdict: "missing", needs, opposite: conflict(logic(conclusion)) !== undefined };
}
