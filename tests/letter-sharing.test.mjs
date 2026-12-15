import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { strToU8, zlibSync } from "fflate";
import { DEFAULT_LETTER } from "../src/lib/letter.ts";
import {
  buildInteractiveShareLink,
  getPhotoDimensions,
  MAX_DECOMPRESSED_BYTES,
  MAX_SHARE_URL_LENGTH,
  parseSharedLetterHash,
} from "../src/lib/letter-sharing.ts";

const origin = "https://foryou.example";

function photo(id, size = 100, random = false) {
  const bytes = random ? randomBytes(size) : Buffer.alloc(size);
  bytes.write("RIFF", 0);
  bytes.write("WEBP", 8);
  return { id, src: `data:image/webp;base64,${bytes.toString("base64")}`, caption: `Foto ${id}` };
}

function parse(url) {
  const parsed = new URL(url);
  return parseSharedLetterHash(parsed.hash, parsed.href.length);
}

test("round-trips versioned compressed text, emojis and all eligible photos", () => {
  const letter = { ...DEFAULT_LETTER, message: "Para você ❤️✨", photos: [photo("a"), photo("b")] };
  const result = buildInteractiveShareLink(letter, origin);
  assert.equal(result.ok, true);
  assert.match(result.url, /#v=1&data=[\w-]+$/);
  assert.equal(result.photosIncluded, true);
  const restored = parse(result.url);
  assert.equal(restored.message, letter.message);
  assert.deepEqual(
    restored.photos.map(({ src, caption }) => ({ src, caption })),
    letter.photos.map(({ src, caption }) => ({ src, caption })),
  );
});

test("keeps the previous unversioned links readable", () => {
  const letter = { ...DEFAULT_LETTER, photos: [] };
  const url = `${origin}/carta#${encodeURIComponent(JSON.stringify(letter))}`;
  assert.deepEqual(parse(url), letter);
});

test("resizes images preserving proportions and maximum dimension", () => {
  assert.deepEqual(getPhotoDimensions(2400, 1600), { width: 1200, height: 800 });
  assert.deepEqual(getPhotoDimensions(800, 600), { width: 800, height: 600 });
});

test("rejects images with invalid signatures and omits the entire set", () => {
  const photos = [photo("a"), { ...photo("b"), src: "data:image/webp;base64,QUFBQUFBQUFBQUFB" }];
  const result = buildInteractiveShareLink({ ...DEFAULT_LETTER, photos }, origin);
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "photo-limits");
  assert.deepEqual(parse(result.url).photos, []);
});

test("omits every photo when an individual or combined byte limit is exceeded", () => {
  for (const photos of [
    [photo("a", 500_001)],
    [photo("a", 400_000), photo("b", 400_000), photo("c", 200_001)],
  ]) {
    const result = buildInteractiveShareLink({ ...DEFAULT_LETTER, photos }, origin);
    assert.equal(result.ok, true);
    assert.equal(result.omittedReason, "photo-limits");
    assert.deepEqual(parse(result.url).photos, []);
  }
});

test("accepts images at exactly the individual and combined byte limits", () => {
  const letter = { ...DEFAULT_LETTER, photos: [photo("a", 500_000), photo("b", 500_000)] };
  const result = buildInteractiveShareLink(letter, origin);
  assert.equal(result.ok, true);
  assert.equal(result.photosIncluded, true);
  assert.equal(parse(result.url).photos.length, 2);
});

test("rejects links exceeding 220 KB even when there are no photos", () => {
  const message = randomBytes(230_000).toString("base64url");
  const result = buildInteractiveShareLink({ ...DEFAULT_LETTER, message, photos: [] }, origin);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "url-limit");
  assert.ok(result.urlLength > MAX_SHARE_URL_LENGTH);
});

test("omits all photos when there are more than three", () => {
  const result = buildInteractiveShareLink(
    { ...DEFAULT_LETTER, photos: [photo("a"), photo("b"), photo("c"), photo("d")] },
    origin,
  );
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "photo-limits");
  assert.deepEqual(parse(result.url).photos, []);
});

test("omits all photos when compressed URL exceeds 220 KB, preserving originals", () => {
  const photos = [photo("a", 210_000, true)];
  const letter = { ...DEFAULT_LETTER, photos };
  const result = buildInteractiveShareLink(letter, origin);
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "url-limit");
  assert.deepEqual(parse(result.url).photos, []);
  assert.equal(letter.photos, photos);
  assert.ok(result.url.length <= MAX_SHARE_URL_LENGTH);
});

test("blocks content exceeding the decompressed bound without producing a link", () => {
  const result = buildInteractiveShareLink(
    { ...DEFAULT_LETTER, message: "x".repeat(MAX_DECOMPRESSED_BYTES), photos: [] },
    origin,
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "url-limit");
});

test("rejects unsupported, truncated and oversized compressed payloads", () => {
  assert.throws(() => parseSharedLetterHash("#v=2&data=AAAA", 100), /não suportada/);
  assert.throws(() => parseSharedLetterHash("#v=1&data=AAAA", 100), /corrompido|incompleto/);
  const bomb = Buffer.from(
    zlibSync(strToU8("x".repeat(MAX_DECOMPRESSED_BYTES + 100_000))),
  ).toString("base64url");
  assert.throws(() => parseSharedLetterHash(`#v=1&data=${bomb}`, bomb.length), /limite permitido/);
});

test("rejects a truncated link generated from an actual letter", () => {
  const result = buildInteractiveShareLink({ ...DEFAULT_LETTER, photos: [] }, origin);
  assert.equal(result.ok, true);
  const truncated = result.url.slice(0, -8);
  assert.throws(() => parse(truncated), /corrompido|incompleto/);
});

test("rejects corrupted compressed bytes even when JSON would otherwise be valid", () => {
  const result = buildInteractiveShareLink({ ...DEFAULT_LETTER, photos: [] }, origin);
  const url = new URL(result.url);
  const data = Buffer.from(new URLSearchParams(url.hash.slice(1)).get("data"), "base64url");
  data[data.length - 1] ^= 1;
  assert.throws(
    () => parseSharedLetterHash(`#v=1&data=${data.toString("base64url")}`, url.href.length),
    /corrompido/,
  );
});
