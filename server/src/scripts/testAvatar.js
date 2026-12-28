import test from "node:test";
import assert from "node:assert/strict";

import sharp from "sharp";

import optimizeAvatar from "../utils/optimizeAvatar.js";

import { AVATAR_CONFIG } from "../constants/avatar.js";

// Generate test image
const createTestImage = async (format) => {
  return sharp({
    create: {
      width: 800,
      height: 600,
      channels: 3,
      background: {
        r: 79,
        g: 70,
        b: 229,
      },
    },
  })
    .toFormat(format)
    .toBuffer();
};

// Test 1
test("JPEG image is accepted", async () => {
  const input = await createTestImage("jpeg");

  const output = await optimizeAvatar(input);

  assert.ok(Buffer.isBuffer(output));
});

// Test 2
test("PNG image is accepted", async () => {
  const input = await createTestImage("png");

  const output = await optimizeAvatar(input);

  assert.ok(Buffer.isBuffer(output));
});

// Test 3
test("WebP image is accepted", async () => {
  const input = await createTestImage("webp");

  const output = await optimizeAvatar(input);

  assert.ok(Buffer.isBuffer(output));
});

// Test 4
test("Image is resized to 400x400", async () => {
  const input = await createTestImage("jpeg");

  const output = await optimizeAvatar(input);

  const metadata = await sharp(output).metadata();

  assert.equal(metadata.width, 400);
  assert.equal(metadata.height, 400);
});

// Test 5
test("Output format is WebP", async () => {
  const input = await createTestImage("png");

  const output = await optimizeAvatar(input);

  const metadata = await sharp(output).metadata();

  assert.equal(metadata.format, "webp");
});

// Test 6
test("Empty buffer is rejected", async () => {
  await assert.rejects(() => optimizeAvatar(Buffer.alloc(0)), {
    statusCode: 400,
  });
});

// Test 7
test("Fake image content is rejected", async () => {
  const input = Buffer.from("This is not an image");

  await assert.rejects(() => optimizeAvatar(input), { statusCode: 400 });
});

// Test 8
test("Null input is rejected", async () => {
  await assert.rejects(() => optimizeAvatar(null), { statusCode: 400 });
});

// Test 9
test("Oversized file is rejected", async () => {
  const input = Buffer.alloc(AVATAR_CONFIG.MAX_FILE_SIZE + 1);

  await assert.rejects(() => optimizeAvatar(input), { statusCode: 413 });
});

// Test 10
test("Unsupported TIFF image is rejected", async () => {
  const input = await createTestImage("tiff");

  await assert.rejects(() => optimizeAvatar(input), { statusCode: 415 });
});
