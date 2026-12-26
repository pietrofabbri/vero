import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const P = JSON.parse(readFileSync(new URL("../motori/provenienza.json", import.meta.url)));
test("i motori sono copie identiche: nessuno li ha corretti qui", () => {
  for (const m of Object.values(P)) for (const [f, sha] of Object.entries(m.file)) assert.equal(createHash("sha256").update(readFileSync(new URL("../" + f, import.meta.url))).digest("hex"), sha, f);
});
