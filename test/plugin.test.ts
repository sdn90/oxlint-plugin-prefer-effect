import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { createPresets, presets as defaults } from "../src/presets.ts";
import { globals, modules, methods } from "../src/catalog.ts";

const presets = createPresets({ stability: "experimental", packages: "all" });

function lint(
  code: string,
  file = "probe.ts",
  rules: Record<string, unknown> = presets.strict,
  messages = false,
): string[] {
  const dir = mkdtempSync("test/case-");
  try {
    const source = dir + "/" + file;
    writeFileSync(source, code);
    const config = dir + "/oxlint.json";
    writeFileSync(
      config,
      JSON.stringify({ jsPlugins: [{ name: "effect", specifier: "../../src/index.ts" }], rules }),
    );
    const result = spawnSync(
      "node_modules/.bin/oxlint",
      ["-c", config, "--format", "json", source],
      { encoding: "utf8", maxBuffer: 4_000_000 },
    );
    assert.ok([0, 1].includes(result.status ?? -1), result.stderr);
    const diagnostics: { code: string; severity: string; message: string }[] = JSON.parse(
      result.stdout,
    ).diagnostics;
    for (const diagnostic of diagnostics) {
      assert.ok(
        diagnostic.code?.startsWith("effect(") ||
          (diagnostic.severity === "warning" && diagnostic.code),
        JSON.stringify(diagnostic),
      );
    }
    return diagnostics
      .filter((d) => d.code?.startsWith("effect("))
      .map((d) => (messages ? d.message : d.message.split(" is restricted.")[0]!))
      .sort();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
test("native calls and module imports report every catalog key", () => {
  const calls = [...globals.keys()].map((name) => {
    if (name === "throw new Error") return "function fail(){throw new Error()}";
    if (name === "Uint8Array.fromBase64") return 'Uint8Array.fromBase64("Zg==");';
    if (name === "Uint8Array.fromHex") return 'Uint8Array.fromHex("ff");';
    if (/parse(Int|Float)$/u.test(name)) return `${name}("42");`;
    return `${name}();`;
  });
  const instances = [...methods.keys()].map(
    (name) => name.replace(/^Array\./, "[].").replace(/^String\./, '"text".') + "();",
  );
  const imports = [...modules.keys()].map((key, i) => {
    const [name, member] = key.split("#");
    if (key === "json5#parse")
      return 'import {parse as parseJson5} from "json5"; parseJson5(input);';
    if (member?.includes(".")) return `import * as ns${i} from "node:${name}"; ns${i}.${member}();`;
    return member ? `import { ${member} as x${i} } from "${name}";` : `import "${name}";`;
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
 const {lookup} = await import("node:dns")
 new Date()
 `),
    [
      "Effect.tryPromise",
      "crypto.subtle.digest",
      "Effect.promise",
      "Effect.runPromise",
      "Effect.tryPromise",
      "dns#lookup",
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
      },
    ),
    ["Effect.promise"],
  );
});
test("distinguishes annotated collections from service methods", () => {
  assert.deepEqual(
    lint(`
 export function use(records: string[], label:string, job: {map():void}){
   records.includes("x")
   label.isWellFormed()
   job.map()
 }
 `),
    ["Array.includes", "String.isWellFormed"],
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
 export const read=()=>[proc.cwd(),types.isDate(0),Bytes.concat([]),window.navigator.clipboard,window.indexedDB]
 `),
    ["Buffer.concat", "indexedDB", "navigator.clipboard", "process.cwd", "util/types#isDate"],
  );
});

const sample = `import "node:events"; import {env} from "cloudflare:workers"; Promise.resolve(); navigator.clipboard.readText(); Request("/");`;
for (const [platform, expected] of Object.entries({
  core: ["Promise.resolve"],
  web: ["Request"],
  node: ["events"],
  browser: ["navigator.clipboard"],
  cloudflare: ["cloudflare:workers#env"],
}))
  test(platform + " preset isolates its own diagnostics", () =>
    assert.deepEqual(
      lint(sample, "target.ts", presets[platform as keyof typeof presets]),
      expected,
    ),
  );
test("composition and single-rule overrides are independent", () => {
  assert.deepEqual(
    lint(sample, "mixed.ts", {
      ...presets.core,
      ...presets.web,
      ...presets.node,
      "effect/prefer-effect-promises": "off",
    }),
    ["Request", "events"],
  );
  assert.deepEqual(lint(sample, "clock.ts", { "effect/prefer-effect-promises": "error" }), [
    "Promise.resolve",
  ]);
});
test("legacy rule keeps enforcing the whole catalog", () => {
  assert.deepEqual(lint(sample, "legacy.ts", { "effect/effect-native": "error" }), [
    "Promise.resolve",
    "Request",
    "cloudflare:workers#env",
    "events",
    "navigator.clipboard",
  ]);
});

const packageProbe = `
  import {it as testCase, expect} from "vitest";
  import {createClient as connect} from "@clickhouse/client";
  import {createClient as web} from "@clickhouse/client-web";
  import {tracing, WorkflowEntrypoint} from "cloudflare:workers";
  import type {D1Database} from "@cloudflare/workers-types";
  fetch("/");
  Promise.resolve();
`;
test("default recommendations are stable and installed", () => {
  assert.deepEqual(lint(packageProbe, "stable.ts", defaults.strict), ["Promise.resolve"]);
});
test("unstable drivers and experimental Cloudflare tracing stay independent", () => {
  const unstable = createPresets({ stability: "unstable", packages: "all" });
  assert.deepEqual(lint(packageProbe, "unstable.ts", unstable.strict), [
    "@clickhouse/client#createClient",
    "Promise.resolve",
    "vitest#it",
  ]);
  assert.deepEqual(lint(packageProbe, "experimental.ts", presets.strict), [
    "@clickhouse/client#createClient",
    "Promise.resolve",
    "cloudflare:workers#tracing",
    "vitest#it",
  ]);
});
test("package filters keep core, with exclusions overriding module inclusions", () => {
  const scoped = createPresets({
    packages: ["@effect/vitest"],
    include: ["@effect/vitest", "effect/http", "@effect/sql-clickhouse"],
    exclude: ["effect/http/HttpClient"],
  });
  assert.deepEqual(lint(packageProbe + 'new Request("/");', "scope.ts", scoped.strict), [
    "Promise.resolve",
    "Request",
    "vitest#it",
  ]);
});
test("installed packages resolve from the consumer", () => {
  const cwd = mkdtempSync(join(tmpdir(), "consumer-"));
  try {
    const missing = createPresets({ cwd, stability: "experimental" });
    assert.deepEqual(lint(packageProbe, "missing.ts", missing.strict), []);
    const installed = createPresets({ stability: "unstable" });
    assert.deepEqual(lint(packageProbe, "installed.ts", installed.testing), ["vitest#it"]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("Node networking distinguishes clients, servers, IP parsing and unrelated exports", () => {
  const code = `
    import net, { type Socket, isIPv4 as isV4 } from "node:net";
    import {createSecureContext} from "node:tls";
    import * as tls from "tls";
    export { createServer as listen } from "node:net";
    net.isIP("bad");
    net["isIPv6"]("::1");
    net.connect(80);
    tls.createServer({});
    net.getDefaultAutoSelectFamily();
    function local(net) {return net.isIP("x")}
  `;
  const rules = createPresets({ stability: "unstable", packages: "all" }).node;
  assert.deepEqual(lint(code, "net.ts", rules), [
    "net#connect",
    "net#createServer",
    "net#isIP",
    "net#isIPv4",
    "net#isIPv6",
    "tls#createServer",
  ]);
  assert.deepEqual(
    lint(code, "net.ts", createPresets({ stability: "unstable", packages: [] }).node),
    ["net#isIP", "net#isIPv4", "net#isIPv6"],
  );
  assert.deepEqual(lint(code, "net.ts", defaults.node), []);
});
test("CommonJS and dynamic imports check only the selected networking member", () => {
  const code = `
    const net = require("node:net");
    const {isIPv6: check} = require("net");
    const {isIPv4: v4} = net;
    const dns = await import("node:dns");
    net.isIP("localhost");
    dns.promises.lookup("localhost");
    require("node:tls").connect({});
    (await import("node:dgram")).createSocket("udp4");
    require("node:dns").getServers();
    import("node:net");
    function fake(require) {const net=require("net"); return net.connect()}
  `;
  assert.deepEqual(lint(code), [
    "dgram#createSocket",
    "dns/promises#lookup",
    "net#isIP",
    "net#isIPv4",
    "net#isIPv6",
    "tls#connect",
  ]);
  assert.deepEqual(
    lint(code, "unstable.ts", createPresets({ stability: "unstable", packages: "all" }).strict),
    ["net#isIP", "net#isIPv4", "net#isIPv6", "tls#connect"],
  );
});
test("third-party rules leave unverified operations and similarly named packages alone", () => {
  const code = `
    import ipaddr from "ipaddr.js";
    import { parse as parseYaml, parseDocument } from "yaml";
    import { parse as other } from "yaml-extra";
    import * as JSON5 from "json5";
    import * as versions from "semver";
    versions.satisfies("1.2.3","^1");
    versions.coerce("v1");
    ipaddr.parseCIDR("192.168.1.42/24");
    ipaddr.subnetMatch();
    JSON5.stringify({});
    JSON5.parse("{}");
  `;
  assert.deepEqual(lint(code), [
    "ipaddr.js#parseCIDR",
    "json5#parse",
    "semver#satisfies",
    "yaml#parse",
  ]);
  assert.deepEqual(
    lint(
      code,
      "excluded.ts",
      createPresets({
        stability: "unstable",
        exclude: ["effect/encoding", "effect/net", "effect/SemVerRange"],
      }).strict,
    ),
    [],
  );
});

test("CIDR helpers preserve host bits and database drivers respect package selection", () => {
  const code = `
    import IPCIDR from "ip-cidr";
    import {parseCidr, mergeCidr} from "cidr-tools";
    import {DatabaseSync} from "node:sqlite";
    import {DatabaseSync as other} from "sqlite";
    import {createClient, RedisClientType} from "redis";
    import {createPool, escape} from "mysql2";
    IPCIDR.isValidCIDR("192.168.1.42/24");
  `;
  assert.deepEqual(lint(code), [
    "cidr-tools#parseCidr",
    "ip-cidr#isValidCIDR",
    "mysql2#createPool",
    "node:sqlite#DatabaseSync",
    "redis#createClient",
  ]);
  const scoped = createPresets({
    stability: "unstable",
    packages: ["@effect/sql-mysql2"],
    exclude: ["effect/net"],
  });
  assert.deepEqual(lint(code, "scoped.ts", scoped.strict), ["mysql2#createPool"]);
});

test("the migration advice identifies the right service and preserves IPv6 scope caveats", () => {
  const messages = lint(
    `import { isIP, createServer, createConnection } from "node:net";
    import { lookup } from "node:dns";
    import ipaddr from "ipaddr.js";
    ipaddr.parseCIDR("192.168.1.42/24");`,
    "probe.ts",
    presets.strict,
    true,
  );
  assert.equal(messages.length, 5);
  const output = messages.join("\n");
  assert.match(output, /net#isIP .*NetAddress\.ipFromString .*Scoped IPv6/u);
  assert.match(output, /net#createServer .*NodeSocketServer\.make /u);
  assert.match(output, /net#createConnection .*NodeSocket\.makeNet /u);
  assert.match(output, /dns#lookup .*Dns\.Dns .*experimental/u);
  assert.match(output, /parseCIDR .*IpInterface\.fromString .*host bits/u);
});

test("server factories and performance instrumentation stay available to Effect adapters", () => {
  const code = `
    import { createServer } from "node:http";
    import * as https from "node:https";
    import { createSecureServer } from "node:http2";
    import { monitorEventLoopDelay, performance } from "node:perf_hooks";
    import { NodeHttpServer } from "@effect/platform-node";
    export const live = NodeHttpServer.layer(createServer, {port:3000});
    https.createServer({});
    createSecureServer({});
    monitorEventLoopDelay();
    performance.mark("ready");
  `;
  assert.deepEqual(lint(code), []);
  assert.deepEqual(lint(code + "performance.now()"), ["perf_hooks#performance.now"]);
  assert.deepEqual(lint('import {get} from "node:http"; import {request} from "node:https";'), []);
});

test("binary strings and unknown decoder contracts get no UTF-8 or strict decoding advice", () => {
  assert.deepEqual(
    lint(`
    btoa("é");
    atob("/w==");
    const decode = Uint8Array.fromBase64;
    Uint8Array.fromBase64("Zm8");
    Uint8Array.fromBase64("aGVs bG8=");
    Uint8Array.fromBase64("Zg==", options);
    Uint8Array.fromBase64(input);
    Uint8Array.fromBase64("-_8=", {alphabet:"base64url"});
    Uint8Array.fromHex("0");
    Uint8Array.fromHex(hex);
    function local(Uint8Array) {return Uint8Array.fromHex("ff")}
  `),
    [],
  );
  assert.deepEqual(lint('Uint8Array.fromBase64("Zg=="); Uint8Array.fromHex("00ff");'), [
    "Uint8Array.fromBase64",
    "Uint8Array.fromHex",
  ]);
});

test("the root plugin exposes the same stable default as the presets entry point", async () => {
  const { default: plugin, presets: root } = await import("../src/index.ts");
  assert.deepEqual(root, defaults);
  assert.deepEqual(plugin.configs.strict!.rules, defaults.strict);
});

test("custom JSON behavior and partial or non-decimal numeric parsing stay silent", () => {
  assert.deepEqual(
    lint(`
    import { parse as read } from "json5";
    import J from "json5";
    read(input, revive);
    J.parse(input, revive);
    JSON.parse(text, revive);
    JSON.stringify(object,null,2);
    Number.parseInt("ff",16);
    parseInt("12px",10);
    parseInt(input,10);
    parseFloat("2.4rem");
    const parser = JSON.parse;
    JSON.parse(...args);
  `),
    [],
  );
  assert.deepEqual(
    lint(`
    import {parse as read} from "json5";
    read(input);
    JSON.parse(input);
    JSON.stringify(value);
    parseInt("42",10);
    parseFloat("3.14");
  `),
    ["json5#parse", "parseFloat", "parseInt"],
  );
});

test("Zod diagnostics identify the decoder, shape, import and changed error contract", () => {
  const code = `
    import {z as v} from "zod";
    import * as validation from "zod/v4";
    import {boolean as bool} from "zod";
    const user=v.object({id:v.string(), active:bool(), scores:v.array(v.number())});
    user.safeParse(data);
    validation.string().parse(raw);
    bool().parse(input);
  `;
  const messages = lint(code, "schema.ts", defaults.core, true);
  assert.equal(messages.length, 3);
  const output = messages.join("\n");
  assert.match(
    output,
    /Schema\.decodeUnknownSync.*import \* as Schema from "effect\/Schema".*Schema\.String.*SchemaError/u,
  );
  assert.match(output, /Schema\.decodeUnknownSync\(Schema\.Boolean\)\(input\)/u);
  assert.match(output, /Schema\.decodeUnknownResult.*Schema\.Struct.*Result/u);
  assert.deepEqual(lint(code, "schema.ts", createPresets({ exclude: ["effect/Schema"] }).core), []);
  assert.deepEqual(
    lint(code, "schema.ts", createPresets({ exclude: ["effect/Schema#decodeUnknownSync"] }).core),
    ["zod#safeParse"],
  );
});
test("Zod schemas shared with SDKs, exports, custom behavior and lookalikes stay silent", () => {
  assert.deepEqual(
    lint(`
    import z from "zod";
    import {z as fake} from "zodish";
    import type {ZodType} from "zod";
    const shared=z.object({id:z.string()});
    sdk.register({schema:shared});
    shared.parse(payload);
    export const exported=z.string();
    exported.parse(payload);
    const other=z.string();
    export {other};
    other.safeParse(payload);
    const typed: ZodType=z.boolean();
    typed.parse(payload);
    z.string().trim().parse(payload);
    z.coerce.number().parse(payload);
    z.object({name:z.string().min(1)}).safeParse(payload);
    z.object({...fields}).parse(payload);
    z.object({name:custom()}).parse(payload);
    z.string().parse(payload,options);
    z.boolean().parseAsync(payload);
    z.string().parse(...args);
    fake.string().parse(payload);
    function run(z) { return z.string().parse(payload); }
  `),
    [],
  );
});
test("Node and browser guidance identifies exact imports", () => {
  const messages = lint(
    'import {connect} from "node:net"; new Request("/"); performance.now();',
    "probe.ts",
    presets.strict,
    true,
  ).join("\n");
  assert.match(
    messages,
    /NodeSocket\.makeNet.*import \* as NodeSocket from "@effect\/platform-node\/NodeSocket"/u,
  );
  assert.match(
    messages,
    /Request .*import \* as HttpClientRequest from "effect\/http\/HttpClientRequest"/u,
  );
  assert.match(messages, /Clock\.monotonicTimeNanos.*import \* as Clock from "effect\/Clock"/u);
});

test("Zod-specific errors and escaped results stay at their SDK boundary", () => {
  const header = 'import * as z from "zod/v4"; const body=z.object({grant_type:z.string()});';
  assert.deepEqual(
    lint(
      header +
        `
    const result=body.safeParse(payload);
    if(!result.success) throw invalidRequest(result.error.message);
    export const parse = (x) => z.string().safeParse(x);
    try { z.number().parse(input) } catch(error) { handle(error.issues) }
    sdk.validate(z.string().safeParse(input));
 `,
    ),
    [],
  );
  assert.deepEqual(
    lint(
      header +
        `
    const result=body.safeParse(payload);
    if(result.success) consume(result.data);
 `,
    ),
    ["zod#safeParse"],
  );
});

test("Effect TSGo owns native diagnostics even with all plugin targets enabled", () => {
  const source = `
    import "node:fs/promises";
    import "node:fs";
    import "path";
    import "node:console";
    import "node:crypto";
    import "node:timers/promises";
    import "node:child_process";
    import "node:stream/web";
    import { get } from "node:http";
    import { request } from "node:https";
    import { env } from "node:process";
    import { Effect } from "effect";
    export const job = Effect.gen(function*(){
      new Promise(resolve => resolve(1));
      Promise.all([]); Promise.allSettled([]); Promise.any([]); Promise.race([]);
      console.log(Date.now(), new Date(), Math.random(), process.env.HOME, crypto.randomUUID());
      setTimeout(task, 1); setInterval(task, 2); fetch("/");
      JSON.parse("{}"); JSON.stringify({});
      Object.keys({}); Object.hasOwn({}, "id"); Array.isArray([]); [1].map(String); "hi".trim();
    });
  `;
  assert.deepEqual(lint(source), []);
  assert.deepEqual(lint(source, "legacy.ts", { "effect/effect-native": "error" }), []);
});
