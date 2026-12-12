import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import plugin from "../src/index.ts";
import { examples } from "../scripts/rule-examples.ts";

test("every rule links to a documented example that triggers its own diagnostic", () => {
  const guide = readFileSync("docs/rules.md", "utf8");
  const dir = mkdtempSync(join(tmpdir(), "effect-rules-"));
  try {
    const overrides = Object.entries(examples).map(([name, [source]]) => {
      const id = name.slice(7);
      assert.ok(guide.includes("### " + id + "\n\n`" + name + "`"));
      assert.ok(guide.includes("```ts\n" + source + "\n```"));
      assert.ok(plugin.rules[id]?.meta?.docs?.url?.endsWith("docs/rules.md#" + id), id);
      const file = id + ".ts";
      writeFileSync(join(dir, file), source);
      return { files: [file], rules: { [name]: "error" } };
    });
    const config = join(dir, "lint.json");
    writeFileSync(
      config,
      JSON.stringify({
        categories: { correctness: "off" },
        jsPlugins: [{ name: "effect", specifier: resolve("src/index.ts") }],
        overrides,
      }),
    );
    const run = spawnSync(resolve("node_modules/.bin/oxlint"), ["-c", config, "-f", "json", "."], {
      cwd: dir,
      encoding: "utf8",
    });
    assert.equal(run.status, 1, run.stderr);
    const diagnostics: { filename: string; code: string }[] = JSON.parse(run.stdout).diagnostics;
    assert.deepEqual(
      diagnostics.map((d) => d.filename + " " + d.code).sort(),
      Object.keys(plugin.rules)
        .map((id) => id + ".ts effect(" + id + ")")
        .sort(),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
