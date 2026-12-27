# local_ai

A private AI helper for small jobs on this Mac: Git, files, PDFs and short code fixes. The model runs here, not in the cloud.

## Use it

```sh
ai                              # open it in the current folder
ai -p "sort these files"        # one request, one answer
```

To check for a better model, open Claude Code in this folder and type `/update-model`.

## What is where

| Path | What it is |
|---|---|
| `models.ini` | Which model is in use (`[local]`) and which is being tested (`[candidate]`) |
| `instructions.md` | How the agent should behave, and which tools it has |
| `bin/ai` | Opens the agent; starts the server if needed |
| `bin/serve` | Starts or restarts the model server; run it after editing `models.ini` |
| `bin/test` | Runs ten small jobs and scores a model: `bin/test local` |
| `pi/` | Settings for the agent, separate from your normal `pi` |
| `models/` | Downloaded models (not in Git) |
| `docs/` | Research and decisions |

## Set up on a new Mac

```sh
brew install llama.cpp fd ripgrep poppler ffmpeg gh trash fclones ruff tesseract ghostscript
npm install -g @earendil-works/pi-coding-agent
uv tool install ocrmypdf && uv tool install pytest && uv tool install 'markitdown[docx,xlsx,xls,pptx,pdf]'
HF_HUB_CACHE=$PWD/models llama download -hf <hf-repo from [local] in models.ini>
ln -s "$PWD/bin/ai" ~/.local/bin/ai
```

## Know the risks

- The agent runs commands without asking and has no sandbox. It can delete, overwrite or push by mistake.
- Web searches go to Exa, and some pages are fetched through other online services. The agent is told to keep private text out of them, but that is only an instruction.
- "Local" covers the model only. Commands the agent runs can still use the internet.
