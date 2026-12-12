import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod/v4";
import * as Schema from "effect/Schema";
import * as Result from "effect/Result";

test("recommended schema migration preserves accepted values and rejects invalid fields", () => {
  const before = z.object({ id: z.string(), active: z.boolean(), scores: z.array(z.number()) });
  const after = Schema.Struct({
    id: Schema.String,
    active: Schema.Boolean,
    scores: Schema.Array(Schema.Finite),
  });
  const decode = Schema.decodeUnknownResult(after);
  const valid = { id: "1", active: false, scores: [0, 1.25] };
  for (const value of [
    valid,
    { ...valid, extra: 1 },
    { ...valid, id: 123 },
    { ...valid, active: "false" },
    { ...valid, scores: [Infinity] },
    { ...valid, scores: [NaN] },
    null,
    {},
  ]) {
    const old = before.safeParse(value);
    const current = decode(value);
    assert.equal(Result.isSuccess(current), old.success);
    if (old.success && Result.isSuccess(current)) assert.deepEqual(current.success, old.data);
    else assert.throws(() => Schema.decodeUnknownSync(after)(value), Schema.isSchemaError);
  }
});
