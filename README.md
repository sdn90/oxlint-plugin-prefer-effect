# oxlint-plugin-effect

Restrict Node and browser APIs in code that uses Effect. The plugin is ESM with no runtime dependencies. It runs in Oxlint and Vite+. The [catalog](coverage.md) lists the alternatives checked against Effect 4.2.1.

## Use

Run `pnpm install --frozen-lockfile`, `pnpm check` and `pnpm pack` here. In a consumer, install the resulting archive with `pnpm add -D ./vendor/oxlint-plugin-effect-0.1.0.tgz`. Copy the archive into the consumer first. Bump the package version before replacing it.

Put these settings in your Oxlint config or under Vite+ `lint`.

```json
{
  "jsPlugins": [{ "name": "effect", "specifier": "oxlint-plugin-effect" }],
  "overrides": [
    {
      "files": ["src/**/*.ts"],
      "rules": { "effect/effect-native": "error" }
    },
    {
      "files": ["src/worker.ts"],
      "rules": {
        "effect/effect-native": ["error", { "allow": ["Effect.runPromise"] }]
      }
    }
  ]
}
```

Allow entries match exact catalog keys. For whole-module checks use the bare module name, such as `fs/promises`. For named imports use `util#promisify`. The rule also restricts `Effect.promise`, `Effect.tryPromise` and `Effect.runPromise` unless allowed. The consumer controls all file exceptions.

## Coverage

The rule uses lexical bindings, static member access, one-level destructuring, imports, re-exports, literal dynamic imports and direct global require calls. It checks array and string literals and direct parameter annotations. Run Effect TSGo’s strict preset alongside it for inferred types. Dynamic keys, arbitrary alias chains and object provenance require review. Type-only imports are allowed.

Mappings point to migration targets. Review lifetime, errors, result types, encoding, mutation and cancellation before changing a call. For example, Promise.allSettled needs per-operation exit handling, while Promise.race needs first completion including failure. A module restriction such as crypto applies to the whole module even when a particular operation still needs an adapter. Keep platform-required operations in narrowly scoped overrides. There are no automatic fixes.

## Maintain

`pnpm inventory` reads the installed declarations for each direct Effect package, checks every target, and refreshes the inventory, name-match candidates and coverage report. The inventory counts top-level exports per module, including aliases and types. Name matches in DOM and Node declarations are leads for review. To extend coverage, confirm behavior in the installed source, add a catalog mapping and test both a violation and a legitimate use in real Oxlint. Run `pnpm check` after dependency updates.
