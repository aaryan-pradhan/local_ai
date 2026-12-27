# Local model choice

Researched 2026-12-27 for a MacBook Air M3, 16 GB, no fan. Job: small coding,
Git, file and PDF tasks. Ranked by answer quality and willingness to say
"I don't know", not speed. Nothing here has been run on this Mac yet.

## Finalists

Independent scores, same benchmark versions, from Artificial Analysis (AA).
AA tests hosted models, not the compressed files used here.
"Avoids made-up answers" is AA-Omniscience v1.1 non-hallucination rate.

| Model | Licence | Download | Avoids made-up answers | Terminal-Bench 4.1 |
| --- | --- | --- | --- | --- |
| Qwen4-35B-A3B | Apache 2.0 | 23.4 GB (2-bit) | 79.6% | 21.7% |
| Granite 4.2 8B | Apache 2.0 | 5.3 GB (4-bit) | 67.8% | 0.0% |
| Gemma 4 12B | Apache 2.0 | 7.1 GB (4-bit) | 19.5% | 0.0% |

- **Qwen4** is the strongest, but fits only at 1 to 2 bits. About 11.5 GB is a
  lookup table read from disk. A user ran the 2-bit file on a 16 GB M1 Pro at
  17-19 tokens/s and it fixed a small bug, but swap grew from 3.6 to 9.6 GB.
  Unsloth warns that the smallest files sometimes loop.
- **Granite** fits with room to spare. It completed 8 of 10 runs of one small
  agentic refactor in an independent test; Ornith 1.5 9B completed 6 of 10.
- **Gemma** passed 8 of 10 Python tasks on a 16 GB M4, but guesses too often.

## Rejected

- Ornith 1.5 9B: 70.6% SWE-bench Verified is the maker's number; weaker than
  Granite in the independent test. No hallucination score found.
- Qwen3.5 9B: 0.5% Terminal-Bench 4.1; 6 of 10 on the M4 Python tasks.
- gpt-oss-20b: about 14 GB, too large; one tracker reports a very high
  hallucination rate.
- Qwen2.5-Coder and DeepSeek-Coder-V2: failed all three tool calls in the M4 test.
- Devstral Small 2 (24B), Qwen3.8 27B, GLM and current DeepSeek: too large.

## Limits

Small tests (10 tasks, or 10 runs of one task) are weak evidence. Public
benchmarks may be in training data. No source measured how much 2-bit
compression hurts Qwen4 at tool use, so it must be tested on this Mac.

## Sources

- AA: [Qwen4](https://artificialanalysis.ai/models/qwen4-35b-a3b),
  [Granite](https://artificialanalysis.ai/models/granite-4-2-8b),
  [Gemma](https://artificialanalysis.ai/models/gemma-4-12b),
  [Qwen3.5](https://artificialanalysis.ai/models/qwen3-5-9b)
- [Agentic refactor test](https://simonpcouch.com/blog/2026-09-02-local-agents-3/)
- [16 GB M4 coding test](https://awesomeosai.com/run/best-local-llm-for-coding)
- [Qwen4 on a 16 GB M1 Pro](https://dev.to/aditi_gupta_8d81622a592aa/how-to-run-qwen-4-35b-on-a-16gb-mac-with-llamacpp-jd5)
- [Unsloth Qwen4 guide](https://unsloth.ai/docs/models/qwen4)
- [Ornith model card](https://huggingface.co/ornith-ai/Ornith-1.5-9B)
- [Hallucination tracker](https://suprmind.ai/hub/ai-hallucination-rates-and-benchmarks/)
