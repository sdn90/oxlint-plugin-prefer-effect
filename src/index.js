import { targets } from "./targets.js";
import { Buffer } from "node:buffer";
import { presets } from "./presets.js";
import { inspectZod } from "./zod.js";
import { operations, adapters, globals, modules, methods, owner } from "./catalog.js";

const property = (node) => (node.computed ? node.property.value : node.property.name);
const literal = (node) =>
  node?.type === "Literal" && typeof node.value === "string" ? node.value : undefined;
const wrappers = new Set([
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
  "ChainExpression",
  "TSTypeAssertion",
]);
const hosts = new Set(["window", "globalThis", "self", "global"]);
const constructors = new Set([
  "Map",
  "Set",
  "Request",
  "Response",
  "URL",
  "Worker",
  "SharedWorker",
  "Headers",
  "WebSocket",
  "URLSearchParams",
  "ReadableStream",
  "WritableStream",
  "TransformStream",
  "XMLHttpRequest",
  "TextEncoderStream",
  "TextDecoderStream",
  "Intl.DateTimeFormat",
]);

const moduleName = (raw) => (raw === "node:sqlite" ? raw : raw?.replace(/^node:/u, ""));
const memberModules = new Set(
  [...modules.keys()].filter((key) => key.includes("#")).map((key) => key.split("#")[0]),
);
function moduleRoot(raw) {
  const name = moduleName(raw);
  if (name === "process") return "process";
  if (name === "effect/Effect") return "Effect";
  if (name === "effect") return "effect";
  if (memberModules.has(name)) return name + "#";
}

function access(name, key) {
  if (hosts.has(name) || name === "effect") return key;
  if (name === "util#" && key === "types") return "util/types#";
  if (name === "dns#" && key === "promises") return "dns/promises#";
  return name + (name.endsWith("#") ? "" : ".") + key;
}

function moduleSource(node, requires) {
  while (node && (wrappers.has(node.type) || node.type === "AwaitExpression"))
    node = node.expression ?? node.argument;
  if (node?.type === "ImportExpression") return literal(node.source);
  if (
    node?.type === "CallExpression" &&
    node.callee.type === "Identifier" &&
    node.callee.name === "require" &&
    requires.has(node.callee)
  )
    return literal(node.arguments[0]);
}

function binding(ref, requires) {
  const def = ref.resolved?.defs[0];
  if (!def) return ref.identifier.name;
  const source = def.parent?.source?.value;
  const spec = def.node;
  if (spec.type === "ImportNamespaceSpecifier" || spec.type === "ImportDefaultSpecifier") {
    return moduleRoot(source);
  }
  if (
    spec.type === "VariableDeclarator" &&
    spec.id.type === "Identifier" &&
    def.parent.kind === "const"
  ) {
    return moduleRoot(moduleSource(spec.init, requires));
  }
  if (spec.type === "ImportSpecifier") {
    const name = spec.imported.name ?? spec.imported.value;
    if (name === "performance" && moduleName(source) === "perf_hooks")
      return "perf_hooks#performance";
    if (name === "parse" && source === "json5") return "json5#parse";
    if (name === "promises" && (source === "dns" || source === "node:dns")) return "dns/promises#";
    if (name === "Buffer" && (source === "buffer" || source === "node:buffer")) return "Buffer";
    if (source === "effect" && name === "Effect") return "Effect";
    if (source === "effect/Effect") return "Effect." + name;
  }
  return undefined;
}

function lookup(name) {
  if (name.includes("#")) return modules.get(name);
  if (adapters.has(name)) return adapters.get(name);
  return globals.get(name);
}

function receiver(node) {
  if (node.type === "ArrayExpression") return "Array";
  if (node.type === "TemplateLiteral" || literal(node) !== undefined) return "String";
  if (node.type === "TSStringKeyword") return "String";
  if (node.type === "TSArrayType") return "Array";
}

function inspectMethod(node, type, report) {
  if (!type || node.parent.type !== "MemberExpression" || node.parent.object !== node) return;
  const name = type + "." + property(node.parent);
  if (methods.has(name)) report(node.parent, name, methods.get(name));
}

