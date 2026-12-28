import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "../lib/passwords.js";

test("passwords are salted and only the matching password verifies", async () => {
  const firstHash = await hashPassword("correct-horse-1");
  const secondHash = await hashPassword("correct-horse-1");

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("correct-horse-1", firstHash), true);
  assert.equal(await verifyPassword("wrong-password", firstHash), false);
});

test("malformed password hashes are rejected", async () => {
  assert.equal(await verifyPassword("password", null), false);
  assert.equal(await verifyPassword("password", "invalid"), false);
});
