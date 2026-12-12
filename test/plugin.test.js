import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { globals, modules, methods, presets } from "../catalog.js";

function lint(code, file = "probe.ts", rules = presets.strict) {
  const dir = mkdtempSync("test/case-");
  try {
    const source = dir + "/" + file;
    writeFileSync(source, code);
    const config = dir + "/oxlint.json";
    writeFileSync(
      config,
      JSON.stringify({ jsPlugins: [{ name: "effect", specifier: "../../index.js" }], rules }),
    );
    const result = spawnSync(
      "node_modules/.bin/oxlint",
      ["-c", config, "--format", "json", source],
      { encoding: "utf8", maxBuffer: 4_000_000 },
    );
    assert.ok([0, 1].includes(result.status), result.stderr);
    const diagnostics = JSON.parse(result.stdout).diagnostics;
    for (const diagnostic of diagnostics) {
      assert.ok(
        diagnostic.code?.startsWith("effect(") ||
          (diagnostic.severity === "warning" && diagnostic.code),
        JSON.stringify(diagnostic),
      );
    }
    return diagnostics
      .filter((d) => d.code?.startsWith("effect("))
      .map((d) => d.message.split(" is restricted.")[0])
      .sort();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
test("native calls and module imports report every catalog key", () => {
  const calls = [...globals.keys()].map((name) =>
    name === "throw new Error" ? "function fail(){throw new Error()}" : `${name}();`,
  );
  const instances = [...methods.keys()].map(
    (name) => name.replace(/^Array\./, "[].").replace(/^String\./, '"text".') + "();",
  );
  const imports = [...modules.keys()].map((key) => {
    const [name, member] = key.split("#");
    if (name.startsWith("cloudflare:"))
      return member ? `import {${member} as cf${member}} from "${name}";` : `import "${name}";`;
    return member
      ? `import { ${member} as x${member}${name.replaceAll("/", "")} } from "node:${name}";`
      : `import "${name}";`;
  });
  assert.deepEqual(
    lint([...calls, ...imports, ...instances].join("\n")),
    [...globals.keys(), ...modules.keys(), ...methods.keys()].sort(),
  );
});
test("resolves host globals, computed access, aliases, destructuring, imports and exports", () => {
  assert.deepEqual(
    lint(`
 import { Effect as Fx } from "effect"
 import * as Lib from "effect"
 import {tryPromise as wrap} from "effect/Effect"
 export {readFile} from "node:fs"
 export * from "node:path"
 const { now: time } = Date
 const { tryPromise } = Fx
 window["fetch"]("")
 self.setTimeout()
 globalThis.crypto?.subtle.digest()
 Fx["promise"]()
 Lib.Effect.runPromise()
 wrap()
 require("node:timers/promises")
 import("node:dns")
 new Date()
 `),
    [
      "Date.now",
      "Effect.tryPromise",
      "fetch",
      "setTimeout",
      "crypto.subtle.digest",
      "Effect.promise",
      "Effect.runPromise",
      "Effect.tryPromise",
      "timers/promises",
      "dns",
      "Date",
      "fs",
      "path",
    ].sort(),
  );
});
test("respects lexical scope, type imports and unrelated properties", () => {
  assert.deepEqual(
    lint(`
 import type {Stats} from "node:fs"
 export type {Buffer} from "node:buffer"
 import {Effect, Clock} from "effect"
 export const run = (fetch, Date, process, require, Error, window) => {
  fetch(); Date.now(); require("fs"); window.fetch(); process.env.KEY
  if (Clock.currentTimeMillis) throw new Error()
  return Effect.succeed({fetch:1})
 }
 export type Created = Date
 export const read = (client) => client.fetch()
 `),
    [],
  );
});
test("file overrides allow only the named adapters", () => {
  assert.deepEqual(
    lint(
      'import {Effect} from "effect"; fetch(""); Effect.tryPromise(); Effect.promise(); Date.now()',
      "adapter.ts",
      {
        ...presets.core,
        ...presets.web,
        "effect/restrict-promise-boundaries": ["error", { allow: ["Effect.tryPromise"] }],
        "effect/prefer-http-client": ["error", { allow: ["fetch"] }],
      },
    ),
    ["Date.now", "Effect.promise"],
  );
});
test("distinguishes annotated collections from service methods", () => {
  assert.deepEqual(
    lint(`
 export function use(records: string[], label:string, job: {map():void}){
   records.map(x=>x)
   label.trim()
   job.map()
 }
 `),
    ["Array.map", "String.trim"],
  );
});
test("recognizes Node namespace aliases, type-only specifiers and Web APIs", () => {
  assert.deepEqual(
    lint(`
 import {type Stats} from "node:fs"
 import * as proc from "node:process"
 import {types as predicates} from "node:util"
 import * as types from "node:util/types"
 import {Buffer as Bytes} from "node:buffer"
 export const read=()=>[proc.env.VALUE,types.isDate(0),Bytes.concat([]),window.navigator.clipboard,window.indexedDB]
 `),
    ["Buffer.concat", "indexedDB", "navigator.clipboard", "process.env", "util/types#isDate"],
  );
});

const sample = `import "node:fs"; import {env} from "cloudflare:workers"; Date.now(); navigator.clipboard.readText(); fetch("/");`;
for (const [platform, expected] of Object.entries({
  core: ["Date.now"],
  web: ["fetch"],
  node: ["fs"],
  browser: ["navigator.clipboard"],
  cloudflare: ["cloudflare:workers#env"],
}))
  test(platform + " preset isolates its own diagnostics", () =>
    assert.deepEqual(lint(sample, "target.ts", presets[platform]), expected),
  );
test("composition and single-rule overrides are independent", () => {
  assert.deepEqual(
    lint(sample, "mixed.ts", {
      ...presets.core,
      ...presets.web,
      ...presets.node,
      "effect/prefer-clock": "off",
    }),
    ["fetch", "fs"],
  );
  assert.deepEqual(lint(sample, "clock.ts", { "effect/prefer-clock": "error" }), ["Date.now"]);
});
test("legacy rule keeps enforcing the whole catalog", () => {
  assert.deepEqual(lint(sample, "legacy.ts", { "effect/effect-native": "error" }), [
    "Date.now",
    "cloudflare:workers#env",
    "fetch",
    "fs",
    "navigator.clipboard",
  ]);
});
