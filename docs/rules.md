# Rule reference

Use these rules alongside [Effect TSGo](../README.md#run-both). Search this page by API, import or rule name. Each snippet shows code that triggers the rule when enabled. Review the suggested migration before changing behavior.

[core](#core) · [web](#web) · [node](#node) · [browser](#browser) · [testing](#testing) · [cloudflare](#cloudflare) · [Legacy](#legacy)

## Configuration

Use the preset for each environment. Presets recommend stable APIs in installed packages by default. The strict preset combines all six groups and respects the same filters. Boundary restrictions apply regardless of stability.

To include unstable and experimental targets across all packages, use the following settings.

```ts
import { createPresets } from "oxlint-plugin-prefer-effect/presets";

const presets = createPresets({ stability: "experimental", packages: "all" });
```

To make an exception, use an exact key from the first column in a file override. A key like `net#isIP` means the isIP export of net or node:net. A target like `effect/Array#get` means the get export of effect/Array.

```json
{
  "files": ["src/runtime.ts"],
  "rules": {
    "effect/restrict-promise-boundaries": ["error", { "allow": ["Effect.runPromise"] }]
  }
}
```

An explicit rule setting replaces preset options, including generated exclusions. Setting a rule to `error` enables every key for that rule. Use `off` to disable it.

## core

[prefer-array](#prefer-array) · [prefer-clock](#prefer-clock) · [prefer-collections](#prefer-collections) · [prefer-config](#prefer-config) · [prefer-config-codecs](#prefer-config-codecs) · [prefer-effect-promises](#prefer-effect-promises) · [prefer-effect-schema](#prefer-effect-schema) · [prefer-errors](#prefer-errors) · [prefer-ip-address](#prefer-ip-address) · [prefer-jose](#prefer-jose) · [prefer-number](#prefer-number) · [prefer-record](#prefer-record) · [prefer-schedule](#prefer-schedule) · [prefer-schema](#prefer-schema) · [prefer-semver](#prefer-semver) · [prefer-sql-clients](#prefer-sql-clients) · [prefer-sql-pg](#prefer-sql-pg) · [prefer-string](#prefer-string) · [restrict-promise-boundaries](#restrict-promise-boundaries)

### prefer-array

`effect/prefer-array` · [Back to core](#core)

```ts
["red", "blue"].at(1);
```

Array.get returns an Option for a missing element. Handle it explicitly and translate negative indexes first. Instance checks use literals and direct annotations.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Array.at` | `effect/Array#get` | stable |
| `Array.concat` | `effect/Array#appendAll` | stable |
| `Array.flat` | `effect/Array#flatten` | stable |
| `Array.from` | `effect/Array#fromIterable` | stable |
| `Array.includes` | `effect/Array#contains` | stable |
| `Array.of` | `effect/Array` | stable |
| `Array.with` | `effect/Array#replace` | stable |

### prefer-clock

`effect/prefer-clock` · [Back to core](#core)

```ts
Date.parse("2026-01-01T00:00:00Z");
```

Parse timestamps with DateTime. Decide how to handle invalid input and which time zone to use for display. Effect TSGo covers Date.now and new Date.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Date.UTC`, `Date.parse`, `Intl.DateTimeFormat` | `effect/DateTime` | stable |

### prefer-collections

`effect/prefer-collections` · [Back to core](#core)

```ts
const seen = new Set<string>();
```

Use HashSet for persistent sets or MutableHashMap for mutable key-value storage. Verify equality and hashing for object keys before migrating.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Map` | `effect/MutableHashMap` | stable |
| `Map.groupBy` | `effect/Array#groupBy` | stable |
| `Set` | `effect/HashSet` | stable |

### prefer-config

`effect/prefer-config` · [Back to core](#core)

```ts
const origin = import.meta.env.API_ORIGIN;
```

Read runtime settings through Config and supply the provider at startup. Keep build-time Vite substitutions in the bundler integration.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `import.meta.env` | `effect/Config` | stable |

### prefer-config-codecs

`effect/prefer-config-codecs` · [Back to core](#core)

```ts
import { parse } from "yaml";
```

Use the Effect codec for value parsing and handle the Result. Keep a document editor for comment-preserving YAML changes. JSON5 calls with a reviver are skipped.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `json5#parse` | `effect/encoding/Json5#parse` | unstable |
| `yaml#parse` | `effect/encoding/Yaml#parse` | unstable |
| `yaml#stringify` | `effect/encoding/Yaml#stringify` | unstable |

### prefer-effect-promises

`effect/prefer-effect-promises` · [Back to core](#core)

```ts
Promise.withResolvers<string>();
```

Use Deferred.make for a value another fiber will complete. Use Effect.succeed or Effect.fail for known outcomes. Keep a Promise where an external caller requires one.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Promise.reject` | `effect/Effect#fail` | stable |
| `Promise.resolve` | `effect/Effect#succeed` | stable |
| `Promise.try` | `effect/Effect#tryPromise` | stable |
| `Promise.withResolvers` | `effect/Deferred#make` | stable |

### prefer-effect-schema

`effect/prefer-effect-schema` · [Back to core](#core)

```ts
import { z } from "zod";
z.string().safeParse(input).success;
```

For Zod 4, use Schema.decodeUnknownResult(Schema.String)(input) and inspect the Result. A throwing decoder changes the error type and can trigger TSGo’s schema-sync rule. Shared SDK schemas, refinements and escaped safeParse results are skipped.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `zod#parse` | `effect/Schema#decodeUnknownSync` | stable |
| `zod#safeParse` | `effect/Schema#decodeUnknownResult` | stable |

### prefer-errors

`effect/prefer-errors` · [Back to core](#core)

```ts
throw new Error("Missing order");
```

Return Effect.fail for a recoverable domain error and propagate it in the Effect program. Keep synchronous throw contracts at boundaries that require them.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Error.isError` | `effect/Predicate#isError` | stable |
| `throw new Error` | `effect/Effect#fail` | stable |

### prefer-ip-address

`effect/prefer-ip-address` · [Back to core](#core)

```ts
import { parseCidr } from "cidr-tools";
```

Choose IpInterface to preserve host bits. Normalize to an IpNetwork when the consumer expects a network prefix. Check how invalid and scoped addresses are handled.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `cidr-tools#parseCidr`, `ip-cidr#isValidCIDR`, `ipaddr.js#parseCIDR` | `effect/net/IpInterface#fromString` | unstable |
| `ip-cidr#isValidAddress`, `ipaddr.js#parse` | `effect/net/NetAddress#ipFromString` | unstable |

### prefer-jose

`effect/prefer-jose` · [Back to core](#core)

```ts
import { jwtVerify } from "jose";
```

Check the relevant effect/jose operation before moving a token boundary. Preserve the caller’s validation requirements. This rule matches the package and its subpaths.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `jose` | `effect/jose` | unstable |

### prefer-number

`effect/prefer-number` · [Back to core](#core)

```ts
Number.parseInt("42", 10);
```

Decode a complete decimal with Schema.NumberFromString and check integer constraints separately. The parsing checks skip dynamic inputs, partial numbers and non-decimal radices. Check arity when replacing Math helpers.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Math.max` | `effect/Number#max` | stable |
| `Math.min` | `effect/Number#min` | stable |
| `Math.sign` | `effect/Number#sign` | stable |
| `Number.parseFloat`, `parseFloat` | `effect/Number#parse` | stable |
| `Number.parseInt`, `parseInt` | `effect/Schema#NumberFromString` | stable |

### prefer-record

`effect/prefer-record` · [Back to core](#core)

```ts
Object.assign(options, defaults);
```

Use Struct.assign to combine values. Check whether callers depend on mutations to the first object. When grouping, check the representation of keys and empty groups.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Object.assign` | `effect/Struct#assign` | stable |
| `Object.groupBy` | `effect/Array#groupBy` | stable |

### prefer-schedule

`effect/prefer-schedule` · [Back to core](#core)

```ts
clearTimeout(timer);
```

When an Effect owns the delay, keep the fiber and interrupt it during cleanup. A native timer handle still needs its native cleanup. Yielding to the Effect scheduler can also change microtask ordering.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `clearInterval`, `clearTimeout` | `effect/Fiber#interrupt` | stable |
| `queueMicrotask` | `effect/Effect#yieldNow` | stable |

### prefer-schema

`effect/prefer-schema` · [Back to core](#core)

```ts
decodeURIComponent(segment);
```

Use Schema.StringFromUriComponent for a single encoded component. Decode at the input boundary and handle malformed escapes as parse errors. Preserve separators when working with a full URL.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `decodeURIComponent`, `encodeURIComponent` | `effect/Schema#StringFromUriComponent` | stable |

### prefer-semver

`effect/prefer-semver` · [Back to core](#core)

```ts
import { satisfies } from "semver";
```

Parse the version and range separately before matching. Check prerelease behavior and argument order, especially for loose input.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `semver#maxSatisfying` | `effect/SemVerRange#maxSatisfying` | unstable |
| `semver#minSatisfying` | `effect/SemVerRange#minSatisfying` | unstable |
| `semver#parse` | `effect/SemVer#parse` | unstable |
| `semver#satisfies` | `effect/SemVerRange#matches` | unstable |

### prefer-sql-clients

`effect/prefer-sql-clients` · [Back to core](#core)

```ts
import { createClient } from "@libsql/client";
```

Acquire the matching driver in a scoped layer and share it with queries. Preserve transaction ownership and the lifetime of in-memory databases.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `@electric-sql/pglite#PGlite` | `@effect/sql-pglite/PgliteClient#make` | unstable |
| `@libsql/client#createClient` | `@effect/sql-libsql/LibsqlClient#make` | unstable |

### prefer-sql-pg

`effect/prefer-sql-pg` · [Back to core](#core)

```ts
import { Pool } from "pg";
```

Use a shared PgClient layer for application queries. Keep a direct driver at the adapter if another library requires a pg pool.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `pg` | `@effect/sql-pg` | unstable |

### prefer-string

`effect/prefer-string` · [Back to core](#core)

```ts
"hello".isWellFormed();
```

Use String.isWellFormed to check Unicode text or String.toWellFormed to replace malformed sequences. RegExp.escape is for text embedded in a pattern.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `RegExp.escape` | `effect/RegExp#escape` | stable |
| `String.isWellFormed` | `effect/String#isWellFormed` | unstable |
| `String.toWellFormed` | `effect/String#toWellFormed` | unstable |

### restrict-promise-boundaries

`effect/restrict-promise-boundaries` · [Back to core](#core)

```ts
import * as Effect from "effect/Effect";
Effect.runPromise(program);
```

Run the Effect at the application entry point. Wrap external Promise APIs in a small adapter and map failures there. Allow only the specific bridge used by that file.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Effect.runPromise`, `Effect.promise`, `Effect.tryPromise` | an explicit runtime or SDK boundary | boundary |

## web

[prefer-crypto](#prefer-crypto) · [prefer-encoding](#prefer-encoding) · [prefer-error-reporting](#prefer-error-reporting) · [prefer-events](#prefer-events) · [prefer-headers](#prefer-headers) · [prefer-http-client](#prefer-http-client) · [prefer-http-response](#prefer-http-response) · [prefer-performance-clock](#prefer-performance-clock) · [prefer-shared-memory](#prefer-shared-memory) · [prefer-socket](#prefer-socket) · [prefer-streams](#prefer-streams) · [prefer-timeout](#prefer-timeout) · [prefer-url](#prefer-url)

### prefer-crypto

`effect/prefer-crypto` · [Back to web](#web)

```ts
crypto.subtle.digest("SHA-256", bytes);
```

Choose the module for the operation. Preserve the algorithm, input bytes, key format and output encoding. Keep platform-specific CryptoKey handling in an adapter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `crypto.getRandomValues` | `effect/crypto/SecureRandom` | unstable |
| `crypto.subtle`, `crypto.subtle.generateKey` | `effect/crypto` | unstable |
| `crypto.subtle.decrypt`, `crypto.subtle.encrypt` | `effect/crypto/Cipher` | unstable |
| `crypto.subtle.deriveBits`, `crypto.subtle.deriveKey` | `effect/crypto/Kdf` | unstable |
| `crypto.subtle.digest` | `effect/crypto/Digest` | unstable |
| `crypto.subtle.exportKey`, `crypto.subtle.importKey` | `effect/crypto/KeyFormat` | unstable |
| `crypto.subtle.sign`, `crypto.subtle.verify` | `effect/crypto/Signature` | unstable |
| `crypto.subtle.unwrapKey`, `crypto.subtle.wrapKey` | `effect/crypto/KeyWrap` | unstable |

### prefer-encoding

`effect/prefer-encoding` · [Back to web](#web)

```ts
Uint8Array.fromHex("ff");
```

Use Schema.Uint8ArrayFromHex for bytes. The rule checks canonical Base64 and even-length hex literals with no options. Dynamic strings and atob or btoa calls are skipped.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Uint8Array.fromBase64` | `effect/Schema#Uint8ArrayFromBase64` | stable |
| `Uint8Array.fromHex` | `effect/Schema#Uint8ArrayFromHex` | stable |

### prefer-error-reporting

`effect/prefer-error-reporting` · [Back to web](#web)

```ts
reportError(cause);
```

Use Effect.logError for application logging. Keep host error reporting where it also triggers a global error event or a monitoring integration.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `reportError` | `effect/Effect#logError` | stable |

### prefer-events

`effect/prefer-events` · [Back to web](#web)

```ts
addEventListener("resize", onResize);
```

Stream.fromEventListener can tie listener cleanup to stream lifetime. For EventSource, check reconnect and last-event ID behavior separately from event decoding.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `EventSource` | `effect/encoding/Sse` | unstable |
| `addEventListener`, `removeEventListener` | `effect/Stream#fromEventListener` | stable |

### prefer-headers

`effect/prefer-headers` · [Back to web](#web)

```ts
new Headers();
```

Build headers with the Effect HTTP module. Check repeated header values and how cookies are handled when converting to Web Headers.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Headers` | `effect/http/Headers` | unstable |

### prefer-http-client

`effect/prefer-http-client` · [Back to web](#web)

```ts
new Request("https://example.com/orders");
```

Build outgoing requests with HttpClientRequest and execute them with an HttpClient. Keep native Request values at platform entry points. TSGo handles global fetch.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Request` | `effect/http/HttpClientRequest` | unstable |

### prefer-http-response

`effect/prefer-http-response` · [Back to web](#web)

```ts
Response.json({ ok: true });
```

Build the response with HttpServerResponse. Convert it where the host expects a Web Response and preserve the status, headers and streaming behavior.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Response`, `Response.error`, `Response.json`, `Response.redirect` | `effect/http/HttpServerResponse` | unstable |

### prefer-performance-clock

`effect/prefer-performance-clock` · [Back to web](#web)

```ts
performance.now();
```

Read Clock.monotonicTimeNanos for elapsed time. Subtract readings from the same clock and convert nanoseconds to milliseconds before comparing with millisecond thresholds.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `performance.now` | `effect/Clock#monotonicTimeNanos` | stable |

### prefer-shared-memory

`effect/prefer-shared-memory` · [Back to web](#web)

```ts
new SharedArrayBuffer(1024);
```

Use the shared memory module when coordinating Effect workers. Check the byte layout and synchronization protocol before changing a buffer shared with another runtime.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `SharedArrayBuffer` | `effect/workers/SharedMemory` | unstable |

### prefer-socket

`effect/prefer-socket` · [Back to web](#web)

```ts
new WebSocket("wss://example.com/events");
```

Acquire the WebSocket in an Effect scope. Choose how to handle close codes, interruptions and retries before replacing event callbacks.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `WebSocket` | `effect/socket/Socket#makeWebSocket` | unstable |

### prefer-streams

`effect/prefer-streams` · [Back to web](#web)

```ts
new ReadableStream();
```

Choose Stream for a source, Sink for a consumer and Channel for a transformation. Preserve backpressure, cancellation and decoder state across chunks.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `ReadableStream`, `ReadableStream.from` | `effect/Stream` | stable |
| `TextDecoderStream` | `effect/Stream#decodeText` | stable |
| `TextEncoderStream` | `effect/Stream#encodeText` | stable |
| `TransformStream` | `effect/Channel` | stable |
| `WritableStream` | `effect/Sink` | stable |

### prefer-timeout

`effect/prefer-timeout` · [Back to web](#web)

```ts
AbortSignal.timeout(5000);
```

Apply Effect.timeout to the work and handle timeout failure. If an SDK needs an AbortSignal, ensure interruption still cancels the underlying request.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `AbortSignal.timeout` | `effect/Effect#timeout` | stable |

### prefer-url

`effect/prefer-url` · [Back to web](#web)

```ts
new URLSearchParams("page=2");
```

Use Url for complete URLs and UrlParams for query parameters. Preserve duplicate keys, parameter order and percent encoding when the exact string matters.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `URL`, `URL.canParse`, `URL.parse` | `effect/http/Url` | unstable |
| `URLSearchParams` | `effect/http/UrlParams` | unstable |

## node

[prefer-bytes](#prefer-bytes) · [prefer-clickhouse](#prefer-clickhouse) · [prefer-dns](#prefer-dns) · [prefer-node-address](#prefer-node-address) · [prefer-node-clock](#prefer-node-clock) · [prefer-node-config](#prefer-node-config) · [prefer-node-database](#prefer-node-database) · [prefer-node-events](#prefer-node-events) · [prefer-node-process](#prefer-node-process) · [prefer-node-socket](#prefer-node-socket) · [prefer-node-streams](#prefer-node-streams) · [prefer-node-terminal](#prefer-node-terminal) · [prefer-node-timers](#prefer-node-timers) · [prefer-node-url](#prefer-node-url) · [prefer-node-util](#prefer-node-util) · [prefer-node-workers](#prefer-node-workers) · [prefer-testing](#prefer-testing)

### prefer-bytes

`effect/prefer-bytes` · [Back to node](#node)

```ts
Buffer.concat(chunks);
```

Combine bytes with Bytes.concat. Convert at the edge if a Node library needs a Buffer, and check any explicit length or padding requirements.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `Buffer.concat` | `effect/Bytes#concat` | unstable |

### prefer-clickhouse

`effect/prefer-clickhouse` · [Back to node](#node)

```ts
import { createClient } from "@clickhouse/client";
```

Acquire the Node ClickHouse client through its Effect integration. The browser client from @clickhouse/client-web is outside this rule.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `@clickhouse/client#createClient` | `@effect/sql-clickhouse/ClickhouseClient` | unstable |

### prefer-dns

`effect/prefer-dns` · [Back to node](#node)

```ts
import { resolve4 } from "node:dns/promises";
```

Provide the DNS service with NodeDns.layer. Preserve the distinction between operating system lookup and explicit DNS record queries.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `dns#lookup`, `dns#resolve`, `dns#resolve4`, `dns#resolve6`, `dns#resolveCaa`, `dns#resolveCname`, `dns#resolveMx`, `dns#resolveNaptr`, `dns#resolveNs`, `dns#resolvePtr`, `dns#resolveSoa`, `dns#resolveSrv`, `dns#resolveTlsa`, `dns#resolveTxt`, `dns#reverse`, `dns/promises#lookup`, `dns/promises#resolve`, `dns/promises#resolve4`, `dns/promises#resolve6`, `dns/promises#resolveCaa`, `dns/promises#resolveCname`, `dns/promises#resolveMx`, `dns/promises#resolveNaptr`, `dns/promises#resolveNs`, `dns/promises#resolvePtr`, `dns/promises#resolveSoa`, `dns/promises#resolveSrv`, `dns/promises#resolveTlsa`, `dns/promises#resolveTxt`, `dns/promises#reverse` | `effect/net/Dns#Dns` | experimental |

### prefer-node-address

`effect/prefer-node-address` · [Back to node](#node)

```ts
import { isIP } from "node:net";
```

Inspect the Result from NetAddress.ipFromString. Node isIP returns 0, 4 or 6, so translate the address family if callers expect a number. Check IPv6 zone identifiers separately.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `net#isIP` | `effect/net/NetAddress#ipFromString` | unstable |
| `net#isIPv4` | `effect/net/NetAddress#ipv4FromString` | unstable |
| `net#isIPv6` | `effect/net/NetAddress#ipv6FromString` | unstable |

### prefer-node-clock

`effect/prefer-node-clock` · [Back to node](#node)

```ts
import { performance } from "node:perf_hooks";
performance.now();
```

Measure intervals with Clock.monotonicTimeNanos. Convert the units before exporting metrics. Marks, histograms and observers remain available.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `perf_hooks#performance.now` | `effect/Clock#monotonicTimeNanos` | stable |

### prefer-node-config

`effect/prefer-node-config` · [Back to node](#node)

```ts
process.loadEnvFile(".env");
```

Supply configuration through ConfigProvider. Check precedence between the file and existing environment values, especially if other code reads the process environment directly.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `process#loadEnvFile`, `process.loadEnvFile` | `effect/ConfigProvider` | stable |

### prefer-node-database

`effect/prefer-node-database` · [Back to node](#node)

```ts
import { createPool } from "mysql2";
```

Provide the driver once for the lifetime of the application. Check how pooling, synchronous SQLite access or Redis connection shutdown changes for your driver.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `mysql2#createPool` | `@effect/sql-mysql2/MysqlClient#make` | unstable |
| `node:sqlite#DatabaseSync` | `@effect/sql-sqlite-node/SqliteClient#make` | unstable |
| `redis#createClient` | `@effect/platform-node/NodeRedis#layer` | unstable |

### prefer-node-events

`effect/prefer-node-events` · [Back to node](#node)

```ts
import { EventEmitter } from "node:events";
```

Use PubSub to distribute messages to subscribers. Review delivery order, buffering and listener lifetimes when migrating synchronous EventEmitter callbacks.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `events` | `effect/PubSub` | stable |

### prefer-node-process

`effect/prefer-node-process` · [Back to node](#node)

```ts
process.stdout.write(message);
```

Use Stdio for terminal I/O. Preserve stream backpressure and flush requirements. The process timing and scheduling helpers have separate targets below.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `process#cwd`, `process.cwd` | `effect/Path` | unstable |
| `process#hrtime` | `effect/Clock` | stable |
| `process#nextTick`, `process.nextTick` | `effect/Effect#yieldNow` | stable |
| `process#stderr`, `process#stdin`, `process#stdout`, `process.stderr`, `process.stdin`, `process.stdout` | `effect/Stdio` | unstable |
| `process.hrtime`, `process.hrtime.bigint` | `effect/Clock#monotonicTimeNanos` | stable |

### prefer-node-socket

`effect/prefer-node-socket` · [Back to node](#node)

```ts
import { createServer } from "node:net";
```

Use a scoped server for incoming connections and a client socket for outbound connections. Preserve the distinction between TCP, TLS and UDP.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `dgram#createSocket` | `@effect/platform-node/NodeDatagramSocket#make` | experimental |
| `net#connect`, `net#createConnection` | `@effect/platform-node/NodeSocket#makeNet` | unstable |
| `net#createServer` | `@effect/platform-node/NodeSocketServer#make` | unstable |
| `tls#connect` | `@effect/platform-node/NodeSocket#makeTls` | unstable |
| `tls#createServer` | `@effect/platform-node/NodeSocketServer#makeTls` | unstable |

### prefer-node-streams

`effect/prefer-node-streams` · [Back to node](#node)

```ts
import { text } from "node:stream/consumers";
```

Decode text across chunk boundaries with Stream.decodeText. Decide whether the caller actually needs the entire body buffered in memory.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `stream/consumers` | `effect/Stream` | stable |
| `string_decoder` | `effect/Stream#decodeText` | stable |

### prefer-node-terminal

`effect/prefer-node-terminal` · [Back to node](#node)

```ts
import { createInterface } from "node:readline/promises";
```

Use Terminal for interactive I/O. Keep readline for line-oriented parsing of a file or pipe when there is no interactive terminal.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `readline`, `readline/promises`, `tty` | `effect/Terminal` | unstable |

### prefer-node-timers

`effect/prefer-node-timers` · [Back to node](#node)

```ts
setImmediate(onReady);
```

Use Effect.yieldNow to let other fibers run. Keep setImmediate where a callback must run in a particular Node event loop phase.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `clearImmediate` | `effect/Fiber#interrupt` | stable |
| `setImmediate` | `effect/Effect#yieldNow` | stable |

### prefer-node-url

`effect/prefer-node-url` · [Back to node](#node)

```ts
import { parse } from "node:querystring";
```

Use UrlParams to represent query entries. Keep Node-specific operations such as file URL conversion in a platform adapter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `querystring` | `effect/http/UrlParams` | unstable |
| `url` | `effect/http/Url` | unstable |

### prefer-node-util

`effect/prefer-node-util` · [Back to node](#node)

```ts
import { promisify } from "node:util";
```

Bridge callback APIs with Effect.callback and register cleanup when cancellation is possible. The rule checks only the utility members listed below.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `util#callbackify` | `effect/Effect#runCallback` | stable |
| `util#debuglog` | `effect/Logger` | stable |
| `util#inspect` | `effect/Inspectable` | stable |
| `util#isDeepStrictEqual` | `effect/Equal#equals` | stable |
| `util#parseArgs` | `effect/cli` | unstable |
| `util#parseEnv` | `effect/ConfigProvider` | stable |
| `util#promisify` | `effect/Effect#callback` | stable |
| `util/types#isDate` | `effect/Predicate#isDate` | stable |
| `util/types#isMap` | `effect/Predicate#isMap` | stable |
| `util/types#isPromise` | `effect/Predicate#isPromise` | stable |
| `util/types#isRegExp` | `effect/Predicate#isRegExp` | stable |
| `util/types#isSet` | `effect/Predicate#isSet` | stable |
| `util/types#isUint8Array` | `effect/Predicate#isUint8Array` | stable |

### prefer-node-workers

`effect/prefer-node-workers` · [Back to node](#node)

```ts
import { Worker } from "node:worker_threads";
```

Move worker lifecycle management into a scope. Keep a Node adapter for thread metadata, transfer lists or a host-specific message protocol.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `worker_threads` | `effect/workers/Worker` | unstable |

### prefer-testing

`effect/prefer-testing` · [Back to node](#node)

```ts
import { test } from "node:test";
```

Use Effect testing services for programs that need controlled clocks or dependencies. Keep runner-specific reporters in the test harness.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `test`, `test/reporters` | `effect/testing` | unstable |

## browser

[prefer-browser-http](#prefer-browser-http) · [prefer-browser-services](#prefer-browser-services) · [prefer-browser-workers](#prefer-browser-workers) · [prefer-dom](#prefer-dom) · [prefer-storage](#prefer-storage) · [prefer-terminal](#prefer-terminal)

### prefer-browser-http

`effect/prefer-browser-http` · [Back to browser](#browser)

```ts
new XMLHttpRequest();
```

Use an HttpClient with a browser implementation. Verify upload progress, credentials and cancellation before replacing an XHR adapter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `XMLHttpRequest` | `effect/http/HttpClient` | unstable |

### prefer-browser-services

`effect/prefer-browser-services` · [Back to browser](#browser)

```ts
navigator.clipboard.readText();
```

Provide the browser service at startup. Preserve the user gesture required by the browser and handle permission denial explicitly.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `navigator.clipboard` | `@effect/platform-browser/Clipboard` | unstable |
| `navigator.geolocation` | `@effect/platform-browser/Geolocation` | unstable |
| `navigator.permissions` | `@effect/platform-browser/Permissions` | unstable |

### prefer-browser-workers

`effect/prefer-browser-workers` · [Back to browser](#browser)

```ts
new Worker("worker.js");
```

Use Worker on the parent side and WorkerRunner on the worker side. Check the destination of postMessage before migrating window-to-window communication.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `SharedWorker`, `Worker` | `effect/workers/Worker` | unstable |
| `postMessage` | `effect/workers/WorkerRunner` | unstable |

### prefer-dom

`effect/prefer-dom` · [Back to browser](#browser)

```ts
document.addEventListener("visibilitychange", onChange);
```

Use a document event stream to scope listener cleanup. For document.cookie, keep the browser write operation separate from cookie parsing.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `document.addEventListener`, `document.removeEventListener` | `@effect/platform-browser/BrowserStream#fromEventListenerDocument` | unstable |
| `document.cookie` | `effect/http/Cookies` | unstable |

### prefer-storage

`effect/prefer-storage` · [Back to browser](#browser)

```ts
localStorage.getItem("theme");
```

Choose a storage layer for the desired lifetime. Handle access failures, missing keys and quota errors. IndexedDB needs its own transaction handling.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `indexedDB` | `@effect/platform-browser/IndexedDb` | unstable |
| `localStorage`, `sessionStorage` | `effect/persistence/KeyValueStore#layerStorage` | unstable |

### prefer-terminal

`effect/prefer-terminal` · [Back to browser](#browser)

```ts
prompt("Name");
```

Use Terminal for interactive text input. A browser modal blocks the UI and allows cancellation, so keep a browser dialog adapter if those details matter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `prompt` | `effect/Terminal` | unstable |

## testing

[prefer-vitest](#prefer-vitest)

### prefer-vitest

`effect/prefer-vitest` · [Back to testing](#testing)

```ts
import { it } from "vitest";
```

Import it from @effect/vitest and use it.effect for Effect tests. Scope this preset to Effect suites. Other named imports such as expect are left alone.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `vitest#it` | `@effect/vitest#it` | unstable |

## cloudflare

[prefer-cloudflare-tracer](#prefer-cloudflare-tracer) · [restrict-worker-bindings](#restrict-worker-bindings) · [restrict-worker-sockets](#restrict-worker-sockets)

### prefer-cloudflare-tracer

`effect/prefer-cloudflare-tracer` · [Back to cloudflare](#cloudflare)

```ts
import { tracing } from "cloudflare:workers";
```

Use CloudflareTracer to integrate Effect spans with the Worker runtime. Check parent span propagation before replacing native tracing.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `cloudflare:workers#tracing` | `@effect/platform-cloudflare/CloudflareTracer` | experimental |

### restrict-worker-bindings

`effect/restrict-worker-bindings` · [Back to cloudflare](#cloudflare)

```ts
import { env } from "cloudflare:workers";
```

Read bindings at the Worker entry point and provide configuration or services to the application. Allow the exact native binding in files that implement this adapter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `cloudflare:workers#env` | `effect/Config` | stable |
| `cloudflare:workers#exports` | `effect/Context` | stable |

### restrict-worker-sockets

`effect/restrict-worker-sockets` · [Back to cloudflare](#cloudflare)

```ts
import { connect } from "cloudflare:sockets";
```

Expose a Socket service to application code. Keep the native connection and stream conversion inside the Worker adapter.

| Restricted API / allow key | Migration target | Stability |
| --- | --- | --- |
| `cloudflare:sockets` | `effect/socket/Socket` | unstable |

## legacy

[effect-native](#effect-native)

### effect-native

`effect/effect-native` · [Back to legacy](#legacy)

```ts
Promise.resolve(42);
```

Legacy aggregate rule. It applies every restriction on this page, including experimental targets and packages you may not have installed. Prefer presets.strict for policy filtering. This rule is separate from Effect TSGo’s effectNative preset.
