import { writeFileSync } from "node:fs";
import { adapters, owner, presets } from "../src/catalog.ts";
import { examples } from "./rule-examples.ts";

const code = (text: string) => "`" + text + "`";

export function writeRules(mappings: [string, string][], stability: ReadonlyMap<string, string>) {
  const groups = Object.entries(presets).filter(([name]) => name !== "strict");
  const lines = [
    "# Rule reference",
    "Use these rules alongside [Effect TSGo](../README.md#run-both). Search this page by API, import or rule name. Each snippet shows code that triggers the rule when enabled. Review the suggested migration before changing behavior.",
    groups.map(([name]) => "[" + name + "](#" + name + ")").join(" · ") + " · [Legacy](#legacy)",
    "## Configuration",
    "Use the preset for each environment. Presets recommend stable APIs in installed packages by default. The strict preset combines all six groups and respects the same filters. Boundary restrictions apply regardless of stability.",
    "To include unstable and experimental targets across all packages, use the following settings.",
    '```ts\nimport { createPresets } from "oxlint-plugin-prefer-effect/presets";\n\nconst presets = createPresets({ stability: "experimental", packages: "all" });\n```',
    "To make an exception, use an exact key from the first column in a file override. A key like `net#isIP` means the isIP export of net or node:net. A target like `effect/Array#get` means the get export of effect/Array.",
    '```json\n{\n  "files": ["src/runtime.ts"],\n  "rules": {\n    "effect/restrict-promise-boundaries": ["error", { "allow": ["Effect.runPromise"] }]\n  }\n}\n```',
    "An explicit rule setting replaces preset options, including generated exclusions. Setting a rule to `error` enables every key for that rule. Use `off` to disable it.",
  ];
  const all = [...mappings, ...adapters];
  for (const [group, rules] of [
    ...groups,
    ["legacy", { "effect/effect-native": "error" }] as const,
  ]) {
    lines.push("## " + group);
    const names = (Object.keys(rules) as (keyof typeof examples)[]).sort();
    lines.push(names.map((name) => "[" + name.slice(7) + "](#" + name.slice(7) + ")").join(" · "));
    for (const name of names) {
      const id = name.slice(7);
      const [snippet, note] = examples[name];
      lines.push(
        "### " + id,
        code(name) + " · [Back to " + group + "](#" + group + ")",
        "```ts\n" + snippet + "\n```",
        note,
      );
      if (group === "legacy") continue;
      const rows = new Map<string, string[]>();
      for (const [key, target] of all) {
        if (owner.get(key) !== id) continue;
        const keys = rows.get(target) ?? [];
        keys.push(code(key));
        rows.set(target, keys);
      }
      lines.push(
        [
          "| Restricted API / allow key | Migration target | Stability |",
          "| --- | --- | --- |",
          ...[...rows].map(([target, keys]) => {
            const level = stability.get(target);
            return (
              "| " +
              keys.join(", ") +
              " | " +
              (level ? code(target) : target) +
              " | " +
              (level ?? "boundary") +
              " |"
            );
          }),
        ].join("\n"),
      );
    }
  }
  writeFileSync("docs/rules.md", lines.join("\n\n") + "\n");
}
