import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { presets } from "../src/presets.ts";

const [archive] = JSON.parse(
  execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { encoding: "utf8" }),
);
assert.equal(archive.name, "oxlint-plugin-prefer-effect");
const expected = [
  "package.json",
  "LICENSE",
  "README.md",
  "CHANGELOG.md",
  "docs/coverage.md",
  "docs/rules.md",
  ...["index", "catalog", "presets", "policy", "targets", "zod"].flatMap((name) => [
    `dist/${name}.js`,
    `dist/${name}.d.ts`,
  ]),
];
assert.deepEqual(archive.files.map((file: { path: string }) => file.path).sort(), expected.sort());
const output = execFileSync(
  process.execPath,
  [
    "--no-strip-types",
    "--input-type=module",
    "-e",
    `
  import plugin from "oxlint-plugin-prefer-effect";
  import { presets } from "oxlint-plugin-prefer-effect/presets";
  console.log(JSON.stringify({ rules: Object.keys(plugin.rules), presets }));
`,
  ],
  { encoding: "utf8" },
);
const compiled = JSON.parse(output);
assert.deepEqual(compiled.presets, presets);
for (const rule of Object.keys(presets.strict))
  assert.ok(compiled.rules.includes(rule.slice("effect/".length)), rule);
console.log(archive.filename, archive.files.length, "files");
