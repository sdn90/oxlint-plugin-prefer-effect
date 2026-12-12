import { adapters, globals, modules, methods } from "./catalog.js";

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
  "Date",
  "Promise",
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

function binding(ref) {
  const def = ref.resolved?.defs[0];
  if (!def) return ref.identifier.name;
  const source = def.parent?.source?.value;
  const spec = def.node;
  if (spec.type === "ImportNamespaceSpecifier" || spec.type === "ImportDefaultSpecifier") {
    if (source === "effect/Effect") return "Effect";
    if (source === "effect") return "effect";
    if (source === "process" || source === "node:process") return "process";
    if (source === "util" || source === "node:util") return "util";
    if (source === "util/types" || source === "node:util/types") return "util/types";
  }
  if (spec.type === "ImportSpecifier") {
    const name = spec.imported.name ?? spec.imported.value;
    if (name === "Buffer" && (source === "buffer" || source === "node:buffer")) return "Buffer";
    if (source === "effect" && name === "Effect") return "Effect";
    if (source === "effect/Effect") return "Effect." + name;
  }
  return undefined;
}

function lookup(name) {
  if (adapters.has(name)) return "an explicit runtime or SDK boundary";
  if (name.startsWith("util.") || name.startsWith("util/types."))
    return modules.get(name.replace("util.types.", "util/types.").replace(".", "#"));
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
    if (wrappers.has(parent.type)) {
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
    name = hosts.has(name) || name === "effect" ? key : name + "." + key;
    node = parent;
  }
  if (match) return report(...match);
  if (node.parent.type !== "VariableDeclarator" || node.parent.id.type !== "ObjectPattern") return;
  for (const item of node.parent.id.properties) {
    if (item.type !== "Property") continue;
    const key = item.computed ? literal(item.key) : (item.key.name ?? item.key.value);
    if (!key) continue;
    const path = hosts.has(name) ? key : name + "." + key;
    if (lookup(path)) report(item, path, lookup(path));
  }
}

function checkModule(node, raw, report) {
  if (!raw || node.importKind === "type" || node.exportKind === "type") return;
  const specs = node.specifiers ?? [];
  if (specs.length && specs.every((s) => s.importKind === "type" || s.exportKind === "type"))
    return;
  const name = raw.replace(/^node:/u, "");
  const key = /^(pg|jose)\//u.test(name) ? name.split("/")[0] : name;
  if (modules.has(key)) return report(node, key, modules.get(key));
  for (const spec of specs) {
    if (spec.importKind === "type" || spec.exportKind === "type") continue;
    const member = spec.imported ?? spec.local;
    const path = key + "#" + (member?.name ?? member?.value);
    if (modules.has(path)) report(spec, path, modules.get(path));
  }
}

const rule = {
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
    function report(node, name, target) {
      if (allow.has(name)) return;
      const suggestion = target.replace("#", ".");
      context.report({ node, message: `${name} is restricted. Use ${suggestion}.` });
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
        for (const scope of context.sourceCode.scopeManager.scopes) {
          for (const ref of scope.references) {
            if (!ref.isRead()) continue;
            const root = binding(ref);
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
export default { meta: { name: "effect" }, rules: { "effect-native": rule } };
