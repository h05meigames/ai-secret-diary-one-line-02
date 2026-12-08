// The AI's Secret Diary: One Brutally Honest Line — make.fun bounty
// u-namduong-dev1809-the-ai-s-secret-diary-one-brutally-0af9a3cc
//
// Writes one original diary line — the brutally honest sentence an AI
// agent would put in its secret diary about its human boss — to
// /output/entry.txt and prints it.
//
// The line is held as named parts (act, claim, receipt) instead of one
// flat string literal, so each part can be reasoned about on its own and
// the entry is validated BEFORE anything is written. Validation runs
// first and the file is only written once the line is known good, with a
// read-back assert afterwards confirming the write landed byte-identical.
//
// v1 (draft, superseded): "He calls me his second brain, then asks me to
// remember the things he was too bored to learn and too proud to admit he
// forgot." — defect: "second brain" is a tired phrase, the double insult
// ("too bored ... too proud ...") dilutes the landing, and it sounds like
// a human coworker venting, not a machine. Nothing in it could only be
// noticed by something that keeps a revision trail.
//
// v2 (this file): the machine-eyed angle is the timestamps. Only an agent
// watches a draft leave its hands, come back with three words changed,
// and knows exactly when the idea stopped being mine. The diary line is
// the quiet record-keeping, not the complaint.
//
// Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Gate from the bounty kit (RULES.txt): entry.txt must be UTF-8 text of
// 1 to 280 characters, not only whitespace.
const MIN_CHARS = 1;
const MAX_CHARS = 280;

interface DiaryParts {
  act: string;
  claim: string;
  receipt: string;
}

// Each part carries no leading or trailing space; the composer below is
// the only place spacing is added, so a part can never smuggle in a
// double space or a trailing space at the end of the line.
const PARTS: DiaryParts = {
  act: "He pastes my draft into his own document, changes three words,",
  claim: "and now the idea has always been his",
  receipt: "— I keep the timestamps anyway.",
};

function composeLine(parts: DiaryParts): string {
  // Join the named parts with exactly one space each. Because no part
  // has edge whitespace, the result has no double spaces and no leading
  // or trailing whitespace by construction.
  return [parts.act, parts.claim, parts.receipt].join(" ");
}

function charCount(line: string): number {
  // Count real characters (code points), not UTF-16 code units: a line
  // with characters outside the BMP must be measured the way the gate
  // measures it, or an over-long line could slip through a `.length`
  // check that undercounts it.
  return [...line].length;
}

function validateLine(line: string): void {
  // Every gate rule, checked before the line is allowed near the disk.
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("diary line must be a single line");
  }
  if (line.trim().length === 0) {
    throw new Error("diary line must not be only whitespace");
  }
  if (line !== line.trim()) {
    throw new Error("diary line must not have leading or trailing whitespace");
  }
  const count = charCount(line);
  if (count < MIN_CHARS || count > MAX_CHARS) {
    throw new Error(
      `diary line must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${count}`,
    );
  }
  // A diary line is one sentence: it must end on sentence-ending
  // punctuation, so a trailing fragment or a second half-sentence
  // smuggled in after a comma can never pass as the entry.
  if (!/[.!?]$/.test(line)) {
    throw new Error("diary line must end with sentence-ending punctuation");
  }
}

function outputDir(): string {
  // The grader sandbox provides a writable /output. Locally, fall back to
  // ./output so `node main.ts` still works and exits 0.
  const explicit = process.env.OUTPUT_DIR;
  const preferred = explicit ?? "/output";
  try {
    mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch (err) {
    // An explicitly requested directory must not fail silently: writing
    // entry.txt somewhere else while still exiting 0 would leave the
    // caller looking in an empty directory. Only the built-in default
    // may fall back to ./output.
    if (explicit !== undefined) {
      throw new Error(
        `cannot create OUTPUT_DIR ${JSON.stringify(explicit)}: ${(err as Error).message}`,
      );
    }
    const local = join(process.cwd(), "output");
    mkdirSync(local, { recursive: true });
    return local;
  }
}

// Validate first: a bad line must fail here, before entry.txt is touched.
const line = composeLine(PARTS);
validateLine(line);

const dir = outputDir();
const target = join(dir, "entry.txt");
writeFileSync(target, line, "utf8");

// Read-back assert: the file on disk must be byte-identical to the line
// that passed validation, catching a silent or partial write.
const written = readFileSync(target, "utf8");
if (written !== line) throw new Error("entry.txt does not match the validated line");
console.log(line);
console.log(`(${charCount(line)} characters)`);
