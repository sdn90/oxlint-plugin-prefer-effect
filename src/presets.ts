import {
  adapters,
  operations,
  globals,
  methods,
  modules,
  owner,
  presets as catalog,
} from "./catalog.ts";
import { targetPolicy, type PresetOptions } from "./policy.ts";

export type { PresetOptions } from "./policy.ts";
type Setting = "error" | ["error", { allow: string[] }];
type Presets = { [P in keyof typeof catalog]: Partial<Record<keyof (typeof catalog)[P], Setting>> };
export function createPresets(options?: PresetOptions): Presets {
  const enabled = targetPolicy(options);
  const rules = new Map<string, { allow: string[]; active: boolean }>();
  for (const [key, target] of [...operations, ...globals, ...methods, ...modules, ...adapters]) {
    const rule = "effect/" + owner.get(key);
    const group = rules.get(rule) ?? { allow: [], active: false };
    rules.set(rule, group);
    if (adapters.has(key) || enabled(target)) group.active = true;
    else group.allow.push(key);
  }
  const result: Record<string, Record<string, Setting>> = {};
  for (const [name, group] of Object.entries(catalog)) {
    const preset: Record<string, Setting> = {};
    for (const rule of Object.keys(group)) {
      const { active, allow } = rules.get(rule)!;
      if (active) preset[rule] = allow.length ? ["error", { allow }] : "error";
    }
    result[name] = Object.freeze(preset);
  }
  return Object.freeze(result) as Presets;
}

export const presets = createPresets();
