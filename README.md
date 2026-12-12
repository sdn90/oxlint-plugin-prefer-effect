# oxlint-plugin-prefer-effect

Oxlint rules that flag native Node, Web and library APIs in code that uses [Effect](https://effect.website), and name the Effect module to use instead.

> **Status:** `0.7.0-rc.2` is not on npm yet. The install commands below target the `next` dist-tag the prerelease will be published under.

```ts
import { z } from "zod";

export const readId = (input: unknown) => z.string().parse(input);
```

```text
effect(prefer-effect-schema): zod#parse is restricted. Use effect/Schema.decodeUnknownSync. import * as Schema from "effect/Schema". Use Schema.decodeUnknownSync(Schema.String)(input). Handle SchemaError instead of ZodError.
```

Each diagnostic names the replacement, its import and a migration hint. There are no automatic fixes.

## Install

Requires Node.js 24 or newer, Oxlint with JS plugin support (tested with 1.94.0) and `effect` installed in the project.

```sh
npm install --save-dev oxlint oxlint-plugin-prefer-effect@next
```

```sh
pnpm add -D oxlint oxlint-plugin-prefer-effect@next
```

## Quickstart

Create `oxlint.config.ts`:

```ts
import { defineConfig } from "oxlint";
import { presets } from "oxlint-plugin-prefer-effect/presets";

export default defineConfig({
  jsPlugins: [{ name: "effect", specifier: "oxlint-plugin-prefer-effect" }],
  rules: presets.core,
});
```

Then run `npx oxlint` or `pnpm exec oxlint`.

## Presets

Each preset is an independent rule map. Spread the ones each part of your codebase runs on.

| Preset       | Covers                                                                               |
| ------------ | ------------------------------------------------------------------------------------ |
| `core`       | Date parsing, Promise helpers, collections, schema, errors and dependency boundaries |
| `web`        | Requests, responses, streams, URL and Web Crypto                                     |
| `browser`    | DOM, storage, browser workers, clipboard, geolocation and permissions                |
| `node`       | Built-in modules, networking, process and Node utilities                             |
| `cloudflare` | Direct Worker binding and socket access                                              |
| `testing`    | Named Vitest `it` imports in Effect test suites                                      |
| `strict`     | All of the above                                                                     |

```ts
import { defineConfig } from "oxlint";
import { presets } from "oxlint-plugin-prefer-effect/presets";

export default defineConfig({
  jsPlugins: [{ name: "effect", specifier: "oxlint-plugin-prefer-effect" }],
  overrides: [
    { files: ["src/**/*.ts"], rules: presets.core },
    { files: ["src/frontend/**/*.ts"], rules: { ...presets.web, ...presets.browser } },
    { files: ["scripts/**/*.ts"], rules: { ...presets.core, ...presets.node } },
    {
      files: ["src/worker/**/*.ts"],
      rules: {
        ...presets.web,
        ...presets.cloudflare,
        "effect/restrict-promise-boundaries": ["error", { allow: ["Effect.runPromise"] }],
        "effect/restrict-worker-bindings": ["error", { allow: ["cloudflare:workers#env"] }],
      },
    },
  ],
});
```

Every rule also works alone, for example `"effect/prefer-clock": "error"`, or `"off"` after spreading a preset. An explicit entry replaces the preset's options for that rule, including the `allow` list the preset generates for disabled targets. A bare `"error"` therefore enables every mapping of that rule regardless of stability or installed packages. The legacy aggregate rule `effect/effect-native` enables every check at once.

### Allow lists

`allow` entries are exact catalog keys:

- a whole module by its bare name: `events`
- a named import: `util#promisify`, `net#isIP`
- a global or member: `Effect.runPromise`

`restrict-promise-boundaries` flags `Effect.promise`, `Effect.tryPromise` and `Effect.runPromise` unless allowed, so allow them only at the runtime edge.

## Stability and packages

The default `presets` export recommends only **stable** Effect APIs from packages **installed** in the current project. Without `effect` installed, almost nothing is reported. Mappings to packages you have not installed, such as `@effect/platform-node`, are disabled. Use `createPresets` to change this:

```ts
import { createPresets } from "oxlint-plugin-prefer-effect/presets";

const presets = createPresets({
  stability: "unstable",
  packages: "installed",
  include: ["@effect/platform-cloudflare/CloudflareTracer"],
  exclude: ["effect/http/HttpClient"],
});
```

| Option      | Values                                                         | Default         |
| ----------- | -------------------------------------------------------------- | --------------- |
| `stability` | `"stable"`, `"unstable"` or `"experimental"`                   | `"stable"`      |
| `packages`  | `"installed"`, `"all"` or a list of package names              | `"installed"`   |
| `include`   | Modules, their descendants or `module#export` to enable anyway | `[]`            |
| `exclude`   | Targets to always disable                                      | `[]`            |
| `cwd`       | Directory whose `package.json` resolves installed packages     | `process.cwd()` |

Package eligibility applies first. Then the stability threshold applies, and `include` can lift it for specific targets. `exclude` always wins. Unknown, internal and deprecated targets stay disabled. A package list such as `["@effect/vitest"]` always includes core `effect`. `"all"` also recommends packages you have not installed.

For example, the Web `Request` constructor maps to `effect/http/HttpClientRequest`, which is unstable, so the presets enable it only with `stability: "unstable"` or an `include` entry. The [coverage report](docs/coverage.md) lists every mapping and its rating, checked against Effect 4.2.1.

## Using Effect TSGo

[Effect TSGo](https://github.com/Effect-TS/tsgo/blob/main/docs/README.md) provides type-aware rules for native APIs. After setting up the patched linter, import `{ strict, effectNative }` from `@effect/tsgo/oxlint-presets` and add `extends: [strict, effectNative]` to the quickstart config. Both run in the same Oxlint pass.

We leave global fetch, logging, JSON, timers, Promise construction and selected Node imports to Effect TSGo. Its Promise combinator checks apply in specific Effect contexts. This plugin covers additional operations such as `Promise.withResolvers`, Node socket members and Zod validation. Without Effect TSGo, its checks stay absent. The ownership split was tested with `@effect/tsgo@0.76.2`.

## Boundaries and false positives

The plugin prefers missing a migration to recommending a wrong one.

- **Resolution is lexical.** It follows imports, re-exports, literal dynamic imports, direct `require` calls, const aliases, one-level destructuring, static member access, array and string literals and direct parameter annotations. It does not follow dynamic keys, longer alias chains or inferred types. Type-only imports are allowed.
- **Ambiguous calls are skipped.** `atob` and `btoa` are not flagged. Byte decoders need a canonical Base64 or hex literal. Number parsing needs a complete decimal literal. JSON5 calls with revivers are skipped. The performance rule covers `performance.now` only.
- **Zod.** `prefer-effect-schema` flags simple Zod 4 validation of strings, booleans, finite numbers, and arrays and objects of them, imported from `zod`, `zod/v4` or `zod/v4/classic`. It skips shared SDK schemas, refinements and `safeParse` results whose errors escape. It assumes the root `zod` import is v4. Turn it off for Zod 3 projects and for adapters that must preserve Zod errors.
- **Module rules are coarse.** Restricting `events` covers the whole module even if one operation still needs a native adapter. Keep such code in a narrow override with an `allow` list.
- **A mapping is a migration target, not a drop-in.** Check lifetime, errors, result types, encoding, mutation and cancellation before changing a call.

## Contributing

```sh
pnpm install --frozen-lockfile
pnpm check            # refresh inventory, typecheck, run tests and lint
pnpm test             # run the TypeScript tests directly with Node
pnpm build            # emit ESM and declarations into dist/
pnpm check:corpus     # run selected rules over installed Effect sources
pnpm check:pack       # verify the published file list
pnpm check:packages   # compare packages with the Effect v4 API reference (network)
```

Node strips types from source, scripts and tests during development. Use erasable TypeScript syntax and explicit `.ts` imports. TSRS checks the project. Tests use `node --test` and run real Oxlint against generated configs. The prepack hook runs `tsc` so consumers load JavaScript and declarations from `dist/`. CI runs on Node 24 and 26.13.1.

Before adding a mapping, check the Effect TSGo diagnostics and exercise the call with its native preset. Leave matching operations to TSGo. Then confirm the behavior in the installed Effect source, add it to `src/catalog.ts`, and test a violation and a legitimate use in Oxlint. `pnpm inventory` regenerates `src/targets.ts`, `docs/coverage.md` and the inventory files from the installed Effect declarations. Commit the results.

See the [changelog](CHANGELOG.md) for migration notes.

## License

[MIT](LICENSE)
