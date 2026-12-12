# Replacement audit

[Module audit](data/audit.tsv) joins each public entry point to its direct targets in the catalog, its JavaScript imports outside Effect and exact name matches in Node and DOM declarations. [Review candidates](data/review.tsv) names the corresponding platform owners. Run `pnpm inventory` to regenerate both. The [coverage table](coverage.md) is the source of truth for enforced mappings.

A dash means no match by that method. A package can have an equivalent without importing it. Barrels can have no direct imports even when their implementation depends on a driver. A repeated name like `get` or `parse` does not establish compatibility. These checks cover direct imports and declared names. They do not trace runtime dispatch or prove semantic equivalence.

## Networking

| Operation                         | Decision                                                                                                                                                                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Node IP predicates                | Suggest Result-returning NetAddress parsers. For isIP, branch on the parsed family and handle failure. Ordinary IP parsers reject zones such as fe80::1%eth0. Scoped IPv6 parsing is experimental. Keep a native exception when exact Node semantics matter.             |
| ipaddr.js, ip-cidr and cidr-tools | Restrict selected parsing and validation members. IpInterface preserves host bits in 192.168.1.42/24. IpNetwork.fromInterface normalizes to 192.168.1.0/24. IpNetwork.fromString rejects nonzero host bits. Keep set operations and nonstandard address syntax separate. |
| DNS                               | Dns.lookup uses the system resolver through NodeDns. Resolve and reverse use record queries. AddressResolver expects host and port together. Host parsing is separate. Leave resolver management, resolveAny and lookupService available.                                |
| TCP, TLS and UDP                  | Suggest NodeSocket, NodeSocketServer or NodeDatagramSocket only for the corresponding creation functions. Keep certificate inspection, settings, types and unrelated members available. These Effect services change resource ownership.                                 |

## Other packages

| Area                             | Decision                                                                                                                                                                                                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SQL and Redis                    | Target pool or client creation for mysql2, libSQL, PGlite, Node SQLite and Redis. Check scope, transactions and streaming before adoption. Node SQLite defaults to WAL. The Bun and React Native SQLite integrations need separate runtime policies. D1 requires a binding. |
| Serialization and versions       | Target YAML value parsing and printing, JSON5 parsing and selected SemVer helpers. Preserve document editing, revivers, loose versions and unsupported options using scoped exceptions. Range matching has different argument order and wildcard behavior.                  |
| Node and alternate runtimes      | The shared Node implementations also supply public platform adapters. Prefer public entry points. HTTP compression is narrower than zlib. An Undici dispatcher is not a general substitute for HTTP requests. Deno and Bun adapters need runtime-specific activation.       |
| Cloudflare and observability     | A Worker binding, OpenTelemetry exporter or span context can be required by an adapter. Do not replace them based on package names. CloudflareWorkflowEngine runs on Durable Objects.                                                                                       |
| Reactivity, UI, chat and tooling | Framework hooks, renderer hosts, gateway clients, Vite, compilers and test runners are dependencies of integrations. Keep their imports available.                                                                                                                          |
| AI clients                       | Provider capabilities, streaming, tool calls, credentials and error contracts vary. A provider package alone does not establish which SDK methods can migrate.                                                                                                              |

## Further review

The highest-value remaining checks are operation-level alternatives for existing whole-module rules such as fs, crypto and streams. For third-party APIs, investigate decimal.js against BigDecimal rounding, fast-json-patch against JsonPatch mutation semantics, and CSV libraries against Csv streaming and dialect options. These are leads only. Add a mapping after checking the installed implementation, accepted inputs, failure behavior, scope and a legitimate counterexample.
