"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { lint } = require("../src/index.js");

const bin = path.join(__dirname, "..", "bin", "prompt-lint.js");
const ids = (r) => r.findings.map((f) => f.id);

test("the weak example from the web page is flagged for length, role and format", () => {
  const r = lint("make this email better");
  assert.deepEqual(ids(r), ["short", "no-role", "no-format"]);
  assert.equal(r.ok, false);
});

test("the passing example from the web page raises nothing", () => {
  const r = lint(
    "You are writing a short reply.\nTask: Answer the question in 3 bullets.\nRules:\n- One sentence per bullet\n- Return only the bullets\nQuestion: [paste]"
  );
  assert.deepEqual(ids(r), []);
  assert.equal(r.ok, true);
  assert.match(r.note, /not a quality score/);
});

test("length boundary: 39 characters is short, 40 is not", () => {
  const base = "You are a list maker: ";
  const p39 = (base + "x".repeat(39)).slice(0, 39);
  const p40 = (base + "x".repeat(40)).slice(0, 40);
  assert.equal(p39.length, 39);
  assert.equal(p40.length, 40);
  assert.ok(ids(lint(p39)).includes("short"));
  assert.ok(!ids(lint(p40)).includes("short"));
});

test("role detection: you are, act as, role:, case insensitive", () => {
  for (const s of ["YOU ARE a careful editor, return a list", "Please act as a tutor and give a list", "Role: editor. Output a list."]) {
    assert.ok(!ids(lint(s)).includes("no-role"), s);
  }
  assert.ok(ids(lint("Summarize the text below in a list please, thanks a lot")).includes("no-role"));
});

test("format detection words", () => {
  for (const w of ["bullet", "list", "json", "format", "exactly", "return only", "labelled", "labeled"]) {
    const r = lint(`You are an editor. Please answer with a ${w} of the main points here.`);
    assert.ok(!ids(r).includes("no-format"), w);
  }
  assert.ok(ids(lint("You are an editor. Tell me what you think about this draft of mine.")).includes("no-format"));
});

test("long prompt: 300 words is fine, 301 words is flagged with the count", () => {
  const head = "You are an editor. Return only a list. ";
  const words300 = head + "word ".repeat(300 - 8);
  const r300 = lint(words300);
  assert.equal(r300.words, 300);
  assert.ok(!ids(r300).includes("long"));
  const r301 = lint(words300 + " extra");
  assert.equal(r301.words, 301);
  const long = r301.findings.find((f) => f.id === "long");
  assert.ok(long);
  assert.match(long.message, /about 301 words/);
});

test("empty and whitespace-only input", () => {
  assert.deepEqual(ids(lint("   \n ")), ["empty"]);
});

test("non-string input throws", () => {
  assert.throws(() => lint(42), TypeError);
});

test("cli: --strict exits 1 for the weak example and 0 for the good one", () => {
  const weak = spawnSync("node", [bin, "--strict", path.join(__dirname, "..", "examples", "weak.txt")], { encoding: "utf8" });
  assert.equal(weak.status, 1);
  assert.match(weak.stdout, /\[no-role\]/);
  const ok = spawnSync("node", [bin, "--strict", path.join(__dirname, "..", "examples", "ok.txt")], { encoding: "utf8" });
  assert.equal(ok.status, 0);
});

test("cli: reads standard input and prints json", () => {
  const r = spawnSync("node", [bin, "--json"], { input: "make this email better", encoding: "utf8" });
  assert.equal(r.status, 0);
  const data = JSON.parse(r.stdout);
  assert.equal(data.file, "<stdin>");
  assert.equal(data.ok, false);
});

test("cli: missing file exits 2", () => {
  const r = spawnSync("node", [bin, "/nonexistent.txt"], { encoding: "utf8" });
  assert.equal(r.status, 2);
});
