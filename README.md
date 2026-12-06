# prompt-lint

A tiny, rule-based checker for prompts. It looks for four things that often make a local model wander:

| Id | What it flags |
| --- | --- |
| `short` | Fewer than 40 characters after trimming. Usually "summarize this" with no rules |
| `no-role` | None of the phrases `you are`, `act as`, `role:` (case insensitive) |
| `no-format` | None of the words `bullet`, `list`, `json`, `format`, `exactly`, `return only`, `labelled`, `labeled` |
| `long` | More than 300 words. The message says to move the rules above the source text. It is not a context-limit measurement |

That is the whole tool. It does **not** call a model, rewrite your prompt, score its quality, or detect a prompt that asks a model to invent facts. A clean result only means the four checks did not fire.

The rules and wording follow the browser version, the [Prompt Optimizer on PC Tools Online](https://pctoolsonline.com/tools/prompt-optimizer.html) (compared on 2026-12-06). Use the web page if you would rather paste than run a script.

## Install and run

No dependencies. Node 18 or newer.

```bash
git clone https://github.com/Ken-Lin-2026/prompt-lint.git
cd prompt-lint
node bin/prompt-lint.js examples/weak.txt
```

```text
examples/weak.txt: 4 words, 22 characters
  [short] The prompt is very short. Add a clear task and at least one constraint, such as a length or a bullet count.
  [no-role] There is no role. Add a short one when tone or standard matters, for example “You are a careful editor.” Skip this if you are only extracting fields.
  [no-format] The output format is not stated. Add a shape: a bullet count, JSON keys, or “return only the code.”
```

Read from standard input, or check several files:

```bash
cat prompt.txt | node bin/prompt-lint.js
node bin/prompt-lint.js a.txt b.txt --json
node bin/prompt-lint.js --strict prompts/*.txt   # exit code 1 if any check fires
```

Exit codes: `0` reported, `1` only with `--strict` when a check fired, `2` a file could not be read.

From code:

```js
const { lint } = require("./src/index.js");

const result = lint("make this email better");
// { ok: false, findings: [{ id: "short", ... }, { id: "no-role", ... }, { id: "no-format", ... }], words: 4, chars: 22 }
```

## Things worth knowing

- The role check is a phrase match. For a tiny extraction job ("extract these two fields") a role is optional, so ignore that note.
- The format check is a keyword match. A prompt that says "as a table" is flagged even though it names a shape. Add one of the listed words, or ignore the note.
- Passing does not mean the model will behave. Run the prompt and read the output.
- Lengths use the string length of the trimmed text and a whitespace word split, so they are approximate for non-English text.

## Tests

```bash
npm test
```

The tests use the two worked examples from the web page, the 39/40 character and 300/301 word boundaries, each keyword group, empty input, and the command line exit codes.

## License

MIT. See `LICENSE`.
