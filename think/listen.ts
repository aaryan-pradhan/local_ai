// Turns what the user said into belief lines for check.ts, using the local model.
import { check } from "./check.ts";

type Listed = { beliefs: string[]; conclusion: string };

const letters = (kind: string, count: number) => Array.from({ length: count }, (_, i) => `${kind}${i + 1}`);
const facts = letters("F", 8).flatMap((f) => [f, `not ${f}`]);
const duties = letters("A", 5).flatMap((a) => [`must ${a}`, `must not ${a}`, `may ${a}`]);
const list = (items: object, maxItems: number, minItems = 0) => ({ type: "array", items, minItems, maxItems });
const object = (properties: object) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const claim = { enum: [...facts, ...duties] };

// The server forces the answer into this shape, so a rule can only point at facts and actions that were named first.
const schema = object({
  facts: list({ type: "string", maxLength: 80 }, 8),
  actions: list({ type: "string", maxLength: 80 }, 5),
  rules: list(object({ if: list({ enum: facts }, 4, 1), then: claim }), 6),
  unsure: list({ enum: letters("F", 8) }, 8),
  known: list({ enum: facts }, 8),
  duties: list({ enum: duties }, 5),
  conclusion: claim,
});

const instructions = `Turn the user's reasoning into JSON. Copy the reasoning, do not improve it.
- facts: things that can be true or false, as short positive phrases. They are F1, F2 and so on. Use one fact for a general rule and the user's own case, worded about their case.
- actions: things the user could do, starting with a verb. An action never goes in facts. They are A1, A2 and so on.
- rules: every "if" belief the user stated. "Okay to", "allowed to", "can" and "fine to" mean may. "Should" and "have to" mean must. "Wrong to" and "should not" mean must not.
- unsure: facts the user is not sure about.
- known: facts the user said are true, or "not F1" if they said it is false.
- duties: beliefs about an action that have no "if". Never put the conclusion here unless the user also gave it as a reason.
  "It is wrong to do A1, because F1" has no "if": put "must not A1" in duties and F1 in known.
- conclusion: what the user concludes.
Never invent a rule. If the user gave no rule, leave rules empty.
Do not use the words not, must, may, should, can, or, if in facts and actions.`;

const examples: [string, object][] = [
  ["It's fine to break a promise if nobody gets hurt. Sam won't be hurt. So it's fine to break my promise to Sam.",
    { facts: ["Sam gets hurt"], actions: ["break my promise to Sam"], rules: [{ if: ["not F1"], then: "may A1" }], unsure: [], known: ["not F1"], duties: [], conclusion: "may A1" }],
  ["If a trip puts me in debt, I shouldn't go. This trip would put me in debt. So I shouldn't go on this trip.",
    { facts: ["this trip puts me in debt"], actions: ["go on this trip"], rules: [{ if: ["F1"], then: "must not A1" }], unsure: [], known: ["F1"], duties: [], conclusion: "must not A1" }],
  ["My flat is noisy. My conclusion is that I have to complain.",
    { facts: ["my flat is noisy"], actions: ["complain"], rules: [], unsure: [], known: ["F1"], duties: [], conclusion: "must A1" }],
  ["I should visit Lee. But if Lee is angry, visiting would be wrong, and Lee is angry. I don't know if Lee is home. So I should visit Lee.",
    { facts: ["Lee is angry", "Lee is home"], actions: ["visit Lee"], rules: [{ if: ["F1"], then: "must not A1" }], unsure: ["F2"], known: ["F1"], duties: ["must A1"], conclusion: "must A1" }],
];

async function ask(messages: object[], signal?: AbortSignal): Promise<string> {
  const response = await fetch("http://127.0.0.1:9931/v1/chat/completions", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "think",
      temperature: 0,
      max_tokens: 600,
      response_format: { type: "json_schema", json_schema: { name: "beliefs", strict: true, schema } },
      messages,
    }),
  });
  if (!response.ok) throw new Error(`The model did not answer (${response.status}).`);
  return (await response.json()).choices[0].message.content;
}

function spellOut(answer: string): Listed {
  const found = JSON.parse(answer);
  const spell = (coded: string) => coded.replace(/([FA])(\d)$/, (id, kind, number) => {
    const phrase = (kind === "F" ? found.facts : found.actions)[number - 1];
    if (!phrase) throw new Error(`You used ${id} but did not list it. Add it to ${kind === "F" ? "facts" : "actions"}.`);
    return phrase;
  });
  return {
    beliefs: [
      ...found.rules.map((rule: { if: string[]; then: string }) => `if ${rule.if.map(spell).join(" and ")}, then ${spell(rule.then)}`),
      ...found.known.filter((fact: string) => !found.unsure.includes(fact.replace("not ", ""))).map(spell),
      ...found.duties.map(spell),
    ],
    conclusion: spell(found.conclusion),
  };
}

export async function listen(said: string, signal?: AbortSignal): Promise<Listed> {
  const messages = [
    { role: "system", content: instructions },
    ...examples.flatMap(([user, answer]) => [{ role: "user", content: user }, { role: "assistant", content: JSON.stringify(answer) }]),
    { role: "user", content: said },
  ];
  let listed: Listed | undefined;
  for (let tries = 0; tries < 3; tries++) {
    const answer = await ask(messages, signal);
    try {
      listed = spellOut(answer);
      check(listed.beliefs, listed.conclusion);
      return listed;
    } catch (error) {
      messages.push(
        { role: "assistant", content: answer },
        { role: "user", content: `${(error as Error).message}\nWrite the whole JSON again with this fixed. Word facts positively and use "not F1" for the opposite, in rules and in known.` },
      );
    }
  }
  if (listed) return listed; // the approval box lets the user fix the wording
  throw new Error("The model lost track of the beliefs. Try /check again with simpler wording.");
}
