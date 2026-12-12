export const globals = new Map();
export const modules = new Map();

function add(table, target, names) {
  for (const name of names.split(" ")) {
    if (table.has(name)) throw new Error(`Duplicate mapping for ${name}`);
    table.set(name, target);
  }
}
const use = (target, names) => add(globals, "effect/" + target, names);
const builtin = (target, names) => add(modules, target, names);

use("Clock#currentTimeMillis", "Date.now");
use("Clock#monotonicTimeNanos", "performance.now process.hrtime process.hrtime.bigint");
use("DateTime", "Date Date.parse Date.UTC Intl.DateTimeFormat");
use("Effect#sleep", "setTimeout");
use("Schedule#spaced", "setInterval");
use("Fiber#interrupt", "clearTimeout clearInterval clearImmediate");
use("Effect#yieldNow", "setImmediate queueMicrotask process.nextTick");
use("Effect#timeout", "AbortSignal.timeout");
use("Effect#callback", "Promise");
use("Deferred#make", "Promise.withResolvers");
use("Effect#all", "Promise.all Promise.allSettled");
use("Effect#raceAllFirst", "Promise.race");
use("Effect#raceAll", "Promise.any");
use("Effect#succeed", "Promise.resolve");
use("Effect#fail", "Promise.reject");
use("Effect#tryPromise", "Promise.try");
use("Effect#log", "console.log");
use("Effect#logDebug", "console.debug");
use("Effect#logInfo", "console.info");
use("Effect#logWarning", "console.warn");
use("Effect#logError", "console.error");
use(
  "Console",
  "console.assert console.clear console.count console.countReset console.dir console.dirxml console.group console.groupEnd console.groupCollapsed console.table console.time console.timeEnd console.timeLog console.trace",
);
use("Config", "process.env import.meta.env");
use("Stdio", "process.stdin process.stdout process.stderr");
use("Path", "process.cwd");
use("Random#next", "Math.random");
use("Number#max", "Math.max");
use("Number#min", "Math.min");
use("Number#sign", "Math.sign");
use("Number#parse", "Number.parseFloat parseFloat");
use("Schema#NumberFromString", "Number.parseInt parseInt");
use("Schema#fromJsonString", "JSON.parse JSON.stringify");
use("Schema#StringFromUriComponent", "encodeURIComponent decodeURIComponent");
use("Record#keys", "Object.keys");
use("Record#values", "Object.values");
use("Record#toEntries", "Object.entries");
use("Record#fromEntries", "Object.fromEntries");
use("Record#has", "Object.hasOwn");
use("Struct#assign", "Object.assign");
use("Array#groupBy", "Object.groupBy Map.groupBy");
use("Array#fromIterable", "Array.from");
use("Array", "Array.of");
use("Array#isArray", "Array.isArray");
use("RegExp#escape", "RegExp.escape");
use("MutableHashMap", "Map");
use("HashSet", "Set");
use("encoding/Base64#encode", "btoa");
use("encoding/Base64#decode", "atob");
use("crypto/SecureRandom", "crypto.randomUUID crypto.getRandomValues");
use("crypto/Digest", "crypto.subtle.digest");
use("crypto/Signature", "crypto.subtle.sign crypto.subtle.verify");
use("crypto/Cipher", "crypto.subtle.encrypt crypto.subtle.decrypt");
use("crypto/Kdf", "crypto.subtle.deriveBits crypto.subtle.deriveKey");
use("crypto/KeyWrap", "crypto.subtle.unwrapKey crypto.subtle.wrapKey");
use("crypto/KeyFormat", "crypto.subtle.exportKey crypto.subtle.importKey");
use("crypto", "crypto.subtle crypto.subtle.generateKey");
use("http/HttpClient", "fetch XMLHttpRequest");
use("http/HttpClientRequest", "Request");
use("http/HttpServerResponse", "Response Response.json Response.redirect Response.error");
use("http/Headers", "Headers");
use("http/Url", "URL URL.parse URL.canParse");
use("http/UrlParams", "URLSearchParams");
use("socket/Socket#makeWebSocket", "WebSocket");
use("persistence/KeyValueStore#layerStorage", "localStorage sessionStorage");
use("Stream#fromEventListener", "addEventListener removeEventListener");
use("Stream", "ReadableStream ReadableStream.from");
use("Sink", "WritableStream");
use("Channel", "TransformStream");
use("Stream#encodeText", "TextEncoderStream");
use("Stream#decodeText", "TextDecoderStream");
use("workers/Worker", "Worker SharedWorker");
use("workers/WorkerRunner", "postMessage");
use("http/Cookies", "document.cookie");
use("Terminal", "prompt");
globals.set("throw new Error", "effect/Effect#fail");

