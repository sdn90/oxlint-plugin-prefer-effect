import { isBuiltin } from "node:module";
import { writeFileSync } from "node:fs";
import ts from "typescript";

export function audit(
  files: Map<string, string>,
  stability: Map<string, string>,
  mappings: [string, string][],
  values: Map<string, Set<string>>,
  candidates: Map<string, Set<string>>,
) {
  const rows = new Map<
    string,
    { mapped: string[]; builtins: Set<string>; dependencies: Set<string>; overlap: Set<string> }
  >();
  for (const [entry, path] of files) {
    const source = ts.sys.readFile(path.replace(/\.d\.ts$/u, ".js"));
    const row = {
      mapped: [],
      builtins: new Set<string>(),
      dependencies: new Set<string>(),
      overlap: new Set<string>(),
    };
    for (const { fileName } of ts.preProcessFile(source!, true, true).importedFiles) {
      if (
        fileName.startsWith(".") ||
        fileName.startsWith("#") ||
        /^(effect(\/|$)|@effect\/)/u.test(fileName)
      )
        continue;
      if (isBuiltin(fileName)) row.builtins.add(fileName.replace(/^node:/u, ""));
      else row.dependencies.add(fileName);
    }
    rows.set(entry, row);
  }
  for (const [key, target] of mappings) rows.get(target.split("#")[0]!)!.mapped.push(key);
  for (const key of candidates.keys()) {
    for (const target of values.get(key)!) rows.get(target.split("#")[0]!)!.overlap.add(key);
  }
  const lines = [
    "Entry point\tStability\tRestricted APIs\tNode imports\tExternal imports\tDOM or Node name matches",
  ];
  for (const [entry, row] of rows) {
    lines.push(
      [
        entry,
        stability.get(entry),
        ...Object.values(row).map((items) => [...items].sort().join(" ") || "-"),
      ].join("\t"),
    );
  }
  writeFileSync("docs/data/audit.tsv", lines.join("\n") + "\n");
}
