import { createRequire } from "node:module";
import { resolve } from "node:path";
import { targets } from "./targets.ts";

export interface PresetOptions {
  stability?: "stable" | "unstable" | "experimental";
  packages?: "installed" | "all" | readonly string[];
  include?: readonly string[];
  exclude?: readonly string[];
  cwd?: string;
}
const levels = ["stable", "unstable", "experimental"];
const matches = (target: string, list: readonly string[]) =>
  list.some(
    (name) => target === name || target.startsWith(name + "/") || target.startsWith(name + "#"),
  );

export function targetPolicy({
  stability = "stable",
  packages = "installed",
  include = [],
  exclude = [],
  cwd = process.cwd(),
}: PresetOptions = {}) {
  const threshold = levels.indexOf(stability);
  if (threshold < 0) throw new TypeError("Invalid stability: " + stability);
  if (packages !== "installed" && packages !== "all" && !Array.isArray(packages))
    throw new TypeError("Invalid packages option");
  const consumer = createRequire(resolve(cwd, "package.json"));
  const installed = new Set();
  if (packages === "installed") {
    for (const name of new Set(Object.keys(targets).map(packageName))) {
      try {
        consumer.resolve(name + "/package.json");
        installed.add(name);
      } catch (error) {
        if (!(error instanceof Error && "code" in error) || error.code !== "MODULE_NOT_FOUND")
          throw error;
      }
    }
  }
  return function enabled(target: string) {
    const level = levels.indexOf(targets[target] ?? "");
    if (level < 0 || matches(target, exclude)) return false;
    const name = packageName(target);
    if (packages === "installed" && !installed.has(name)) return false;
    if (Array.isArray(packages) && name !== "effect" && !packages.includes(name)) return false;
    return level <= threshold || matches(target, include);
  };
}
function packageName(target: string) {
  return target
    .split("#")[0]!
    .split("/")
    .slice(0, target.startsWith("@") ? 2 : 1)
    .join("/");
}
