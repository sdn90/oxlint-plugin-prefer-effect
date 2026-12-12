const sources = new Set(["zod", "zod/v4", "zod/v4/classic"]);
const primitives = new Map([
  ["string", "String"],
  ["boolean", "Boolean"],
  ["number", "Finite"],
]);

function member(node) {
  if (node?.type === "MemberExpression" && !node.computed && !node.optional)
    return node.property.name;
}

function constructorName(node, imports) {
  if (node.type === "Identifier") return imports.get(node);
  if (member(node) && constructorName(node.object, imports) === "z") return node.property.name;
}

function schema(node, imports, depth = 0) {
  if (node?.type !== "CallExpression" || node.optional || depth > 6) return;
  const name = constructorName(node.callee, imports);
  if (!node.arguments.length) return primitives.get(name);
  if (node.arguments.length !== 1) return;
  const [arg] = node.arguments;
  if (name === "array" && schema(arg, imports, depth + 1)) return "Array";
  if (
    name === "object" &&
    arg.type === "ObjectExpression" &&
    arg.properties.every(
      (p) =>
        p.type === "Property" &&
        !p.computed &&
        p.kind === "init" &&
        p.key.name !== "__proto__" &&
        p.key.value !== "__proto__" &&
        schema(p.value, imports, depth + 1),
    )
  )
    return "Struct";
}

function local(def) {
  return (
    def?.type === "Variable" &&
    def.parent.kind === "const" &&
    def.node.id.type === "Identifier" &&
    !def.node.id.typeAnnotation &&
    def.parent.parent.type !== "ExportNamedDeclaration"
  );
}

function readsData(node) {
  return node.parent.object === node && ["success", "data"].includes(member(node.parent));
}

function parser(node, localResults) {
  const access = node.parent;
  if (access.object !== node || !["parse", "safeParse"].includes(member(access))) return;
  const call = access.parent;
  if (
    call.type !== "CallExpression" ||
    call.callee !== access ||
    call.optional ||
    call.arguments.length !== 1 ||
    call.arguments[0].type === "SpreadElement"
  )
    return;
  if (member(access) === "safeParse") {
    if (!localResults.has(call) && !readsData(call) && call.parent.type !== "ExpressionStatement")
      return;
  } else {
    for (let parent = call.parent; parent; parent = parent.parent) {
      if (parent.type === "TryStatement" && parent.handler?.param) return;
    }
  }
  return access;
}

export function inspectZod(scopes, report) {
  const imports = new Map();
  for (const scope of scopes) {
    for (const variable of scope.variables) {
      const def = variable.defs[0];
      if (
        def?.type !== "ImportBinding" ||
        !sources.has(def.parent.source.value) ||
        def.parent.importKind === "type" ||
        def.node.importKind === "type"
      )
        continue;
      const name = def.node.imported?.name ?? "z";
      for (const ref of variable.references)
        imports.set(ref.identifier, name === "default" ? "z" : name);
    }
  }
  if (!imports.size) return;
  const localResults = new Set();
  const locals = [];
  for (const scope of scopes) {
    for (const variable of scope.variables) {
      const def = variable.defs[0];
      if (!local(def) || def.node.init?.type !== "CallExpression") continue;
      const reads = variable.references.filter((r) => !r.init).map((r) => r.identifier);
      if (reads.length && reads.every(readsData)) localResults.add(def.node.init);
      locals.push([def.node.init, reads]);
    }
  }
  function emit(access, shape) {
    const key = "zod#" + member(access);
    report(access, key, shape);
  }
  for (const id of imports.keys()) {
    let node = id;
    while (member(node.parent) && node.parent.object === node) node = node.parent;
    const call = node.parent;
    const access = parser(call, localResults);
    if (!access) continue;
    const shape = schema(call, imports);
    if (shape) emit(access, shape);
  }
  for (const [init, reads] of locals) {
    const shape = schema(init, imports);
    if (!shape) continue;
    const uses = reads.map((id) => parser(id, localResults));
    if (uses.every(Boolean)) for (const use of uses) emit(use, shape);
  }
}
