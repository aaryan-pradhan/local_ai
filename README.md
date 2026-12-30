# local_ai

A private AI helper for small jobs on a Mac: Git, files, PDFs and short code fixes. The model runs on your own machine, not in the cloud. It is a few settings files around [llama.cpp](https://github.com/ggml-org/llama.cpp) (runs the model) and [Pi](https://pi.dev) (does the work).

**Status:** early. Built and tried on one MacBook Air M3 with 16 GB of memory.

## Set up

You need an Apple silicon Mac, [Homebrew](https://brew.sh), Node.js, [uv](https://docs.astral.sh/uv/) and Apple's command line tools (`xcode-select --install`).

```sh
git clone https://github.com/aaryan-pradhan/local_ai.git
cd local_ai

# tools
brew install llama.cpp fd ripgrep poppler ffmpeg gh trash fclones ruff tesseract ghostscript z3
npm install -g @earendil-works/pi-coding-agent
uv tool install ocrmypdf
uv tool install pytest
uv tool install 'markitdown[docx,xlsx,xls,pptx,pdf]'

# agent add-ons
PI_CODING_AGENT_DIR=$PWD/pi pi install npm:pi-web-access@0.49.0
PI_CODING_AGENT_DIR=$PWD/pi pi install git:github.com/DietrichGebert/ponytail

# models: get one or both for `ai`; `think` needs gemma
HF_HUB_CACHE=$PWD/models llama download -hf ibm-granite/granite-4.2-8b-GGUF:Q4_K_M       # 5.3 GB
HF_HUB_CACHE=$PWD/models llama download -hf unsloth/Qwen4-35B-A3B-GGUF:UD-IQ2_XXS       # 24.3 GB
HF_HUB_CACHE=$PWD/models llama download -hf unsloth/gemma-4-E4B-it-GGUF:Q4_K_M

# make `ai` and `think` work from any folder (~/.local/bin must be on your PATH)
mkdir -p ~/.local/bin
ln -s "$PWD/bin/ai" ~/.local/bin/ai
ln -s "$PWD/bin/think" ~/.local/bin/think
```

## Use it

Go to the folder you want to work in, then:

```sh
ai                                             # open a chat
ai -p "move the PDFs into a folder called pdfs"   # one request, one answer
ai --model mac/candidate                       # use the second model (Qwen4)
```

Things to ask:

- "Commit only the change to a.txt"
- "Undo the last commit but keep the files"
- "What is the total due in invoice.pdf?"
- "test_m.py fails. Fix the bug and run the test"

The first request is slower because the model has to load. The model leaves memory after 10 idle minutes. To stop the server now, run `llama service stop`; `ai` starts it again when needed.

## Think something through

`think` opens a private chat for personal decisions. It is separate from `ai`: it has no tools, and macOS blocks it from reaching anything except the model on your own machine.

1. Run `think` and talk about what you believe and what you conclude.
2. Type `/check`. The model lists your beliefs. Approve, edit or cancel the list.
3. [Z3](https://github.com/Z3Prover/z3), a logic checker, says one of three things: the conclusion follows, your beliefs clash, or something is missing.

- "Follows" means the reasoning holds together. It does not mean the beliefs are true or the decision is right.
- The model sometimes misreads you, so read the list before you approve it.
- It understands plain beliefs and "if ... and ..., then ..." with must, must not and may. It does not handle "or", "all" or "usually".
- Chats are saved in `~/Private/think`, outside this repo. Don't start a cloud agent in that folder.

`node --test think/` tests the checker. `node think/dilemmas.ts` runs ten made-up dilemmas through the whole program.

## Choose a model

`models.ini` has two entries: `[local]` is the default and `[candidate]` is the one being tried. To change a model, edit its entry, download it as above, and run `bin/serve`.

| | Granite 4.2 8B (`local`) | Qwen4 35B, 2-bit (`candidate`) |
|---|---|---|
| Test jobs passed | 2 of 3 run | 6 of 6 run |
| Time per passed job | 52 to 121 s | 24 to 44 s |

These runs were stopped early, so neither model has done all ten jobs. Qwen4 did better but leaves little free memory on a 16 GB Mac. Close heavy apps before using it. Either model can make a fanless laptop hot.

Score a model yourself with `bin/test local` or `bin/test candidate`. To look for a newer model, open Claude Code in this folder and type `/update-model` (not tried yet).

## What is where

| Path | What it is |
|---|---|
| `models.ini` | The models and their settings |
| `instructions.md` | How the agent should behave, and which tools it has |
| `bin/ai` | Opens the agent; starts the server if needed |
| `bin/think` | Opens the offline thinking partner |
| `think/` | Its instructions, the belief list and the checker |
| `bin/serve` | Starts or restarts the model server |
| `bin/test` | Runs ten small jobs and scores a model |
| `pi/` | Settings for the agent, separate from your normal `pi` |
| `models/` | Downloaded models (not in Git) |
| `docs/` | Research and decisions |

## Know the risks

- The agent runs commands without asking and has no sandbox. It can delete, overwrite or push by mistake.
- Web searches go to Exa, and some pages are fetched through other online services. The agent is told to keep private text out of them, but that is only an instruction.
- "Local" covers the model only. Commands the agent runs can still use the internet.
- [Pluvra](https://www.pluvra.com/), used for editing PDFs and images, is free but not open source.
