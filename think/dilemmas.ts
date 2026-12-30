// Usage: node think/dilemmas.ts [file.json]   Does `think` turn plain talk into the right beliefs?
// Runs the real program, types /check, presses Approve and compares the verdict.
import { execSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const think = new URL("../bin/think", import.meta.url).pathname;
const file = process.argv[2] ?? new URL("dilemmas.json", import.meta.url).pathname;
// The third item marks stories where the conclusion is also a belief of its own.
const dilemmas: [wanted: string, story: string, separate?: boolean][] = JSON.parse(readFileSync(file, "utf8"));
const verdicts = { FOLLOWS: "follows", CLASH: "clash", MISSING: "missing" };

function ask(story: string, separate = false): Promise<{ got: string; text: string }> {
  return new Promise((done) => {
    const app = spawn(think, ["--mode", "rpc", "--no-session"], { stdio: ["pipe", "pipe", "ignore"] });
    const send = (message: object) => app.stdin.write(JSON.stringify(message) + "\n");
    let text = "";
    const finish = (got: string) => { clearTimeout(timer); app.kill(); done({ got, text }); };
    const timer = setTimeout(() => finish("timeout"), 60_000);
    createInterface({ input: app.stdout }).on("line", (line) => {
      const event = JSON.parse(line);
      if (event.type === "extension_ui_request" && event.method === "select") send({ type: "extension_ui_response", id: event.id, value: event.options.includes("Approve") ? "Approve" : event.options[separate ? 1 : 0] });
      if (event.type === "extension_error") { text = event.error; finish("error"); }
      if (event.type !== "message_end" || event.message.customType !== "check") return;
      text = event.message.content;
      finish(Object.entries(verdicts).find(([word]) => text.includes(word))?.[1] ?? "no verdict");
    });
    send({ type: "prompt", message: `/check ${story}` });
  });
}

// Ten in a row heat a fanless Mac, so let it cool in between.
const hot = () => Number(execSync("notifyutil -g com.apple.system.thermalpressurelevel").toString().split(" ")[1]) > 0;

let right = 0;
for (const [i, [wanted, story, separate]] of dilemmas.entries()) {
  while (hot()) await new Promise((wait) => setTimeout(wait, 5_000));
  const start = Date.now();
  const { got, text } = await ask(story, separate);
  if (got === wanted) right++;
  console.log(`${got === wanted ? "PASS" : "FAIL"} ${i + 1} wanted ${wanted}, got ${got} (${Math.round((Date.now() - start) / 1000)}s)`);
  console.log(text.trim().replace(/^/gm, "     "));
}
console.log(`${right}/${dilemmas.length}`);