builtin("effect/FileSystem", "fs fs/promises");
builtin("effect/Path", "path path/posix path/win32");
builtin("effect/crypto", "crypto");
builtin("effect/Clock", "perf_hooks");
builtin("effect/Console", "console");
builtin("effect/Effect#sleep", "timers timers/promises");
builtin("effect/process/ChildProcess", "child_process");
builtin("effect/net/Dns", "dns dns/promises");
builtin("effect/socket/Socket", "net tls");
builtin("effect/socket/DatagramSocket", "dgram");
builtin("effect/workers/Worker", "worker_threads");
builtin("effect/http", "http https http2");
builtin("effect/Terminal", "readline readline/promises tty");
builtin("effect/Stream", "stream stream/promises stream/web stream/consumers");
builtin("effect/PubSub", "events");
builtin("effect/http/Url", "url");
builtin("effect/http/UrlParams", "querystring");
builtin("effect/testing", "test test/reporters");
builtin("effect/cli", "util#parseArgs");
builtin("effect/Effect#callback", "util#promisify");
builtin("effect/Effect#runCallback", "util#callbackify");
builtin("effect/Config", "process#env");
builtin("effect/Stdio", "process#stdin process#stdout process#stderr");
builtin("effect/Clock", "process#hrtime");
builtin("effect/Effect#yieldNow", "process#nextTick");
builtin("effect/jose", "jose");
builtin("@effect/sql-pg", "pg");

export const adapters = new Set(["Effect.runPromise", "Effect.promise", "Effect.tryPromise"]);

add(globals, "@effect/platform-browser/Clipboard", "navigator.clipboard");
add(globals, "@effect/platform-browser/Geolocation", "navigator.geolocation");
add(globals, "@effect/platform-browser/Permissions", "navigator.permissions");
add(globals, "@effect/platform-browser/IndexedDb", "indexedDB");
add(
  globals,
  "@effect/platform-browser/BrowserStream#fromEventListenerDocument",
  "document.addEventListener document.removeEventListener",
);
use("Bytes#concat", "Buffer.concat");
use("Predicate#isError", "Error.isError");
use("Effect#logError", "reportError");
use("ConfigProvider", "process.loadEnvFile");
use("workers/SharedMemory", "SharedArrayBuffer");
use("Schema#Uint8ArrayFromBase64", "Uint8Array.fromBase64");
use("Schema#Uint8ArrayFromHex", "Uint8Array.fromHex");
use("encoding/Sse", "EventSource");
builtin("effect/Stream#decodeText", "string_decoder");
builtin("effect/Logger", "util#debuglog");
builtin("effect/Inspectable", "util#inspect");
builtin("effect/Equal#equals", "util#isDeepStrictEqual");
builtin("effect/ConfigProvider", "util#parseEnv process#loadEnvFile");
builtin("effect/Path", "process#cwd");
for (const predicate of ["isDate", "isMap", "isSet", "isPromise", "isRegExp", "isUint8Array"]) {
  builtin("effect/Predicate#" + predicate, "util/types#" + predicate);
}
export const methods = new Map();
function methodsFor(type, names) {
  for (const name of names.split(" "))
    methods.set(type + "." + name, "effect/" + type + "#" + name);
}
methodsFor(
  "Array",
  "map filter flatMap forEach every some reduce reduceRight join findLast findLastIndex",
);
methodsFor(
  "String",
  "at charAt charCodeAt codePointAt concat endsWith includes indexOf isWellFormed lastIndexOf localeCompare match matchAll normalize padEnd padStart repeat replace replaceAll search slice split startsWith substring toLocaleLowerCase toLocaleUpperCase toLowerCase toUpperCase toWellFormed trim trimEnd trimStart",
);
for (const [name, replacement] of Object.entries({
  find: "findFirst",
  findIndex: "findFirstIndex",
  includes: "contains",
  toReversed: "reverse",
  toSorted: "sort",
  flat: "flatten",
  concat: "appendAll",
  at: "get",
  with: "replace",
}))
  methods.set("Array." + name, "effect/Array#" + replacement);
