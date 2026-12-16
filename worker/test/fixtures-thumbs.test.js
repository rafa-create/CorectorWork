import { test } from "node:test";
import assert from "node:assert/strict";
import { FIXTURE_THUMBS } from "../src/fixtures-thumbs.js";

test("miniatures fixtures : 3 images JPEG embarquées, légères", () => {
  assert.deepEqual(Object.keys(FIXTURE_THUMBS).sort(), [
    "copie-dense-s-ss",
    "jeune-eleve-lettres",
    "vie-trepidante",
  ]);
  for (const [name, b64] of Object.entries(FIXTURE_THUMBS)) {
    const bytes = Buffer.from(b64, "base64");
    assert.equal(bytes[0], 0xff, `${name} : signature JPEG (FF)`);
    assert.equal(bytes[1], 0xd8, `${name} : signature JPEG (D8)`);
    assert.ok(bytes.length < 35_000, `${name} : ${bytes.length} octets < 35 Ko`);
  }
});
