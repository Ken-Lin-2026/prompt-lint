#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const { lint } = require("../src/index.js");

const args = process.argv.slice(2);
let json = false;
let strict = false;
const files = [];
for (const a of args) {
  if (a === "--json") json = true;
  else if (a === "--strict") strict = true;
  else if (a === "-h" || a === "--help") {
    console.log(`Usage: prompt-lint [--json] [--strict] [file ...]
Reads each file, or standard input when no file is given.

Exit code 0: reported, nothing more. With --strict, exit code 1 if any check fired.
Exit code 2: a file could not be read.
A clean result only means the four checks did not fire. It is not a quality score.`);
    process.exit(0);
  } else files.push(a);
}

function report(name, text) {
  const r = lint(text);
  if (json) {
    console.log(JSON.stringify({ file: name, ...r }, null, 2));
  } else {
    console.log(`${name}: ${r.words} words, ${r.chars} characters`);
    if (r.findings.length === 0) console.log("  " + r.note);
    for (const f of r.findings) console.log(`  [${f.id}] ${f.message}`);
  }
  return r;
}

let code = 0;
try {
  const inputs = files.length ? files.map((f) => [f, fs.readFileSync(f, "utf8")]) : [["<stdin>", fs.readFileSync(0, "utf8")]];
  for (const [name, text] of inputs) {
    const r = report(name, text);
    if (strict && !r.ok) code = 1;
  }
} catch (err) {
  console.error(err.message);
  code = 2;
}
process.exit(code);
