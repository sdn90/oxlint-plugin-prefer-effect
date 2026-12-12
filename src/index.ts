import type { CreateRule, ESTree, Reference } from "@oxlint/plugins";
import { targets } from "./targets.ts";
import { Buffer } from "node:buffer";
import { presets } from "./presets.ts";
import { inspectZod } from "./zod.ts";
import { operations, adapters, globals, modules, methods, owner } from "./catalog.ts";

type Node = ESTree.Node;
type Report = (node: Node, name: string, target: string | undefined, shape?: string) => void;
type ModuleNode =
  | ESTree.ImportDeclaration
  | ESTree.ExportNamedDeclaration
  | ESTree.ExportAllDeclaration
  | ESTree.ImportExpression;

const property = (node: ESTree.MemberExpression) =>
  node.computed ? literal(node.property) : node.property.name;
const literal = (node: Node | null | undefined) =>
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

const moduleName = (raw: string) => (raw === "node:sqlite" ? raw : raw.replace(/^node:/u, ""));
const memberModules = new Set(
  [...modules.keys()].filter((key) => key.includes("#")).map((key) => key.split("#")[0]),
);
function moduleRoot(raw: string | undefined) {
  if (!raw) return;
  const name = moduleName(raw);
  if (name === "process") return "process";
  if (name === "effect/Effect") return "Effect";
  if (name === "effect") return "effect";
  if (memberModules.has(name)) return name + "#";
}

function access(name: string, key: string) {
  if (hosts.has(name) || name === "effect") return key;
  if (name === "util#" && key === "types") return "util/types#";
  if (name === "dns#" && key === "promises") return "dns/promises#";
  return name + (name.endsWith("#") ? "" : ".") + key;
}

function moduleSource(node: Node | null, requires: ReadonlySet<Node>) {
  while (node && (wrappers.has(node.type) || node.type === "AwaitExpression")) {
    if (node.type === "AwaitExpression") node = node.argument;
    else if ("expression" in node && typeof node.expression === "object") node = node.expression;
    else break;
  }
  if (node?.type === "ImportExpression") return literal(node.source);
  if (
    node?.type === "CallExpression" &&
    node.callee.type === "Identifier" &&
    node.callee.name === "require" &&
    requires.has(node.callee)
  )
    return literal(node.arguments[0]);
}

function binding(ref: Reference, requires: ReadonlySet<Node>) {
  const def = ref.resolved?.defs[0];
  if (!def) return ref.identifier.name;
  const source = def.parent?.type === "ImportDeclaration" ? def.parent.source.value : undefined;
  const spec = def.node;
  if (spec.type === "ImportNamespaceSpecifier" || spec.type === "ImportDefaultSpecifier") {
    return moduleRoot(source);
  }
  if (
    spec.type === "VariableDeclarator" &&
    spec.id.type === "Identifier" &&
    def.parent?.type === "VariableDeclaration" &&
    def.parent.kind === "const"
  ) {
    return moduleRoot(moduleSource(spec.init, requires));
  }
  if (spec.type === "ImportSpecifier") {
    const name = spec.imported.type === "Identifier" ? spec.imported.name : spec.imported.value;
    if (name === "performance" && source && moduleName(source) === "perf_hooks")
      return "perf_hooks#performance";
    if (name === "parse" && source === "json5") return "json5#parse";
    if (name === "promises" && (source === "dns" || source === "node:dns")) return "dns/promises#";
    if (name === "Buffer" && (source === "buffer" || source === "node:buffer")) return "Buffer";
    if (source === "effect" && name === "Effect") return "Effect";
    if (source === "effect/Effect") return "Effect." + name;
  }
  return undefined;
}

function lookup(name: string) {
  if (name.includes("#")) return modules.get(name);
  if (adapters.has(name)) return adapters.get(name);
  return globals.get(name);
}

function receiver(node: Node | null | undefined) {
  if (!node) return;
  if (node.type === "ArrayExpression") return "Array";
  if (node.type === "TemplateLiteral" || literal(node) !== undefined) return "String";
  if (node.type === "TSStringKeyword") return "String";
  if (node.type === "TSArrayType") return "Array";
}

function inspectMethod(node: Node, type: string | undefined, report: Report) {
  if (!type || node.parent?.type !== "MemberExpression" || node.parent.object !== node) return;
  const name = type + "." + property(node.parent);
  if (methods.has(name)) report(node.parent, name, methods.get(name));
}

