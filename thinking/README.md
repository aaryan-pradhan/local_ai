# thinking

A private place to think through a decision. You talk to an AI that runs only on your Mac. It lists what you believe, you approve the list, and a logic checker tells you whether your conclusion follows.

It is free, works offline and needs no account.

## Example

You type:

```
/check If a job leaves me no time for my family, I should not take it.
This job pays well. My conclusion is that I should not take this job.
```

It lists your beliefs and waits for you to approve them:

```
1. if this job leaves me no time for my family, then must not take this job
2. this job pays well
Conclusion: must not take this job
```

Then it gives the verdict:

```
SOMETHING IS MISSING: the conclusion does not follow.
Belief 1 would lead there if you also believed: this job leaves me no time for my family.
```

You never said whether this job leaves you no time. That is the thing to think about next.

## How it works

1. **You talk.** The AI asks questions and points out weak reasons.
2. **You type `/check`.** The AI turns the chat into a list of beliefs and one conclusion.
3. **You approve the list.** You can also edit it or cancel.
4. **A logic checker tests it.** The checker, [Z3](https://github.com/Z3Prover/z3), is not an AI and does not guess.
5. **You get one of three verdicts**, and keep talking:

| Verdict | Meaning |
|---|---|
| Follows | If your beliefs are true, your conclusion must be too |
| Clash | Your beliefs cannot all be true together |
| Missing | Your beliefs are not enough to reach the conclusion |

You make the decision. "Follows" does not mean that your beliefs are true or that the choice is right.

## Set up

You need a Mac with Apple silicon, [Homebrew](https://brew.sh) and about 6 GB of free space. It has been tried on one MacBook Air M3 with 16 GB of memory.

Paste this into Terminal:

```sh
git clone https://github.com/aaryan-pradhan/local_ai.git
cd local_ai/thinking

# the programs
brew install node llama.cpp z3
npm install -g @earendil-works/pi-coding-agent

# the AI model (5.6 GB)
HF_HUB_CACHE=$PWD/models llama download -hf unsloth/gemma-4-E4B-it-GGUF:Q4_K_M

# make `think` work from any folder (~/.local/bin must be on your PATH)
mkdir -p ~/.local/bin
ln -s "$PWD/bin/think" ~/.local/bin/think
```

You need the internet for this part only.

## Use it

```sh
think
```

Talk normally. Type `/check` when you have a conclusion and at least one reason.

The AI leaves memory after 10 idle minutes. To stop it at once, run `llama service stop`.

## Privacy

- macOS blocks the chat program from the internet. It can reach only the AI on your own Mac.
- Chats are saved in `~/Private/think`, which other accounts on your Mac cannot open. They are not encrypted by this program, so turn on FileVault.
- Other programs you run can still read that folder. Do not start a cloud AI tool in it.

## Limits

- **The AI can misread you.** It can leave out a belief or word it wrongly, and the verdict is then about the wrong list. Look for missing beliefs as well as wrong ones.
- **It understands simple beliefs only:** plain facts, "if ... and ..., then ...", and must, must not and may. It cannot use "or", "all" or "usually".
- **"I can" and "I can't" are not seen as opposites.** Write "not I can ..." to get a clash.
- **Many checks in a row heat a Mac without a fan.**
- It does not replace a doctor, a lawyer or someone you trust.

It gave the right verdict on 19 of 20 made-up decisions. Those decisions were also used to improve it, so expect more mistakes on yours. In the one it got wrong, it left out a fact and missed a clash.

## What is where

| Path | What it is |
|---|---|
| `bin/think` | Opens the chat and blocks the internet |
| `bin/serve` | Starts the AI on your Mac |
| `think/instructions.md` | How the AI should talk |
| `think/index.ts` | The `/check` command and the approval box |
| `think/listen.ts` | Turns your words into a list of beliefs |
| `think/check.ts` | Tests the list with Z3 |
| `think/dilemmas.ts` | Scores the whole program on made-up decisions |
| `models.ini`, `pi/` | Settings for the AI and for [Pi](https://pi.dev), the chat program |

To test the code, run `node --test think/`. To score the AI, run `node think/dilemmas.ts`.

## License

[MIT](../LICENSE)
