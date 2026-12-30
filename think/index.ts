// Pi extension: the one tool the model has. The user approves every belief before Z3 sees it.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { check, type Result } from "./check.ts";

const list = (numbers: number[]) => numbers.join(", ");

function explain(r: Result): string {
  if (r.verdict === "clash") return `⚠️ YOUR BELIEFS CLASH: ${list(r.because)} cannot all be true together. Change or drop one.`;
  if (r.verdict === "follows")
    return r.assumed
      ? `✅ FOLLOWS, but only because belief ${list(r.because)} already says it. Why do you believe that?`
      : `✅ FOLLOWS from ${list(r.because)}.`;
  const needs = r.needs.map((n) => `Belief ${n.belief} would lead there if you also believed: ${n.conditions.join("; ")}.`);
  return [
    "❓ SOMETHING IS MISSING: the conclusion does not follow.",
    ...(r.opposite ? ["Your beliefs support the opposite."] : needs.length ? needs : ["No belief leads to this conclusion yet."]),
  ].join("\n");
}

const show = (beliefs: string[], conclusion: string) =>
  [...beliefs.map((b, i) => `${i + 1}. ${b}`), `Conclusion: ${conclusion}`].join("\n");

function read(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines.pop()?.match(/^Conclusion:\s*(.+)$/i);
  if (!last) throw new Error('Rewrite the last line so it starts with "Conclusion:".');
  return { beliefs: lines.map((l) => l.replace(/^\d+[.)]\s*/, "")), conclusion: last[1] };
}

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "check",
    label: "Check reasoning",
    description:
      "Show the user their beliefs and conclusion for approval, then check whether the conclusion follows. " +
      'Each belief is one statement, or "if A and B, then C". Statements may start with: not, must, must not, may.',
    parameters: Type.Object({
      beliefs: Type.Array(Type.String(), { minItems: 1, description: "Only what the user said or agreed to, one per item" }),
      conclusion: Type.String({ description: 'One statement, for example "may cancel"' }),
    }),
    async execute(_id, params, signal, _onUpdate, ctx) {
      let { beliefs, conclusion } = params;
      let result = check(beliefs, conclusion); // a badly worded line goes back to the model, not to the user
      if (!ctx.hasUI) throw new Error("Nothing was checked: the user has to approve the beliefs first.");
      for (;;) {
        const choice = await ctx.ui.select(`Is this what you believe?\n\n${show(beliefs, conclusion)}`, ["Approve", "Edit", "Cancel"], { signal });
        if (choice === "Approve") break;
        if (choice !== "Edit")
          return { content: [{ type: "text", text: "The user did not approve these beliefs, so nothing was checked. Ask what to change." }], details: {} };
        let draft: string | undefined = show(beliefs, conclusion);
        while ((draft = await ctx.ui.editor("Edit your beliefs, one per line:", draft)) !== undefined) {
          try {
            const edited = read(draft);
            result = check(edited.beliefs, edited.conclusion);
            ({ beliefs, conclusion } = edited);
            break;
          } catch (error) {
            ctx.ui.notify((error as Error).message, "error");
          }
        }
      }
      return { content: [{ type: "text", text: `${show(beliefs, conclusion)}\n\n${explain(result)}` }], details: {} };
    },
  });

  pi.registerCommand("check", {
    description: "Check whether your conclusion follows from what you have said",
    handler: async () => pi.sendUserMessage("Use the check tool on what I have said so far."),
  });
}
