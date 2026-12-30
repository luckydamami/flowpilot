import test from "node:test";
import assert from "node:assert/strict";

import {
  generateResetToken,
  hashResetToken,
  createPasswordResetToken,
} from "../utils/passwordResetToken.js";

// Test 1: Token format
test("Token is 64 lowercase hex characters", () => {
  assert.ok(/^[a-f0-9]{64}$/.test(generateResetToken()));
});

// Test 2: Different tokens
test("Two reset requests generate different tokens", () => {
  const a = createPasswordResetToken();
  const b = createPasswordResetToken();

  assert.ok(a.token !== b.token);

  assert.ok(a.passwordResetTokenHash !== b.passwordResetTokenHash);
});

// Test 3: SHA-256 correctness
test("SHA-256 matches a known test value", () => {
  assert.equal(
    hashResetToken("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

// Test 4: Hash verification
test("Returned hash matches the raw token", () => {
  const data = createPasswordResetToken();

  assert.ok(data.passwordResetTokenHash === hashResetToken(data.token));

  assert.ok(data.passwordResetTokenHash !== data.token);
});

// Test 5: Expiration verification
test("Expiry is 15 minutes from creation", () => {
  const start = Date.now();

  const { passwordResetExpiresAt } = createPasswordResetToken();

  const end = Date.now();

  assert.ok(passwordResetExpiresAt instanceof Date);

  const expiry = passwordResetExpiresAt.getTime();

  assert.ok(expiry >= start + 900000 && expiry <= end + 900000);
});
