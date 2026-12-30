import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "./check.ts";

test("a conclusion that rests on the beliefs follows, and names only the ones used", () => {
  const r = check(
    ["if not Sam is harmed, then may cancel", "not Sam is harmed", "Sam is my friend"],
    "may cancel",
  );
  assert.equal(r.verdict, "follows");
  assert.deepEqual(r.because, [1, 2]);
});

test("beliefs that cannot all be true clash, and the clashing ones are named", () => {
  const r = check(
    ["I am tired", "if I promised, then must help", "I promised", "if I am tired, then must not help"],
    "must help",
  );
  assert.equal(r.verdict, "clash");
  assert.deepEqual(r.because, [1, 2, 3, 4]);
});

test("a clash leaves out beliefs that play no part in it", () => {
  const r = check(["Sam is kind", "must stay", "must not stay"], "may go");
  assert.deepEqual(r, { verdict: "clash", because: [2, 3] });
});

test("an unsupported conclusion is missing the unmet conditions of the rules that lead to it", () => {
  const r = check(
    ["if I promised and not Sam is harmed, then may cancel", "I promised"],
    "may cancel",
  );
  assert.deepEqual(r, { verdict: "missing", needs: [{ belief: 1, conditions: ["not Sam is harmed"] }], opposite: false });
});

test("a conclusion no belief leads to is missing with nothing to point at", () => {
  assert.deepEqual(check(["I am tired"], "may cancel"), { verdict: "missing", needs: [], opposite: false });
});

test("it says when the beliefs support the opposite", () => {
  const r = check(["must not lie"], "may lie");
  assert.deepEqual(r, { verdict: "missing", needs: [], opposite: true });
});

test("what must be done may be done, but not the other way round", () => {
  assert.equal(check(["must help"], "may help").verdict, "follows");
  assert.equal(check(["may help"], "must help").verdict, "missing");
});

test("a conclusion that is itself one of the beliefs is flagged as assumed", () => {
  assert.deepEqual(check(["I am tired", "may cancel"], "may cancel"), { verdict: "follows", because: [2], assumed: true });
  assert.deepEqual(check(["I am tired", "if I am tired, then may cancel"], "may cancel"), { verdict: "follows", because: [1, 2], assumed: false });
});

test("letter case, spacing and full stops do not make two statements different", () => {
  assert.equal(check(["If  I am Tired, then may cancel.", "i am tired"], "May cancel").verdict, "follows");
});

test("wording that could be misread is refused instead of guessed at", () => {
  for (const unclear of [
    "if tired or sick, then may cancel",
    "may cancel unless Sam is harmed",
    "if tired, then may cancel and must call",
    "promises usually matter",
    "may not cancel",
    "not must cancel",
    "if tired may cancel",
    "Sam is not harmed",
    "I shouldn't help",
    "I must help",
    "I should help",
    "I have to help",
    "",
  ]) assert.throws(() => check([unclear], "may cancel"), /Rewrite/, unclear);
  assert.throws(() => check(["I am tired"], "if tired, then may cancel"), /Rewrite/);
});

test("no and can't are kept as part of a fact", () => {
  for (const fact of ["the job leaves no time for family", "I can't afford to lose this money", "I cannot sleep"])
    assert.deepEqual(check([`if ${fact}, then must not go`, fact], "must not go"), { verdict: "follows", because: [1, 2], assumed: false });
});
