const groups = {
  core: {
    "prefer-clock": {
      globals: {
        "effect/Clock#currentTimeMillis": ["Date.now"],
        "effect/DateTime": ["Date", "Date.parse", "Date.UTC", "Intl.DateTimeFormat"],
      },
    },
    "prefer-schedule": {
      globals: {
        "effect/Effect#sleep": ["setTimeout"],
        "effect/Schedule#spaced": ["setInterval"],
        "effect/Fiber#interrupt": ["clearTimeout", "clearInterval"],
        "effect/Effect#yieldNow": ["queueMicrotask"],
      },
    },
    "prefer-effect-promises": {
      globals: {
        "effect/Effect#callback": ["Promise"],
        "effect/Deferred#make": ["Promise.withResolvers"],
        "effect/Effect#all": ["Promise.all", "Promise.allSettled"],
        "effect/Effect#raceAllFirst": ["Promise.race"],
        "effect/Effect#raceAll": ["Promise.any"],
        "effect/Effect#succeed": ["Promise.resolve"],
        "effect/Effect#fail": ["Promise.reject"],
        "effect/Effect#tryPromise": ["Promise.try"],
      },
    },
    "prefer-logging": {
      globals: {
        "effect/Effect#log": ["console.log"],
        "effect/Effect#logDebug": ["console.debug"],
        "effect/Effect#logInfo": ["console.info"],
        "effect/Effect#logWarning": ["console.warn"],
        "effect/Effect#logError": ["console.error"],
        "effect/Console": [
          "console.assert",
          "console.clear",
          "console.count",
          "console.countReset",
          "console.dir",
          "console.dirxml",
          "console.group",
          "console.groupEnd",
          "console.groupCollapsed",
          "console.table",
          "console.time",
          "console.timeEnd",
          "console.timeLog",
          "console.trace",
        ],
      },
    },
    "prefer-config": { globals: { "effect/Config": ["import.meta.env"] } },
    "prefer-random": { globals: { "effect/Random#next": ["Math.random"] } },
    "prefer-number": {
      globals: {
        "effect/Number#max": ["Math.max"],
        "effect/Number#min": ["Math.min"],
        "effect/Number#sign": ["Math.sign"],
        "effect/Number#parse": ["Number.parseFloat", "parseFloat"],
        "effect/Schema#NumberFromString": ["Number.parseInt", "parseInt"],
      },
    },
    "prefer-schema": {
      globals: {
        "effect/Schema#fromJsonString": ["JSON.parse", "JSON.stringify"],
        "effect/Schema#StringFromUriComponent": ["encodeURIComponent", "decodeURIComponent"],
      },
    },
    "prefer-record": {
      globals: {
        "effect/Record#keys": ["Object.keys"],
        "effect/Record#values": ["Object.values"],
        "effect/Record#toEntries": ["Object.entries"],
        "effect/Record#fromEntries": ["Object.fromEntries"],
        "effect/Record#has": ["Object.hasOwn"],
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
        "effect/Array#isArray": ["Array.isArray"],
      },
      methods: {
        "effect/Array#map": ["Array.map"],
        "effect/Array#filter": ["Array.filter"],
        "effect/Array#flatMap": ["Array.flatMap"],
        "effect/Array#forEach": ["Array.forEach"],
        "effect/Array#every": ["Array.every"],
        "effect/Array#some": ["Array.some"],
        "effect/Array#reduce": ["Array.reduce"],
        "effect/Array#reduceRight": ["Array.reduceRight"],
        "effect/Array#join": ["Array.join"],
        "effect/Array#findLast": ["Array.findLast"],
        "effect/Array#findLastIndex": ["Array.findLastIndex"],
        "effect/Array#findFirst": ["Array.find"],
        "effect/Array#findFirstIndex": ["Array.findIndex"],
        "effect/Array#contains": ["Array.includes"],
        "effect/Array#reverse": ["Array.toReversed"],
        "effect/Array#sort": ["Array.toSorted"],
        "effect/Array#flatten": ["Array.flat"],
        "effect/Array#appendAll": ["Array.concat"],
        "effect/Array#get": ["Array.at"],
        "effect/Array#replace": ["Array.with"],
      },
    },
    "prefer-string": {
      globals: { "effect/RegExp#escape": ["RegExp.escape"] },
      methods: {
        "effect/String#at": ["String.at"],
        "effect/String#charAt": ["String.charAt"],
        "effect/String#charCodeAt": ["String.charCodeAt"],
        "effect/String#codePointAt": ["String.codePointAt"],
        "effect/String#concat": ["String.concat"],
        "effect/String#endsWith": ["String.endsWith"],
        "effect/String#includes": ["String.includes"],
        "effect/String#indexOf": ["String.indexOf"],
        "effect/String#isWellFormed": ["String.isWellFormed"],
        "effect/String#lastIndexOf": ["String.lastIndexOf"],
        "effect/String#localeCompare": ["String.localeCompare"],
        "effect/String#match": ["String.match"],
        "effect/String#matchAll": ["String.matchAll"],
        "effect/String#normalize": ["String.normalize"],
        "effect/String#padEnd": ["String.padEnd"],
        "effect/String#padStart": ["String.padStart"],
        "effect/String#repeat": ["String.repeat"],
        "effect/String#replace": ["String.replace"],
        "effect/String#replaceAll": ["String.replaceAll"],
        "effect/String#search": ["String.search"],
        "effect/String#slice": ["String.slice"],
        "effect/String#split": ["String.split"],
        "effect/String#startsWith": ["String.startsWith"],
        "effect/String#substring": ["String.substring"],
        "effect/String#toLocaleLowerCase": ["String.toLocaleLowerCase"],
        "effect/String#toLocaleUpperCase": ["String.toLocaleUpperCase"],
        "effect/String#toLowerCase": ["String.toLowerCase"],
        "effect/String#toUpperCase": ["String.toUpperCase"],
        "effect/String#toWellFormed": ["String.toWellFormed"],
        "effect/String#trim": ["String.trim"],
        "effect/String#trimEnd": ["String.trimEnd"],
        "effect/String#trimStart": ["String.trimStart"],
      },
    },
    "prefer-errors": {
      globals: {
        "effect/Effect#fail": ["throw new Error"],
        "effect/Predicate#isError": ["Error.isError"],
      },
    },
    "prefer-jose": { modules: { "effect/jose": ["jose"] } },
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
        "effect/encoding/Base64#encode": ["btoa"],
        "effect/encoding/Base64#decode": ["atob"],
        "effect/Schema#Uint8ArrayFromBase64": ["Uint8Array.fromBase64"],
        "effect/Schema#Uint8ArrayFromHex": ["Uint8Array.fromHex"],
      },
    },
    "prefer-crypto": {
      globals: {
        "effect/crypto/SecureRandom": ["crypto.randomUUID", "crypto.getRandomValues"],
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
        "effect/http/HttpClient": ["fetch"],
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
      modules: { "effect/Effect#sleep": ["timers", "timers/promises"] },
    },
    "prefer-node-config": {
      globals: {
        "effect/Config": ["process.env"],
        "effect/ConfigProvider": ["process.loadEnvFile"],
      },
      modules: {
        "effect/Config": ["process#env"],
        "effect/ConfigProvider": ["process#loadEnvFile"],
      },
    },
    "prefer-bytes": { globals: { "effect/Bytes#concat": ["Buffer.concat"] } },
    "prefer-file-system": { modules: { "effect/FileSystem": ["fs", "fs/promises"] } },
    "prefer-path": { modules: { "effect/Path": ["path", "path/posix", "path/win32"] } },
    "prefer-node-crypto": { modules: { "effect/crypto": ["crypto"] } },
    "prefer-node-clock": { modules: { "effect/Clock": ["perf_hooks"] } },
    "prefer-node-console": { modules: { "effect/Console": ["console"] } },
    "prefer-child-process": { modules: { "effect/process/ChildProcess": ["child_process"] } },
    "prefer-dns": { modules: { "effect/net/Dns": ["dns", "dns/promises"] } },
    "prefer-node-socket": {
      modules: {
        "effect/socket/Socket": ["net", "tls"],
        "effect/socket/DatagramSocket": ["dgram"],
      },
    },
    "prefer-node-workers": { modules: { "effect/workers/Worker": ["worker_threads"] } },
    "prefer-node-http": { modules: { "effect/http": ["http", "https", "http2"] } },
    "prefer-node-terminal": {
      modules: { "effect/Terminal": ["readline", "readline/promises", "tty"] },
    },
    "prefer-node-streams": {
      modules: {
        "effect/Stream": ["stream", "stream/promises", "stream/web", "stream/consumers"],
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
  cloudflare: {
    "restrict-worker-bindings": {
      modules: {
        "effect/Config": ["cloudflare:workers#env"],
        "effect/Context": ["cloudflare:workers#exports"],
      },
    },
    "restrict-worker-sockets": { modules: { "effect/socket/Socket": ["cloudflare:sockets"] } },
  },
};

export const globals = new Map();
export const methods = new Map();
export const modules = new Map();
export const adapters = new Map();
export const owner = new Map();
export const presets = {};
const tables = { globals, methods, modules, adapters };
for (const [platform, rules] of Object.entries(groups)) {
  const preset = {};
  for (const [rule, kinds] of Object.entries(rules)) {
    preset["effect/" + rule] = "error";
    for (const [kind, targets] of Object.entries(kinds)) {
      for (const [target, names] of Object.entries(targets)) {
        for (const name of names) {
          if (owner.has(name)) throw new Error("Duplicate mapping for " + name);
          owner.set(name, rule);
          tables[kind].set(name, target);
        }
      }
    }
  }
  presets[platform] = Object.freeze(preset);
}
presets.strict = Object.freeze(Object.assign({}, ...Object.values(presets)));
Object.freeze(presets);
