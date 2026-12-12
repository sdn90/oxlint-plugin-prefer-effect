import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const [archive] = JSON.parse(
  execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { encoding: "utf8" }),
);
assert.equal(archive.name, "oxlint-plugin-prefer-effect");
const expected = [
  "package.json",
  "LICENSE",
  "README.md",
  "CHANGELOG.md",
  "coverage.md",
  "index.js",
  "catalog.js",
  "presets.js",
  "presets.d.ts",
  "policy.js",
  "targets.js",
  "zod.js",
];
assert.deepEqual(archive.files.map((file) => file.path).sort(), expected.sort());
console.log(archive.filename, archive.files.length, "files");
