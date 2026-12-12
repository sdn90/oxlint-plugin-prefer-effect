# Changelog

## 0.7.0-rc.2

- Delegate overlapping native API checks to Effect TSGo. Enable its `effectNative` preset alongside `strict`.
- Remove the standalone Promise checker and its TSRS dependency. The plugin no longer follows Promise aliases through TypeScript signatures or reports advisory findings. TSGo checks Promise combinators in selected Effect contexts.

## 0.7.0-rc.1

- Rename the local package to `oxlint-plugin-prefer-effect`. Replace the previous local tarball dependency, preset imports and plugin specifier. Keep the `effect/` rule prefix. The previous name on npm belongs to another project.
- Recommend Effect Schema for simple Zod 4 validation. Skip shared schemas and observable Zod error handling.
- Include namespace imports and migration guidance in diagnostics.
- Add corpus and package checks. License the plugin under MIT.

## 0.6.0

- Narrow encoding, number, JSON, Node HTTP and performance checks in the local build.