function inspect(node, name, report) {
  let match;
  while (name) {
    const parent = node.parent;
    if (wrappers.has(parent.type) || parent.type === "AwaitExpression") {
      node = parent;
      continue;
    }
    const target = lookup(name);
    if (
      target &&
      (!constructors.has(name) ||
        (parent.callee === node && ["NewExpression", "CallExpression"].includes(parent.type)))
    ) {
      match = [node, name, target];
    }
    if (parent.type !== "MemberExpression" || parent.object !== node) break;
    const key = property(parent);
    if (typeof key !== "string") break;
    name = access(name, key);
    node = parent;
  }
  if (match) return report(...match);
  if (node.parent.type !== "VariableDeclarator" || node.parent.id.type !== "ObjectPattern") return;
  for (const item of node.parent.id.properties) {
    if (item.type !== "Property") continue;
    const key = item.computed ? literal(item.key) : (item.key.name ?? item.key.value);
    if (!key) continue;
    const path = access(name, key);
    if (lookup(path)) report(item, path, lookup(path));
  }
}

function checkModule(node, raw, report) {
  if (!raw || node.importKind === "type" || node.exportKind === "type") return;
  const root = moduleRoot(raw);
  if (root && (node.type === "CallExpression" || node.type === "ImportExpression"))
    inspect(node, root, report);
  const specs = node.specifiers ?? [];
  if (specs.length && specs.every((s) => s.importKind === "type" || s.exportKind === "type"))
    return;
  const name = moduleName(raw);
  const key = /^(pg|jose)\//u.test(name) ? name.split("/")[0] : name;
  if (modules.has(key)) return report(node, key, modules.get(key));
  for (const spec of specs) {
    if (spec.importKind === "type" || spec.exportKind === "type") continue;
    if (spec.type !== "ImportSpecifier" && spec.type !== "ExportSpecifier") continue;
    const member = spec.imported ?? spec.local;
    const path = key + "#" + (member?.name ?? member?.value);
    if (modules.has(path)) report(spec, path, modules.get(path));
  }
}

function compatibleCall(node, name) {
  const call = node.parent;
  const args = call.type === "CallExpression" && call.callee === node ? call.arguments : [];
  const text = literal(args[0]);
  switch (name) {
    case "json5#parse":
      return args.length === 1 && args[0].type !== "SpreadElement";
    case "Uint8Array.fromBase64":
      return (
        args.length === 1 &&
        text !== undefined &&
        Buffer.from(text, "base64").toString("base64") === text
      );
    case "Uint8Array.fromHex":
      return (
        args.length === 1 &&
        text !== undefined &&
        text.length % 2 === 0 &&
        !/[^a-fA-F0-9]/u.test(text)
      );
    case "Number.parseInt":
    case "parseInt":
      return (
        (args.length === 1 ||
          (args.length === 2 && args[1].type === "Literal" && args[1].value === 10)) &&
        text !== undefined &&
        /^-?(?:0|[1-9][0-9]*)$/u.test(text) &&
        Number.isSafeInteger(Number(text))
      );
    case "Number.parseFloat":
    case "parseFloat":
      return (
        args.length === 1 &&
        text !== undefined &&
        /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/u.test(text) &&
        Number.isFinite(Number(text))
      );
    default:
      return true;
  }
}

