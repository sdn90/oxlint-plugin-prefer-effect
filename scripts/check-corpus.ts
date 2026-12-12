import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "prefer-effect-"));
try {
  const sources: string[] = [];
  const roots = [
    "node_modules/effect/src",
    "node_modules/@effect/platform-node/src",
    "node_modules/@effect/platform-browser/src",
    ...process.argv.slice(2),
  ];
  for (const root of roots) {
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.(?:js|ts|tsx)$/u.test(file) && !file.endsWith(".d.ts"),
    );
    assert.ok(files.length, root);
    for (const file of files) {
      copyFileSync(join(root, file), join(dir, sources.length + file.slice(file.lastIndexOf("."))));
      sources.push(join(root, file));
    }
    console.log(root, files.length);
  }
  const rules = Object.fromEntries(
    ["prefer-effect-schema", "prefer-node-address", "prefer-node-clock", "prefer-encoding"].map(
      (rule) => ["effect/" + rule, "error"],
    ),
  );
  const config = join(dir, "lint.json");
  writeFileSync(
    config,
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [{ name: "effect", specifier: resolve("src/index.ts") }],
      rules,
    }),
  );
  const result = spawnSync(
    resolve("node_modules/.bin/oxlint"),
    ["-c", config, "--format", "json", "."],
    { cwd: dir, encoding: "utf8", maxBuffer: 8000000 },
  );
  assert.ok([0, 1].includes(result.status ?? -1), result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.number_of_files, sources.length);
  for (const d of output.diagnostics)
    console.log(sources[parseInt(d.filename, 10)], d.labels[0]?.span.line, d.message);
  assert.equal(output.diagnostics.length, 0);
  console.log("Checked", sources.length, "files with", Object.keys(rules).length, "rules");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
