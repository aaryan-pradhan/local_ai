import assert from "node:assert/strict";
import { test } from "node:test";
import { listen } from "./listen.ts";

const rule = [{ if: ["F1"], then: "must not A1" }];
const empty = { unsure: [], duties: [], actions: ["take the job"], rules: rule, conclusion: "must not A1" };
const good = { ...empty, facts: ["the job leaves time for family"], rules: [{ if: ["not F1"], then: "must not A1" }], known: ["not F1"] };

/** Lets the model give these answers in turn, and returns the messages of each request. */
function model(...answers: object[]) {
  const requests: { role: string; content: string }[][] = [];
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    requests.push(JSON.parse(init.body).messages);
    return Response.json({ choices: [{ message: { content: JSON.stringify(answers.shift()) } }] });
  }) as unknown as typeof fetch;
  return requests;
}

test("a fact the model forgot to list is sent back to it", async () => {
  const requests = model({ ...empty, facts: ["the job leaves time for family"], known: ["F2"] }, good);
  assert.deepEqual(await listen("..."), {
    beliefs: ["if not the job leaves time for family, then must not take the job", "not the job leaves time for family"],
    conclusion: "must not take the job",
  });
  assert.match(requests[1].at(-1)!.content, /F2/);
});

test("wording the checker refuses is sent back to the model", async () => {
  const requests = model({ ...empty, facts: ["the job never leaves time for family"], known: ["F1"] }, good);
  assert.equal((await listen("...")).beliefs[1], "not the job leaves time for family");
  assert.match(requests[1].at(-1)!.content, /"never" is not allowed/);
});

test("the user gets the list to edit if the model cannot fix the wording", async () => {
  const bad = { ...empty, facts: ["the job never leaves time for family"], known: ["F1"] };
  model(bad, bad, bad);
  assert.equal((await listen("...")).beliefs[1], "the job never leaves time for family");
});