function inspect(node: Node, name: string, report: Report) {
  let match: [Node, string, string] | undefined;
  while (name) {
    const parent: Node | null = node.parent;
    if (!parent) break;
    if (wrappers.has(parent.type) || parent.type === "AwaitExpression") {
      node = parent;
      continue;
    }
    const target = lookup(name);
    if (
      target &&
      (!constructors.has(name) ||
        ((parent.type === "NewExpression" || parent.type === "CallExpression") &&
          parent.callee === node))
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
  if (node.parent?.type !== "VariableDeclarator" || node.parent.id.type !== "ObjectPattern") return;
  for (const item of node.parent.id.properties) {
    if (item.type !== "Property") continue;
    const key =
      !item.computed && item.key.type === "Identifier" ? item.key.name : literal(item.key);
    if (!key) continue;
    const path = access(name, key);
    if (lookup(path)) report(item, path, lookup(path));
  }
}

function isTypeOnly(node: Node) {
  return (
    ("importKind" in node && node.importKind === "type") ||
    ("exportKind" in node && node.exportKind === "type")
  );
}
function checkModule(
  node: ModuleNode | ESTree.CallExpression,
  raw: string | undefined,
  report: Report,
) {
  if (!raw || isTypeOnly(node)) return;
  const root = moduleRoot(raw);
  if (root && (node.type === "CallExpression" || node.type === "ImportExpression"))
    inspect(node, root, report);
  const specs = "specifiers" in node ? node.specifiers : [];
  if (specs.length && specs.every(isTypeOnly)) return;
  const name = moduleName(raw);
  const key = /^(pg|jose)\//u.test(name) ? name.split("/")[0]! : name;
  if (modules.has(key)) return report(node, key, modules.get(key));
  for (const spec of specs) {
    if (isTypeOnly(spec)) continue;
    if (spec.type !== "ImportSpecifier" && spec.type !== "ExportSpecifier") continue;
    const member = spec.type === "ImportSpecifier" ? spec.imported : spec.local;
    const path = key + "#" + (member.type === "Identifier" ? member.name : member.value);
    if (modules.has(path)) report(spec, path, modules.get(path));
  }
}

function compatibleCall(node: Node, name: string) {
  const call = node.parent;
  const args = call?.type === "CallExpression" && call.callee === node ? call.arguments : [];
  const text = literal(args[0]);
  switch (name) {
    case "json5#parse":
      return args.length === 1 && args[0]?.type !== "SpreadElement";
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
          (args.length === 2 && args[1]?.type === "Literal" && args[1].value === 10)) &&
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

const guidance: Record<string, string> = {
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
function recommendation(target: string, name: string, shape?: string) {
  if (adapters.has(name)) return "Keep this adapter at the runtime or external SDK boundary.";
  const [source = "", method] = target.split("#");
  const namespace = source
    .split("/")
    .at(-1)!
    .replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase());
  const alias = namespace.charAt(0).toUpperCase() + namespace.slice(1);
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
const files = new WeakMap<ESTree.Program, Map<string, Report>>();
function makeRule(rule: string): CreateRule {
  return {
    meta: {
      type: "suggestion",
      docs: {
        url: `https://github.com/sdn90/oxlint-plugin-prefer-effect/blob/main/docs/rules.md#${rule}`,
      },
      schema: [
        {
          type: "object",
          properties: { allow: { type: "array", items: { type: "string" }, uniqueItems: true } },
          additionalProperties: false,
        },
      ],
    },
    create(context) {
      const options = context.options[0];
      const allow = new Set(
        options && typeof options === "object" && "allow" in options && Array.isArray(options.allow)
          ? options.allow
          : [],
      );
      const program = context.sourceCode.ast;
      const first = !files.has(program);
      const reporters = files.get(program) ?? new Map<string, Report>();
      if (first) files.set(program, reporters);
      reporters.set(rule, (node, name, target, shape) => {
        if (!target || allow.has(name) || !compatibleCall(node, name)) return;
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
      const report: Report = (node, name, target, shape) => {
        const emit = reporters.get(owner.get(name) ?? "") ?? reporters.get("effect-native");
        emit?.(node, name, target, shape);
      };
      const check = (node: ModuleNode) => checkModule(node, literal(node.source), report);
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
          const requires = new Set<Node>();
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
                const type = receiver(def?.name.typeAnnotation?.typeAnnotation);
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
