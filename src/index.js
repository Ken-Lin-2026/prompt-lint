"use strict";

// These four checks, their thresholds, and their wording follow the rule-based
// check on https://pctoolsonline.com/tools/prompt-optimizer.html (read 2026-12-06).
// Nothing here calls a model, and nothing here scores quality.

const ROLE_RE = /you are|act as|role:/i;
const FORMAT_RE = /bullet|list|json|format|exactly|return only|labelled|labeled/i;

const SHORT_BELOW_CHARS = 40;
const LONG_ABOVE_WORDS = 300;

const NO_ISSUES =
  "No major gaps in role, format, or length. This is not a quality score. If you need a stable shape, set temperature around 0.2 in your runner and test twice.";

function countWords(text) {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Check one prompt.
 * @param {string} prompt
 * @returns {{ok: boolean, findings: {id: string, message: string}[], words: number, chars: number}}
 *   `ok` is true when none of the four checks fired. It does not mean the prompt is good.
 */
function lint(prompt) {
  if (typeof prompt !== "string") throw new TypeError("prompt must be a string");
  const text = prompt.trim();
  if (text === "") {
    return { ok: false, findings: [{ id: "empty", message: "Paste a prompt first." }], words: 0, chars: 0 };
  }
  const findings = [];
  const words = countWords(text);
  if (text.length < SHORT_BELOW_CHARS) {
    findings.push({
      id: "short",
      message: "The prompt is very short. Add a clear task and at least one constraint, such as a length or a bullet count.",
    });
  }
  if (!ROLE_RE.test(text)) {
    findings.push({
      id: "no-role",
      message:
        "There is no role. Add a short one when tone or standard matters, for example \u201cYou are a careful editor.\u201d Skip this if you are only extracting fields.",
    });
  }
  if (!FORMAT_RE.test(text)) {
    findings.push({
      id: "no-format",
      message: "The output format is not stated. Add a shape: a bullet count, JSON keys, or \u201creturn only the code.\u201d",
    });
  }
  if (words > LONG_ABOVE_WORDS) {
    findings.push({
      id: "long",
      message:
        "The prompt is about " +
        words +
        " words. Move the rules above the source text so they are not buried. This is not a context-limit measurement.",
    });
  }
  return { ok: findings.length === 0, findings, words, chars: text.length, note: findings.length === 0 ? NO_ISSUES : undefined };
}

module.exports = { lint, SHORT_BELOW_CHARS, LONG_ABOVE_WORDS, ROLE_RE, FORMAT_RE, NO_ISSUES };
