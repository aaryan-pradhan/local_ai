// Pi extension: adds /check. The user approves every belief before Z3 sees it. The model itself has no tools.
import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import { check, type Result } from "./check.ts";
import { listen } from "./listen.ts";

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

function chat(ctx: ExtensionCommandContext): string {
  const lines: string[] = [];
  for (const entry of ctx.sessionManager.getBranch()) {
    if (entry.type !== "message" || (entry.message.role !== "user" && entry.message.role !== "assistant")) continue;
    const { role, content } = entry.message;
    const text = typeof content === "string" ? content : content.map((part) => (part.type === "text" ? part.text : "")).join("");
    if (text.trim()) lines.push(role === "user" ? text : `(You asked or said: ${text})`);
  }
  return lines.join("\n\n");
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("check", {
    description: "Check whether your conclusion follows from what you have said",
    handler: async (words, ctx) => {
      await ctx.waitForIdle();
      const said = `${chat(ctx)}\n\n${words}`.trim();
      if (!said) return ctx.ui.notify("First tell me what you believe and what you conclude.", "warning");
      ctx.ui.notify("Listing your beliefs...", "info");
      let { beliefs, conclusion } = await listen(said);
      // A conclusion that is also a belief always "follows", which tells the user nothing.
      if (beliefs.includes(conclusion)) {
        const answer = await ctx.ui.select(`"${conclusion}" is your conclusion. Did you also mean it as a reason?`, ["No, it is only my conclusion", "Yes, I believe it separately"]);
        if (!answer) return ctx.ui.notify("Nothing was checked.", "info");
        if (answer.startsWith("No")) beliefs = beliefs.filter((belief) => belief !== conclusion);
      }
      let draft: string | undefined;
      for (;;) {
        try {
          if (draft !== undefined) {
            draft = await ctx.ui.editor("Edit your beliefs, one per line:", draft);
            if (draft !== undefined) ({ beliefs, conclusion } = read(draft));
          }
          const choice = await ctx.ui.select(`Is this what you believe?\n\n${show(beliefs, conclusion)}`, ["Approve", "Edit", "Cancel"]);
          draft = choice === "Edit" ? show(beliefs, conclusion) : undefined;
          if (choice === "Edit") continue;
          if (choice !== "Approve") return ctx.ui.notify("Nothing was checked.", "info");
          const verdict = explain(check(beliefs, conclusion));
          return pi.sendMessage({ customType: "check", content: `${show(beliefs, conclusion)}\n\n${verdict}`, display: true }, { triggerTurn: true });
        } catch (error) {
          ctx.ui.notify((error as Error).message, "error");
          draft ??= show(beliefs, conclusion);
        }
      }
    },
  });
}