const guidance = {
  "perf_hooks#performance.now": "Convert nanoseconds to milliseconds and check the time origin.",
  "performance.now": "Convert nanoseconds to milliseconds and check the time origin.",
  "net#isIP": "Check the Result and address family. Scoped IPv6 needs separate handling.",
  "net#isIPv4": "Check Result success for a boolean.",
  "net#isIPv6": "Check Result success. Scoped IPv6 needs separate handling.",
  "ipaddr.js#parse": "This parser accepts strict IP literals.",
  "ipaddr.js#parseCIDR": "Preserve host bits or normalize with IpNetwork.fromInterface.",
  "ip-cidr#isValidCIDR": "Check Result success. Verify accepted address formats.",
  "ip-cidr#isValidAddress": "Check Result success for strict IP literals.",
  "cidr-tools#parseCidr":
    "Normalize with IpNetwork.fromInterface before reading the address range.",
  "json5#parse": "Handle the Result.",
  "semver#parse": "Use strict versions and handle the Result.",
  "semver#satisfies": "Parse the range first and check prerelease behavior.",
};
function recommendation(target, name, shape) {
  if (adapters.has(name)) return "Keep this adapter at the runtime or external SDK boundary.";
  const [source, method] = target.split("#");
  const namespace = source
    .split("/")
    .at(-1)
    .replace(/-([a-z])/gu, (_, letter) => letter.toUpperCase());
  const alias = namespace[0].toUpperCase() + namespace.slice(1);
  const statement = `import * as ${alias} from "${source}"`;
  if (shape) {
    const note =
      name === "zod#parse"
        ? "Handle SchemaError instead of ZodError."
        : "Update success and failure handling for Effect Result.";
    const model =
      shape === "Struct" || shape === "Array"
        ? "Build the schema with Schema." + shape + "."
        : `Use Schema.${method}(Schema.${shape})(input).`;
    return statement + ". " + model + " " + note;
  }
  return statement + ".";
}
const files = new WeakMap();
function makeRule(rule) {
  return {
    meta: {
      type: "suggestion",
      schema: [
        {
          type: "object",
          properties: { allow: { type: "array", items: { type: "string" }, uniqueItems: true } },
          additionalProperties: false,
        },
      ],
    },
    create(context) {
      const allow = new Set(context.options[0]?.allow);
      const program = context.sourceCode.ast;
      let reporters = files.get(program);
      const first = !reporters;
      if (first) {
        reporters = new Map();
        files.set(program, reporters);
      }
      reporters.set(rule, (node, name, target, shape) => {
        if (allow.has(name) || !compatibleCall(node, name)) return;
        const suggestion = target.replace("#", ".");
        const level = targets[target];
        const label = level && level !== "stable" ? " (" + level + ")" : "";
        const note =
          guidance[name] ??
          (target === "effect/net/Dns#Dns" ? "Provide NodeDns.layer on Node." : "");
        context.report({
          node,
          message:
            `${name} is restricted. Use ${suggestion}${label}. ${recommendation(target, name, shape)} ${note}`.trimEnd(),
        });
      });
      if (!first) return {};
      function report(node, name, target, shape) {
        const emit = reporters.get(owner.get(name)) ?? reporters.get("effect-native");
        emit?.(node, name, target, shape);
      }
      const check = (node) => checkModule(node, literal(node.source), report);
      return {
        ArrayExpression(node) {
          inspectMethod(node, "Array", report);
        },
        TemplateLiteral(node) {
          inspectMethod(node, "String", report);
        },
        Literal(node) {
          inspectMethod(node, receiver(node), report);
        },
        ImportDeclaration: check,
        ExportAllDeclaration: check,
        ExportNamedDeclaration: check,
        ImportExpression: check,
        MetaProperty(node) {
          if (node.meta.name === "import") inspect(node, "import.meta", report);
        },
        ThrowStatement(node) {
          const expr = node.argument;
          if (
            expr.type === "NewExpression" &&
            expr.callee.type === "Identifier" &&
            expr.callee.name === "Error" &&
            context.sourceCode.isGlobalReference(expr.callee)
          ) {
            report(node, "throw new Error", globals.get("throw new Error"));
          }
        },
        "Program:exit"() {
          const scopes = context.sourceCode.scopeManager.scopes;
          if (reporters.has("prefer-effect-schema") || reporters.has("effect-native")) {
            inspectZod(scopes, (node, key, shape) => report(node, key, operations.get(key), shape));
          }
          const requires = new Set();
          for (const scope of scopes) {
            for (const ref of scope.references) {
              if (ref.identifier.name === "require" && !ref.resolved?.defs.length)
                requires.add(ref.identifier);
            }
          }
          for (const scope of scopes) {
            for (const ref of scope.references) {
              if (!ref.isRead()) continue;
              const root = binding(ref, requires);
              if (!root) {
                const def = ref.resolved?.defs[0];
                const type = receiver(def?.name?.typeAnnotation?.typeAnnotation ?? {});
                inspectMethod(ref.identifier, type, report);
                continue;
              }
              const node = ref.identifier;
              if (
                root === "require" &&
                node.parent.type === "CallExpression" &&
                node.parent.callee === node
              ) {
                checkModule(node.parent, literal(node.parent.arguments[0]), report);
              } else {
                inspect(node, root, report);
              }
            }
          }
        },
      };
    },
  };
}
const rules = Object.fromEntries(
  [...new Set(owner.values()), "effect-native"].map((rule) => [rule, makeRule(rule)]),
);
export { presets };
export default {
  meta: { name: "effect" },
  rules,
  configs: Object.fromEntries(Object.entries(presets).map(([name, rules]) => [name, { rules }])),
};
