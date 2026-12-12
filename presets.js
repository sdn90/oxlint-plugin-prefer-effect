import {
  adapters,
  operations,
  globals,
  methods,
  modules,
  owner,
  presets as catalog,
} from "./catalog.js";
import { targetPolicy } from "./policy.js";

export function createPresets(options) {
  const enabled = targetPolicy(options);
  const rules = new Map();
  for (const [key, target] of [...operations, ...globals, ...methods, ...modules, ...adapters]) {
    const rule = "effect/" + owner.get(key);
    if (!rules.has(rule)) rules.set(rule, { allow: [], active: false });
    const group = rules.get(rule);
    if (adapters.has(key) || enabled(target)) group.active = true;
    else group.allow.push(key);
  }
  const result = {};
  for (const [name, group] of Object.entries(catalog)) {
    const preset = {};
    for (const rule of Object.keys(group)) {
      const { active, allow } = rules.get(rule);
      if (active) preset[rule] = allow.length ? ["error", { allow }] : "error";
    }
    result[name] = Object.freeze(preset);
  }
  return Object.freeze(result);
}

export const presets = createPresets();
