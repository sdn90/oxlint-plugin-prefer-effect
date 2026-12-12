type RuleMappings = Partial<
  Record<"globals" | "modules" | "methods" | "adapters" | "operations", Record<string, string[]>>
>;
const groups = {
  core: {
    "prefer-clock": {
      globals: {
        "effect/DateTime": ["Date.parse", "Date.UTC", "Intl.DateTimeFormat"],
      },
    },
    "prefer-schedule": {
      globals: {
        "effect/Fiber#interrupt": ["clearTimeout", "clearInterval"],
        "effect/Effect#yieldNow": ["queueMicrotask"],
      },
    },
    "prefer-effect-promises": {
      globals: {
        "effect/Deferred#make": ["Promise.withResolvers"],
        "effect/Effect#succeed": ["Promise.resolve"],
        "effect/Effect#fail": ["Promise.reject"],
        "effect/Effect#tryPromise": ["Promise.try"],
      },
    },
    "prefer-config": { globals: { "effect/Config": ["import.meta.env"] } },
    "prefer-number": {
      globals: {
        "effect/Number#max": ["Math.max"],
        "effect/Number#min": ["Math.min"],
        "effect/Number#sign": ["Math.sign"],
        "effect/Number#parse": ["Number.parseFloat", "parseFloat"],
        "effect/Schema#NumberFromString": ["Number.parseInt", "parseInt"],
      },
    },
    "prefer-effect-schema": {
      operations: {
        "effect/Schema#decodeUnknownSync": ["zod#parse"],
        "effect/Schema#decodeUnknownResult": ["zod#safeParse"],
      },
    },
    "prefer-schema": {
      globals: {
        "effect/Schema#StringFromUriComponent": ["encodeURIComponent", "decodeURIComponent"],
      },
    },
    "prefer-record": {
      globals: {
        "effect/Struct#assign": ["Object.assign"],
        "effect/Array#groupBy": ["Object.groupBy"],
      },
    },
    "prefer-collections": {
      globals: {
        "effect/Array#groupBy": ["Map.groupBy"],
        "effect/MutableHashMap": ["Map"],
        "effect/HashSet": ["Set"],
      },
    },
    "prefer-array": {
      globals: {
        "effect/Array#fromIterable": ["Array.from"],
        "effect/Array": ["Array.of"],
      },
      methods: {
        "effect/Array#contains": ["Array.includes"],
        "effect/Array#flatten": ["Array.flat"],
        "effect/Array#appendAll": ["Array.concat"],
        "effect/Array#get": ["Array.at"],
        "effect/Array#replace": ["Array.with"],
      },
    },
    "prefer-string": {
      globals: { "effect/RegExp#escape": ["RegExp.escape"] },
      methods: {
        "effect/String#isWellFormed": ["String.isWellFormed"],
        "effect/String#toWellFormed": ["String.toWellFormed"],
      },
    },
    "prefer-errors": {
      globals: {
        "effect/Effect#fail": ["throw new Error"],
        "effect/Predicate#isError": ["Error.isError"],
      },
    },
    "prefer-ip-address": {
      modules: {
        "effect/net/NetAddress#ipFromString": ["ipaddr.js#parse", "ip-cidr#isValidAddress"],
        "effect/net/IpInterface#fromString": [
          "ipaddr.js#parseCIDR",
          "ip-cidr#isValidCIDR",
          "cidr-tools#parseCidr",
        ],
      },
    },
    "prefer-config-codecs": {
      modules: {
        "effect/encoding/Json5#parse": ["json5#parse"],
        "effect/encoding/Yaml#parse": ["yaml#parse"],
        "effect/encoding/Yaml#stringify": ["yaml#stringify"],
      },
    },
    "prefer-semver": {
      modules: {
        "effect/SemVer#parse": ["semver#parse"],
        "effect/SemVerRange#matches": ["semver#satisfies"],
        "effect/SemVerRange#minSatisfying": ["semver#minSatisfying"],
        "effect/SemVerRange#maxSatisfying": ["semver#maxSatisfying"],
      },
    },
    "prefer-jose": { modules: { "effect/jose": ["jose"] } },
    "prefer-sql-clients": {
      modules: {
        "@effect/sql-libsql/LibsqlClient#make": ["@libsql/client#createClient"],
        "@effect/sql-pglite/PgliteClient#make": ["@electric-sql/pglite#PGlite"],
      },
    },
    "prefer-sql-pg": { modules: { "@effect/sql-pg": ["pg"] } },
    "restrict-promise-boundaries": {
      adapters: {
        "an explicit runtime or SDK boundary": [
          "Effect.runPromise",
          "Effect.promise",
          "Effect.tryPromise",
        ],
      },
    },
  },
  web: {
    "prefer-performance-clock": {
      globals: { "effect/Clock#monotonicTimeNanos": ["performance.now"] },
    },
    "prefer-timeout": { globals: { "effect/Effect#timeout": ["AbortSignal.timeout"] } },
    "prefer-encoding": {
      globals: {
        "effect/Schema#Uint8ArrayFromBase64": ["Uint8Array.fromBase64"],
        "effect/Schema#Uint8ArrayFromHex": ["Uint8Array.fromHex"],
      },
    },
    "prefer-crypto": {
      globals: {
        "effect/crypto/SecureRandom": ["crypto.getRandomValues"],
        "effect/crypto/Digest": ["crypto.subtle.digest"],
        "effect/crypto/Signature": ["crypto.subtle.sign", "crypto.subtle.verify"],
        "effect/crypto/Cipher": ["crypto.subtle.encrypt", "crypto.subtle.decrypt"],
        "effect/crypto/Kdf": ["crypto.subtle.deriveBits", "crypto.subtle.deriveKey"],
        "effect/crypto/KeyWrap": ["crypto.subtle.unwrapKey", "crypto.subtle.wrapKey"],
        "effect/crypto/KeyFormat": ["crypto.subtle.exportKey", "crypto.subtle.importKey"],
        "effect/crypto": ["crypto.subtle", "crypto.subtle.generateKey"],
      },
    },
    "prefer-http-client": {
      globals: {
        "effect/http/HttpClientRequest": ["Request"],
      },
    },
    "prefer-http-response": {
      globals: {
        "effect/http/HttpServerResponse": [
          "Response",
          "Response.json",
          "Response.redirect",
          "Response.error",
        ],
      },
    },
    "prefer-headers": { globals: { "effect/http/Headers": ["Headers"] } },
    "prefer-url": {
      globals: {
        "effect/http/Url": ["URL", "URL.parse", "URL.canParse"],
        "effect/http/UrlParams": ["URLSearchParams"],
      },
    },
    "prefer-socket": { globals: { "effect/socket/Socket#makeWebSocket": ["WebSocket"] } },
    "prefer-events": {
      globals: {
        "effect/Stream#fromEventListener": ["addEventListener", "removeEventListener"],
        "effect/encoding/Sse": ["EventSource"],
      },
    },
    "prefer-streams": {
      globals: {
        "effect/Stream": ["ReadableStream", "ReadableStream.from"],
        "effect/Sink": ["WritableStream"],
        "effect/Channel": ["TransformStream"],
        "effect/Stream#encodeText": ["TextEncoderStream"],
        "effect/Stream#decodeText": ["TextDecoderStream"],
      },
    },
    "prefer-error-reporting": { globals: { "effect/Effect#logError": ["reportError"] } },
    "prefer-shared-memory": { globals: { "effect/workers/SharedMemory": ["SharedArrayBuffer"] } },
  },
  node: {
    "prefer-node-database": {
      modules: {
        "@effect/sql-mysql2/MysqlClient#make": ["mysql2#createPool"],
        "@effect/sql-sqlite-node/SqliteClient#make": ["node:sqlite#DatabaseSync"],
        "@effect/platform-node/NodeRedis#layer": ["redis#createClient"],
      },
    },
    "prefer-clickhouse": {
      modules: { "@effect/sql-clickhouse/ClickhouseClient": ["@clickhouse/client#createClient"] },
    },
    "prefer-node-process": {
      globals: {
        "effect/Clock#monotonicTimeNanos": ["process.hrtime", "process.hrtime.bigint"],
        "effect/Effect#yieldNow": ["process.nextTick"],
        "effect/Stdio": ["process.stdin", "process.stdout", "process.stderr"],
        "effect/Path": ["process.cwd"],
      },
      modules: {
        "effect/Stdio": ["process#stdin", "process#stdout", "process#stderr"],
        "effect/Clock": ["process#hrtime"],
        "effect/Effect#yieldNow": ["process#nextTick"],
        "effect/Path": ["process#cwd"],
      },
    },
    "prefer-node-timers": {
      globals: {
        "effect/Fiber#interrupt": ["clearImmediate"],
        "effect/Effect#yieldNow": ["setImmediate"],
      },
    },
    "prefer-node-config": {
      globals: {
        "effect/ConfigProvider": ["process.loadEnvFile"],
      },
      modules: {
        "effect/ConfigProvider": ["process#loadEnvFile"],
      },
    },
    "prefer-bytes": { globals: { "effect/Bytes#concat": ["Buffer.concat"] } },
    "prefer-node-clock": {
      modules: { "effect/Clock#monotonicTimeNanos": ["perf_hooks#performance.now"] },
    },
    "prefer-node-address": {
      modules: {
        "effect/net/NetAddress#ipFromString": ["net#isIP"],
        "effect/net/NetAddress#ipv4FromString": ["net#isIPv4"],
        "effect/net/NetAddress#ipv6FromString": ["net#isIPv6"],
      },
    },
    "prefer-dns": {
      modules: {
        "effect/net/Dns#Dns": [
          "lookup",
          "resolve",
          "resolve4",
          "resolve6",
          "resolveCaa",
          "resolveCname",
          "resolveMx",
          "resolveNaptr",
          "resolveNs",
          "resolvePtr",
          "resolveSoa",
          "resolveSrv",
          "resolveTlsa",
          "resolveTxt",
          "reverse",
        ].flatMap((member) => ["dns#" + member, "dns/promises#" + member]),
      },
    },
    "prefer-node-socket": {
      modules: {
        "@effect/platform-node/NodeSocket#makeNet": ["net#connect", "net#createConnection"],
        "@effect/platform-node/NodeSocket#makeTls": ["tls#connect"],
        "@effect/platform-node/NodeSocketServer#make": ["net#createServer"],
        "@effect/platform-node/NodeSocketServer#makeTls": ["tls#createServer"],
        "@effect/platform-node/NodeDatagramSocket#make": ["dgram#createSocket"],
      },
    },
    "prefer-node-workers": { modules: { "effect/workers/Worker": ["worker_threads"] } },
    "prefer-node-terminal": {
      modules: { "effect/Terminal": ["readline", "readline/promises", "tty"] },
    },
    "prefer-node-streams": {
      modules: {
        "effect/Stream": ["stream/consumers"],
        "effect/Stream#decodeText": ["string_decoder"],
      },
    },
    "prefer-node-events": { modules: { "effect/PubSub": ["events"] } },
    "prefer-node-url": {
      modules: { "effect/http/Url": ["url"], "effect/http/UrlParams": ["querystring"] },
    },
    "prefer-testing": { modules: { "effect/testing": ["test", "test/reporters"] } },
    "prefer-node-util": {
      modules: {
        "effect/cli": ["util#parseArgs"],
        "effect/Effect#callback": ["util#promisify"],
        "effect/Effect#runCallback": ["util#callbackify"],
        "effect/Logger": ["util#debuglog"],
        "effect/Inspectable": ["util#inspect"],
        "effect/Equal#equals": ["util#isDeepStrictEqual"],
        "effect/ConfigProvider": ["util#parseEnv"],
        "effect/Predicate#isDate": ["util/types#isDate"],
        "effect/Predicate#isMap": ["util/types#isMap"],
        "effect/Predicate#isSet": ["util/types#isSet"],
        "effect/Predicate#isPromise": ["util/types#isPromise"],
        "effect/Predicate#isRegExp": ["util/types#isRegExp"],
        "effect/Predicate#isUint8Array": ["util/types#isUint8Array"],
      },
    },
  },
  browser: {
    "prefer-browser-http": { globals: { "effect/http/HttpClient": ["XMLHttpRequest"] } },
    "prefer-storage": {
      globals: {
        "effect/persistence/KeyValueStore#layerStorage": ["localStorage", "sessionStorage"],
        "@effect/platform-browser/IndexedDb": ["indexedDB"],
      },
    },
    "prefer-browser-workers": {
      globals: {
        "effect/workers/Worker": ["Worker", "SharedWorker"],
        "effect/workers/WorkerRunner": ["postMessage"],
      },
    },
    "prefer-dom": {
      globals: {
        "effect/http/Cookies": ["document.cookie"],
        "@effect/platform-browser/BrowserStream#fromEventListenerDocument": [
          "document.addEventListener",
          "document.removeEventListener",
        ],
      },
    },
    "prefer-terminal": { globals: { "effect/Terminal": ["prompt"] } },
    "prefer-browser-services": {
      globals: {
        "@effect/platform-browser/Clipboard": ["navigator.clipboard"],
        "@effect/platform-browser/Geolocation": ["navigator.geolocation"],
        "@effect/platform-browser/Permissions": ["navigator.permissions"],
      },
    },
  },
  testing: {
    "prefer-vitest": { modules: { "@effect/vitest#it": ["vitest#it"] } },
  },
  cloudflare: {
    "prefer-cloudflare-tracer": {
      modules: { "@effect/platform-cloudflare/CloudflareTracer": ["cloudflare:workers#tracing"] },
    },
    "restrict-worker-bindings": {
      modules: {
        "effect/Config": ["cloudflare:workers#env"],
        "effect/Context": ["cloudflare:workers#exports"],
      },
    },
    "restrict-worker-sockets": { modules: { "effect/socket/Socket": ["cloudflare:sockets"] } },
  },
} satisfies Record<string, Record<string, RuleMappings>>;

