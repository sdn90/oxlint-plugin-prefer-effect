import type { Definition, ESTree, Scope } from "@oxlint/plugins";
type Node = ESTree.Node;
type Imports = Map<Node, string>;
type Shape = "String" | "Finite" | "Boolean" | "Array" | "Struct";
type Report = (node: ESTree.MemberExpression, key: string, shape: Shape) => void;
const sources = new Set(["zod", "zod/v4", "zod/v4/classic"]);
const primitives = new Map<string, Shape>([
  ["string", "String"],
  ["boolean", "Boolean"],
  ["number", "Finite"],
]);

function member(node: Node | null) {
  if (node?.type === "MemberExpression" && !node.computed && !node.optional)
    return node.property.name;
}

function constructorName(node: Node, imports: Imports): string | undefined {
  if (node.type === "Identifier") return imports.get(node);
  if (node.type === "MemberExpression" && constructorName(node.object, imports) === "z")
    return member(node);
}

function schema(node: Node | undefined, imports: Imports, depth = 0): Shape | undefined {
  if (node?.type !== "CallExpression" || node.optional || depth > 6) return;
  const name = constructorName(node.callee, imports);
  if (!name) return;
  if (!node.arguments.length) return primitives.get(name);
  if (node.arguments.length !== 1) return;
  const [arg] = node.arguments;
  if (name === "array" && schema(arg, imports, depth + 1)) return "Array";
  if (
    name === "object" &&
    arg?.type === "ObjectExpression" &&
    arg.properties.every(
      (p) =>
        p.type === "Property" &&
        !p.computed &&
        p.kind === "init" &&
        (p.key.type !== "Identifier" || p.key.name !== "__proto__") &&
        (p.key.type !== "Literal" || p.key.value !== "__proto__") &&
        schema(p.value, imports, depth + 1),
    )
  )
    return "Struct";
}

function localInitializer(def: Definition | undefined) {
  if (
    def?.type === "Variable" &&
    def.node.type === "VariableDeclarator" &&
    def.parent?.type === "VariableDeclaration" &&
    def.parent.kind === "const" &&
    def.node.id.type === "Identifier" &&
    !def.node.id.typeAnnotation &&
    def.parent.parent.type !== "ExportNamedDeclaration"
  )
    return def.node.init;
}

function readsData(node: Node) {
  return (
    node.parent?.type === "MemberExpression" &&
    node.parent.object === node &&
    ["success", "data"].includes(member(node.parent) ?? "")
  );
}

function parser(node: Node, localResults: ReadonlySet<Node>) {
  const access = node.parent;
  if (
    access?.type !== "MemberExpression" ||
    access.object !== node ||
    !["parse", "safeParse"].includes(member(access) ?? "")
  )
    return;
  const call = access.parent;
  if (
    call.type !== "CallExpression" ||
    call.callee !== access ||
    call.optional ||
    call.arguments.length !== 1 ||
    call.arguments[0]?.type === "SpreadElement"
  )
    return;
  if (member(access) === "safeParse") {
    if (!localResults.has(call) && !readsData(call) && call.parent.type !== "ExpressionStatement")
      return;
  } else {
    for (let parent: Node | null = call.parent; parent; parent = parent.parent) {
      if (parent.type === "TryStatement" && parent.handler?.param) return;
    }
  }
  return access;
}

export function inspectZod(scopes: readonly Scope[], report: Report) {
  const imports: Imports = new Map();
  for (const scope of scopes) {
    for (const variable of scope.variables) {
      const def = variable.defs[0];
      if (
        def?.type !== "ImportBinding" ||
        def.parent?.type !== "ImportDeclaration" ||
        !sources.has(def.parent.source.value) ||
        def.parent.importKind === "type" ||
        (def.node.type === "ImportSpecifier" && def.node.importKind === "type")
      )
        continue;
      const name =
        def.node.type === "ImportSpecifier"
          ? def.node.imported.type === "Identifier"
            ? def.node.imported.name
            : def.node.imported.value
          : "z";
      for (const ref of variable.references)
        imports.set(ref.identifier, name === "default" ? "z" : name);
    }
  }
  if (!imports.size) return;
  const localResults = new Set<Node>();
  const locals: [ESTree.CallExpression, Node[]][] = [];
  for (const scope of scopes) {
    for (const variable of scope.variables) {
      const init = localInitializer(variable.defs[0]);
      if (init?.type !== "CallExpression") continue;
      const reads = variable.references.filter((r) => !r.init).map((r) => r.identifier);
      if (reads.length && reads.every(readsData)) localResults.add(init);
      locals.push([init, reads]);
    }
  }
  function emit(access: ESTree.MemberExpression, shape: Shape) {
    const key = "zod#" + member(access);
    report(access, key, shape);
  }
  for (const id of imports.keys()) {
    let node = id;
    while (
      node.parent?.type === "MemberExpression" &&
      member(node.parent) &&
      node.parent.object === node
    )
      node = node.parent;
    const call = node.parent;
    if (!call) continue;
    const access = parser(call, localResults);
    if (!access) continue;
    const shape = schema(call, imports);
    if (shape) emit(access, shape);
  }
  for (const [init, reads] of locals) {
    const shape = schema(init, imports);
    if (!shape) continue;
    const uses = reads.map((id) => parser(id, localResults));
    if (uses.every((use) => use !== undefined)) for (const use of uses) emit(use, shape);
  }
}
