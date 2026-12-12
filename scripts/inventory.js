import { audit } from "./audit.js";
import ts from "typescript";
import { builtinModules, createRequire } from "node:module";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { operations, globals, modules, methods, presets, owner } from "../src/catalog.js";
import pkg from "../package.json" with { type: "json" };

const { resolve } = createRequire(import.meta.url);
const files = new Map();
const versions = [];
for (const name of Object.keys(pkg.devDependencies)
  .filter((n) => n === "effect" || n.startsWith("@effect/"))
  .sort()) {
  const root = "node_modules/" + name;
  const manifest = JSON.parse(ts.sys.readFile(root + "/package.json"));
  versions.push(name + "@" + manifest.version);
  const entries = Object.keys(manifest.exports)
    .filter((k) => !k.includes("*") && !k.endsWith(".json"))
    .map((k) => k.replace(/^\./u, name));
  for (const file of readdirSync(root + "/dist", { recursive: true })) {
    if (file.endsWith(".js") && !file.split("/").includes("internal"))
      entries.push(name + "/" + file.slice(0, -3));
  }
  for (const entry of new Set(entries.sort())) {
    let path;
    try {
      path = resolve(entry).replace(/\.js$/u, ".d.ts");
    } catch (error) {
      if (error.code === "ERR_PACKAGE_PATH_NOT_EXPORTED") continue;
      throw error;
    }
    if (!existsSync(path)) throw new Error("Missing declarations for " + entry);
    files.set(entry, path);
  }
}
const program = ts.createProgram([...files.values()], {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.NodeNext,
  skipLibCheck: true,
  types: ["node"],
});
const checker = program.getTypeChecker();
const names = new Set(files.keys());
const values = new Map();
const members = new Set();
function index(key, path) {
  if (!values.has(key)) values.set(key, new Set());
  values.get(key).add(path);
}
const stability = new Map();
function rating(symbol, fallback) {
  const tags = symbol.getJsDocTags(checker);
  if (tags.some((tag) => tag.name === "deprecated")) return "deprecated";
  if (tags.some((tag) => tag.name === "internal")) return "internal";
  const label = tags.find((tag) => tag.name === "stability")?.text?.[0]?.text.trim();
  return label ?? fallback;
}
const lines = [];
for (const [entry, path] of files) {
  const source = program.getSourceFile(path);
  const symbol = checker.getSymbolAtLocation(source);
  const symbols = checker.getExportsOfModule(symbol);
  const moduleSource =
    ts.sys.readFile(path.replace("/dist/", "/src/").replace(/\.d\.ts$/u, ".ts")) ?? source.text;
  const doc = moduleSource.match(/\/\*\*[\s\S]*?\*\//u)?.[0];
  const level = doc?.match(/@stability\s+(\w+)/u)?.[1] ?? "unknown";
  stability.set(entry, level);
  const exports = symbols.map((s) => s.name).sort();
  for (const item of symbols) {
    const path = entry + "#" + item.name;
    const original = item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item;
    const itemLevel = rating(item, original === item ? level : rating(original, level));
    stability.set(path, itemLevel);
    names.add(path);
    index(item.name, path);
    for (const declaration of item.declarations ?? []) {
      if (!ts.isClassDeclaration(declaration) && !ts.isInterfaceDeclaration(declaration)) continue;
      for (const member of declaration.members) {
        if (!member.name || !ts.isIdentifier(member.name)) continue;
        if (
          ts.getCombinedModifierFlags(member) &
          (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)
        )
          continue;
        const full = path + "." + member.name.text;
        const memberSymbol = checker.getSymbolAtLocation(member.name);
        stability.set(full, memberSymbol ? rating(memberSymbol, itemLevel) : itemLevel);
        members.add(full);
        index(member.name.text, full);
      }
    }
  }
  lines.push([entry, exports.join(" ")].join("\t").trimEnd());
}
const mappings = [...operations, ...globals, ...modules, ...methods].sort();
for (const [native, target] of mappings) {
  if (!names.has(target)) throw new Error(`${native} suggests missing ${target}`);
}
const targets = Object.fromEntries(
  [...new Set(mappings.map(([, target]) => target))]
    .sort()
    .map((target) => [target, stability.get(target)]),
);
writeFileSync("src/targets.js", "export const targets = " + JSON.stringify(targets, null, 2) + ";\n");
writeFileSync(
  "docs/data/stability.tsv",
  "API\tStability\n" +
    [...stability]
      .map((row) => row.join("\t"))
      .sort()
      .join("\n") +
    "\n",
);
for (const name of Object.keys(pkg.devDependencies).filter(
  (name) => name === "effect" || name.startsWith("@effect/"),
)) {
  if (![...files.keys()].some((key) => key === name || key.startsWith(name + "/")))
    throw new Error("No entry points for " + name);
}
const candidates = new Map();
for (const source of program.getSourceFiles()) {
  const dom = source.fileName.endsWith("lib.dom.d.ts");
  if (!dom && !source.fileName.includes("/@types/node/")) continue;
  function record(owner, key) {
    const matches = values.get(key);
    if (!matches) return;
    if (!candidates.has(key)) candidates.set(key, new Set());
    candidates.get(key).add((dom ? "DOM:" : "Node:") + owner);
  }
  function visit(node) {
    if (ts.isInterfaceDeclaration(node) || ts.isClassDeclaration(node)) {
      for (const m of node.members) {
        if (m.name && ts.isIdentifier(m.name)) record(node.name?.text ?? "anonymous", m.name.text);
      }
    }
    if (ts.isFunctionDeclaration(node) && node.name) {
      let scope = node.parent;
      while (scope && !ts.isModuleDeclaration(scope)) scope = scope.parent;
      record(scope?.name.text ?? "global", node.name.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
audit(files, stability, mappings, values, candidates);
const builtins = builtinModules
  .filter((n) => !n.startsWith("_") && !modules.has(n) && !modules.has(n.replace(/^node:/u, "")))
  .sort();
writeFileSync("docs/data/members.txt", [...members].sort().join("\n") + "\n");
writeFileSync("docs/data/inventory.tsv", lines.join("\n") + "\n");
const review = [...candidates.keys()]
  .sort()
  .map((key) =>
    [key, [...candidates.get(key)].sort().join(" "), [...values.get(key)].sort().join(" ")].join(
      "\t",
    ),
  );
writeFileSync(
  "docs/data/review.tsv",
  "Member\tPlatform owners\tPossible Effect matches\n" + review.join("\n") + "\n",
);
writeFileSync(
  "docs/coverage.md",
  `# API coverage\n\n${versions.join(", ")}\n\n${files.size} entry points, ${names.size - files.size} exported names across entry points, including types and re-exports. See [inventory.tsv](data/inventory.tsv) and the ${members.size} directly declared public class and interface members in [members.txt](data/members.txt).\n\n[Module audit](data/audit.tsv) lists direct runtime imports, enforced mappings and name overlaps for every entry point. See [review decisions](audit.md) for compatibility limits.\n\n[Review candidates](data/review.tsv) share names with Effect exports. Name matches alone do not establish equivalent behavior.\n\nNode modules without a whole-module restriction include ${builtins.join(", ")}. Some have individual member restrictions.\n\n## ${mappings.length} native and package mappings\n\n| Preset | Rule | Restricted | Effect alternative | Stability |\n|---|---|---|---|---|\n${mappings
    .map(([native, target]) => {
      const rule = "effect/" + owner.get(native);
      const platform = Object.keys(presets).find((name) => rule in presets[name]);
      return (
        "| " +
        platform +
        " | " +
        rule +
        " | " +
        native +
        " | " +
        target +
        " | " +
        targets[target] +
        " |"
      );
    })
    .join("\n")}\n`,
);
console.log(
  files.size,
  "entry points,",
  names.size - files.size,
  "exports,",
  mappings.length,
  "verified targets,",
  candidates.size,
  "candidate names",
);

writeFileSync(
  "src/presets.d.ts",
  `export interface PresetOptions {
  stability?: "stable" | "unstable" | "experimental";
  packages?: "installed" | "all" | readonly string[];
  include?: readonly string[];
  exclude?: readonly string[];
  cwd?: string;
}
type Rules = ${JSON.stringify(presets, null, 2)};
type Presets = { [P in keyof Rules]: Partial<Record<keyof Rules[P], "error" | ["error", { allow: string[] }]>> };
export declare function createPresets(options?: PresetOptions): Presets;
export declare const presets: Presets;
`,
);
