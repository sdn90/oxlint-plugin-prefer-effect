import type { Catalog } from "../src/catalog.ts";

type Rule = keyof Catalog["strict"] | "effect/effect-native";

export const examples = {
  "effect/prefer-clock": [
    'Date.parse("2026-01-01T00:00:00Z");',
    "Parse timestamps with DateTime. Decide how to handle invalid input and which time zone to use for display. Effect TSGo covers Date.now and new Date.",
  ],
  "effect/prefer-schedule": [
    "clearTimeout(timer);",
    "When an Effect owns the delay, keep the fiber and interrupt it during cleanup. A native timer handle still needs its native cleanup. Yielding to the Effect scheduler can also change microtask ordering.",
  ],
  "effect/prefer-effect-promises": [
    "Promise.withResolvers<string>();",
    "Use Deferred.make for a value another fiber will complete. Use Effect.succeed or Effect.fail for known outcomes. Keep a Promise where an external caller requires one.",
  ],
  "effect/prefer-config": [
    "const origin = import.meta.env.API_ORIGIN;",
    "Read runtime settings through Config and supply the provider at startup. Keep build-time Vite substitutions in the bundler integration.",
  ],
  "effect/prefer-number": [
    'Number.parseInt("42", 10);',
    "Decode a complete decimal with Schema.NumberFromString and check integer constraints separately. The parsing checks skip dynamic inputs, partial numbers and non-decimal radices. Check arity when replacing Math helpers.",
  ],
  "effect/prefer-effect-schema": [
    'import { z } from "zod";\nz.string().safeParse(input).success;',
    "For Zod 4, use Schema.decodeUnknownResult(Schema.String)(input) and inspect the Result. A throwing decoder changes the error type and can trigger TSGo’s schema-sync rule. Shared SDK schemas, refinements and escaped safeParse results are skipped.",
  ],
  "effect/prefer-schema": [
    "decodeURIComponent(segment);",
    "Use Schema.StringFromUriComponent for a single encoded component. Decode at the input boundary and handle malformed escapes as parse errors. Preserve separators when working with a full URL.",
  ],
  "effect/prefer-record": [
    "Object.assign(options, defaults);",
    "Use Struct.assign to combine values. Check whether callers depend on mutations to the first object. When grouping, check the representation of keys and empty groups.",
  ],
  "effect/prefer-collections": [
    "const seen = new Set<string>();",
    "Use HashSet for persistent sets or MutableHashMap for mutable key-value storage. Verify equality and hashing for object keys before migrating.",
  ],
  "effect/prefer-array": [
    '["red", "blue"].at(1);',
    "Array.get returns an Option for a missing element. Handle it explicitly and translate negative indexes first. Instance checks use literals and direct annotations.",
  ],
  "effect/prefer-string": [
    '"hello".isWellFormed();',
    "Use String.isWellFormed to check Unicode text or String.toWellFormed to replace malformed sequences. RegExp.escape is for text embedded in a pattern.",
  ],
  "effect/prefer-errors": [
    'throw new Error("Missing order");',
    "Return Effect.fail for a recoverable domain error and propagate it in the Effect program. Keep synchronous throw contracts at boundaries that require them.",
  ],
  "effect/prefer-ip-address": [
    'import { parseCidr } from "cidr-tools";',
    "Choose IpInterface to preserve host bits. Normalize to an IpNetwork when the consumer expects a network prefix. Check how invalid and scoped addresses are handled.",
  ],
  "effect/prefer-config-codecs": [
    'import { parse } from "yaml";',
    "Use the Effect codec for value parsing and handle the Result. Keep a document editor for comment-preserving YAML changes. JSON5 calls with a reviver are skipped.",
  ],
  "effect/prefer-semver": [
    'import { satisfies } from "semver";',
    "Parse the version and range separately before matching. Check prerelease behavior and argument order, especially for loose input.",
  ],
  "effect/prefer-jose": [
    'import { jwtVerify } from "jose";',
    "Check the relevant effect/jose operation before moving a token boundary. Preserve the caller’s validation requirements. This rule matches the package and its subpaths.",
  ],
  "effect/prefer-sql-clients": [
    'import { createClient } from "@libsql/client";',
    "Acquire the matching driver in a scoped layer and share it with queries. Preserve transaction ownership and the lifetime of in-memory databases.",
  ],
  "effect/prefer-sql-pg": [
    'import { Pool } from "pg";',
    "Use a shared PgClient layer for application queries. Keep a direct driver at the adapter if another library requires a pg pool.",
  ],
  "effect/restrict-promise-boundaries": [
    'import * as Effect from "effect/Effect";\nEffect.runPromise(program);',
    "Run the Effect at the application entry point. Wrap external Promise APIs in a small adapter and map failures there. Allow only the specific bridge used by that file.",
  ],
  "effect/prefer-performance-clock": [
    "performance.now();",
    "Read Clock.monotonicTimeNanos for elapsed time. Subtract readings from the same clock and convert nanoseconds to milliseconds before comparing with millisecond thresholds.",
  ],
  "effect/prefer-timeout": [
    "AbortSignal.timeout(5000);",
    "Apply Effect.timeout to the work and handle timeout failure. If an SDK needs an AbortSignal, ensure interruption still cancels the underlying request.",
  ],
  "effect/prefer-encoding": [
    'Uint8Array.fromHex("ff");',
    "Use Schema.Uint8ArrayFromHex for bytes. The rule checks canonical Base64 and even-length hex literals with no options. Dynamic strings and atob or btoa calls are skipped.",
  ],
  "effect/prefer-crypto": [
    'crypto.subtle.digest("SHA-256", bytes);',
    "Choose the module for the operation. Preserve the algorithm, input bytes, key format and output encoding. Keep platform-specific CryptoKey handling in an adapter.",
  ],
  "effect/prefer-http-client": [
    'new Request("https://example.com/orders");',
    "Build outgoing requests with HttpClientRequest and execute them with an HttpClient. Keep native Request values at platform entry points. TSGo handles global fetch.",
  ],
  "effect/prefer-http-response": [
    "Response.json({ ok: true });",
    "Build the response with HttpServerResponse. Convert it where the host expects a Web Response and preserve the status, headers and streaming behavior.",
  ],
  "effect/prefer-headers": [
    "new Headers();",
    "Build headers with the Effect HTTP module. Check repeated header values and how cookies are handled when converting to Web Headers.",
  ],
  "effect/prefer-url": [
    'new URLSearchParams("page=2");',
    "Use Url for complete URLs and UrlParams for query parameters. Preserve duplicate keys, parameter order and percent encoding when the exact string matters.",
  ],
  "effect/prefer-socket": [
    'new WebSocket("wss://example.com/events");',
    "Acquire the WebSocket in an Effect scope. Choose how to handle close codes, interruptions and retries before replacing event callbacks.",
  ],
  "effect/prefer-events": [
    'addEventListener("resize", onResize);',
    "Stream.fromEventListener can tie listener cleanup to stream lifetime. For EventSource, check reconnect and last-event ID behavior separately from event decoding.",
  ],
  "effect/prefer-streams": [
    "new ReadableStream();",
    "Choose Stream for a source, Sink for a consumer and Channel for a transformation. Preserve backpressure, cancellation and decoder state across chunks.",
  ],
  "effect/prefer-error-reporting": [
    "reportError(cause);",
    "Use Effect.logError for application logging. Keep host error reporting where it also triggers a global error event or a monitoring integration.",
  ],
  "effect/prefer-shared-memory": [
    "new SharedArrayBuffer(1024);",
    "Use the shared memory module when coordinating Effect workers. Check the byte layout and synchronization protocol before changing a buffer shared with another runtime.",
  ],
  "effect/prefer-node-database": [
    'import { createPool } from "mysql2";',
    "Provide the driver once for the lifetime of the application. Check how pooling, synchronous SQLite access or Redis connection shutdown changes for your driver.",
  ],
  "effect/prefer-clickhouse": [
    'import { createClient } from "@clickhouse/client";',
    "Acquire the Node ClickHouse client through its Effect integration. The browser client from @clickhouse/client-web is outside this rule.",
  ],
  "effect/prefer-node-process": [
    "process.stdout.write(message);",
    "Use Stdio for terminal I/O. Preserve stream backpressure and flush requirements. The process timing and scheduling helpers have separate targets below.",
  ],
  "effect/prefer-node-timers": [
    "setImmediate(onReady);",
    "Use Effect.yieldNow to let other fibers run. Keep setImmediate where a callback must run in a particular Node event loop phase.",
  ],
  "effect/prefer-node-config": [
    'process.loadEnvFile(".env");',
    "Supply configuration through ConfigProvider. Check precedence between the file and existing environment values, especially if other code reads the process environment directly.",
  ],
  "effect/prefer-bytes": [
    "Buffer.concat(chunks);",
    "Combine bytes with Bytes.concat. Convert at the edge if a Node library needs a Buffer, and check any explicit length or padding requirements.",
  ],
  "effect/prefer-node-clock": [
    'import { performance } from "node:perf_hooks";\nperformance.now();',
    "Measure intervals with Clock.monotonicTimeNanos. Convert the units before exporting metrics. Marks, histograms and observers remain available.",
  ],
  "effect/prefer-node-address": [
    'import { isIP } from "node:net";',
    "Inspect the Result from NetAddress.ipFromString. Node isIP returns 0, 4 or 6, so translate the address family if callers expect a number. Check IPv6 zone identifiers separately.",
  ],
  "effect/prefer-dns": [
    'import { resolve4 } from "node:dns/promises";',
    "Provide the DNS service with NodeDns.layer. Preserve the distinction between operating system lookup and explicit DNS record queries.",
  ],
  "effect/prefer-node-socket": [
    'import { createServer } from "node:net";',
    "Use a scoped server for incoming connections and a client socket for outbound connections. Preserve the distinction between TCP, TLS and UDP.",
  ],
  "effect/prefer-node-workers": [
    'import { Worker } from "node:worker_threads";',
    "Move worker lifecycle management into a scope. Keep a Node adapter for thread metadata, transfer lists or a host-specific message protocol.",
  ],
  "effect/prefer-node-terminal": [
    'import { createInterface } from "node:readline/promises";',
    "Use Terminal for interactive I/O. Keep readline for line-oriented parsing of a file or pipe when there is no interactive terminal.",
  ],
  "effect/prefer-node-streams": [
    'import { text } from "node:stream/consumers";',
    "Decode text across chunk boundaries with Stream.decodeText. Decide whether the caller actually needs the entire body buffered in memory.",
  ],
  "effect/prefer-node-events": [
    'import { EventEmitter } from "node:events";',
    "Use PubSub to distribute messages to subscribers. Review delivery order, buffering and listener lifetimes when migrating synchronous EventEmitter callbacks.",
  ],
  "effect/prefer-node-url": [
    'import { parse } from "node:querystring";',
    "Use UrlParams to represent query entries. Keep Node-specific operations such as file URL conversion in a platform adapter.",
  ],
  "effect/prefer-testing": [
    'import { test } from "node:test";',
    "Use Effect testing services for programs that need controlled clocks or dependencies. Keep runner-specific reporters in the test harness.",
  ],
  "effect/prefer-node-util": [
    'import { promisify } from "node:util";',
    "Bridge callback APIs with Effect.callback and register cleanup when cancellation is possible. The rule checks only the utility members listed below.",
  ],
  "effect/prefer-browser-http": [
    "new XMLHttpRequest();",
    "Use an HttpClient with a browser implementation. Verify upload progress, credentials and cancellation before replacing an XHR adapter.",
  ],
  "effect/prefer-storage": [
    'localStorage.getItem("theme");',
    "Choose a storage layer for the desired lifetime. Handle access failures, missing keys and quota errors. IndexedDB needs its own transaction handling.",
  ],
  "effect/prefer-browser-workers": [
    'new Worker("worker.js");',
    "Use Worker on the parent side and WorkerRunner on the worker side. Check the destination of postMessage before migrating window-to-window communication.",
  ],
  "effect/prefer-dom": [
    'document.addEventListener("visibilitychange", onChange);',
    "Use a document event stream to scope listener cleanup. For document.cookie, keep the browser write operation separate from cookie parsing.",
  ],
  "effect/prefer-terminal": [
    'prompt("Name");',
    "Use Terminal for interactive text input. A browser modal blocks the UI and allows cancellation, so keep a browser dialog adapter if those details matter.",
  ],
  "effect/prefer-browser-services": [
    "navigator.clipboard.readText();",
    "Provide the browser service at startup. Preserve the user gesture required by the browser and handle permission denial explicitly.",
  ],
  "effect/prefer-vitest": [
    'import { it } from "vitest";',
    "Import it from @effect/vitest and use it.effect for Effect tests. Scope this preset to Effect suites. Other named imports such as expect are left alone.",
  ],
  "effect/prefer-cloudflare-tracer": [
    'import { tracing } from "cloudflare:workers";',
    "Use CloudflareTracer to integrate Effect spans with the Worker runtime. Check parent span propagation before replacing native tracing.",
  ],
  "effect/restrict-worker-bindings": [
    'import { env } from "cloudflare:workers";',
    "Read bindings at the Worker entry point and provide configuration or services to the application. Allow the exact native binding in files that implement this adapter.",
  ],
  "effect/restrict-worker-sockets": [
    'import { connect } from "cloudflare:sockets";',
    "Expose a Socket service to application code. Keep the native connection and stream conversion inside the Worker adapter.",
  ],
  "effect/effect-native": [
    "Promise.resolve(42);",
    "Legacy aggregate rule. It applies every restriction on this page, including experimental targets and packages you may not have installed. Prefer presets.strict for policy filtering. This rule is separate from Effect TSGo’s effectNative preset.",
  ],
} satisfies Record<Rule, [example: string, guidance: string]>;