export const operations = new Map<string, string>();
export const globals = new Map<string, string>();
export const methods = new Map<string, string>();
export const modules = new Map<string, string>();
export const adapters = new Map<string, string>();
export const owner = new Map<string, string>();
type Groups = typeof groups;
type Platform = keyof Groups;
type RuleNames = { [P in Platform]: keyof Groups[P] };
export type Catalog = {
  [P in Platform | "strict"]: Record<
    `effect/${RuleNames[P extends Platform ? P : Platform] & string}`,
    "error"
  >;
};
const platforms: Record<string, Record<string, "error">> = {};
const tables = { operations, globals, methods, modules, adapters };
for (const [platform, rules] of Object.entries(groups)) {
  const preset: Record<string, "error"> = {};
  for (const [rule, kinds] of Object.entries(rules)) {
    preset["effect/" + rule] = "error";
    for (const [kind, targets] of Object.entries<Record<string, string[]>>(kinds)) {
      for (const [target, names] of Object.entries(targets)) {
        for (const name of names) {
          if (owner.has(name)) throw new Error("Duplicate mapping for " + name);
          owner.set(name, rule);
          tables[kind as keyof typeof tables].set(name, target);
        }
      }
    }
  }
  platforms[platform] = Object.freeze(preset);
}
const strict = Object.fromEntries(
  Object.values(platforms).flatMap((group) => Object.entries(group)),
);
export const presets = Object.freeze({ ...platforms, strict: Object.freeze(strict) }) as Catalog;
