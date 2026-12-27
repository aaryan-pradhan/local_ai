---
name: update-model
description: Check whether a better open-weight model fits this Mac, test it, and swap it in if it wins. Use on /update-model or "is my local model up to date".
disable-model-invocation: true
---

1. **Find.** Run `uvx whichllm@latest --profile coding`, then search the web for newer models. Pick one candidate that:
   - is Apache 2.0 or MIT, from its maker or a well-known converter such as `unsloth`
   - fits 16 GB of memory
   - beats `[local]` in `models.ini` on independent scores (artificialanalysis.ai), including non-hallucination rate

   If there is none, say the current model is up to date and stop.
2. **Set up.** Put it under `[candidate]` in `models.ini` with the settings its model card recommends. Run `HF_HUB_CACHE=$PWD/models llama download -hf <repo>:<quant>`, then `bin/serve`.
3. **Test.** Run `bin/test local` and `bin/test candidate`, one at a time. Read the answers of failed jobs, in case the check was wrong.
4. **Swap.** If the candidate passes more jobs, move its settings to `[local]`, run `bin/serve`, commit and push. On a tie or a loss, keep `[local]`.
5. **Report** both scores in one line. Keep the old model file; `git revert` brings it back.
