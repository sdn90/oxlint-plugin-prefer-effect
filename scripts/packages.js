import pkg from "../package.json" with { type: "json" };

const response = await fetch("https://effect.website/docs/v4/api");
if (!response.ok) throw new Error("Effect API index returned " + response.status);
const links = (await response.text()).matchAll(/href="\/docs\/v4\/api\/([a-z0-9-]+)\/?"/gu);
const documented = new Set(
  Array.from(links, ([, name]) => (name === "effect" ? name : "@effect/" + name)),
);
const local = new Set(
  Object.keys(pkg.devDependencies).filter(
    (name) => name === "effect" || name.startsWith("@effect/"),
  ),
);
if (!documented.has("effect")) throw new Error("Could not parse the Effect v4 API index");
for (const name of documented.difference(local)) {
  console.error("Missing from inventory:", name);
  process.exitCode = 1;
}
for (const name of local.difference(documented)) {
  console.error("Missing from v4 index:", name);
  process.exitCode = 1;
}
console.log("Checked", documented.size, "documented packages");
