# oxlint-plugin-prefer-effect

**Use this plugin alongside [Effect TSGo](https://github.com/Effect-TS/tsgo).** TSGo checks how you use Effect and catches common native APIs. This plugin suggests Effect alternatives for additional Node.js, Web and third-party APIs. Both run in one Oxlint pass.

[Rule reference](docs/rules.md) · [Configuration](docs/rules.md#configuration) · [API coverage](docs/coverage.md)

## Which tool catches what?

| In your code | Effect TSGo (`effecttsgo/`) | This plugin (`effect/`)                                              |
| ------------ | --------------------------- | -------------------------------------------------------------------- |
| Promises     | `new Promise(...)`          | `Promise.withResolvers()` → `Deferred.make`                          |
| Time         | `Date.now()`                | `performance.now()` → `Clock.monotonicTimeNanos`                     |
| HTTP         | `fetch(url)`                | `new Request(url)` → `HttpClientRequest`                             |
| Parsing      | `JSON.parse(text)`          | `z.string().safeParse(input).success` → `Schema.decodeUnknownResult` |
| Node.js      | `import "node:fs"`          | `isIP` from `node:net` → `NetAddress.ipFromString`                   |

These are migration suggestions. For example, the clock returns nanoseconds where `performance.now()` returns milliseconds.

TSGo uses TypeScript types. This plugin follows imports, local bindings and syntax. Installing this plugin alone won’t enable TSGo’s checks.

## Run both

Requires Node.js 24+ and an Effect project. Follow the [Effect TSGo Oxlint setup](https://github.com/Effect-TS/tsgo/blob/main/docs/README.md) first.

The prerelease is unpublished. Once available, install it with `pnpm add -D oxlint-plugin-prefer-effect@next` or `npm i -D oxlint-plugin-prefer-effect@next`.

In `oxlint.config.ts`, keep both TSGo presets. **`strict` alone omits `effectNative`.**

```ts
import { effectNative, strict } from "@effect/tsgo/oxlint-presets";
import { defineConfig } from "oxlint";
import { presets } from "oxlint-plugin-prefer-effect/presets";

export default defineConfig({
  extends: [strict, effectNative],
  jsPlugins: [{ name: "effect", specifier: "oxlint-plugin-prefer-effect" }],
  rules: presets.core,
  overrides: [
    { files: ["server/**/*.ts"], rules: presets.node },
    { files: ["client/**/*.ts"], rules: { ...presets.web, ...presets.browser } },
  ],
});
```

Run `pnpm exec oxlint --type-aware` with the patched linter. Use `presets.cloudflare` for Workers and `presets.testing` for Effect tests. This plugin’s `presets.strict` combines all six presets.

## What a suggestion looks like

For this Zod 4 check, `effect/prefer-effect-schema` suggests the Effect import and decoder.

```ts
import { z } from "zod";

export const isId = (input: unknown) => z.string().safeParse(input).success;
```

```ts
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";

const decodeId = Schema.decodeUnknownResult(Schema.String);
export const isId = (input: unknown) => Result.isSuccess(decodeId(input));
```

Both functions return a boolean. Keep Zod where callers depend on `ZodError`. The plugin skips shared SDK schemas and custom refinements. It never autofixes a migration.

## Choose which suggestions to see

By default, presets suggest **stable APIs in installed packages**. The HTTP and IP examples above require unstable APIs. Replace the `presets` import in the config with this to enable them.

```ts
import { createPresets } from "oxlint-plugin-prefer-effect/presets";

const presets = createPresets({ stability: "unstable" });
```

Use `stability: "experimental"` for all three stability levels. Set `packages: "all"` to suggest packages you haven’t installed. Use `include` or `exclude` for individual modules or exports. See the [full mapping table](docs/coverage.md) for exact names and stability.

To allow `Effect.runPromise` only in your entry point, append this object to the end of `overrides`. Explicit rule settings replace the preset’s options.

```ts
{
  files: ["server/main.ts"],
  rules: {
    "effect/restrict-promise-boundaries": ["error", { allow: ["Effect.runPromise"] }],
  },
}
```

## Contributing

Run `pnpm install --frozen-lockfile` and `pnpm check`. Before adding a mapping to [the catalog](src/catalog.ts), verify that Effect TSGo leaves the example alone. Add a flagged example and migration note to [the examples](scripts/rule-examples.ts) for each new rule. Test both a violation and a legitimate use. Run `pnpm inventory` to regenerate the reference. Run `pnpm check:corpus` and `pnpm check:pack` before submitting.

[Changelog](CHANGELOG.md) · [MIT license](LICENSE)
