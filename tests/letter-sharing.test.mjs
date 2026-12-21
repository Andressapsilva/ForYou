import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { strToU8, zlibSync } from "fflate";
import { DEFAULT_LETTER, LETTER_EXAMPLES, normalizeLetterState } from "../src/lib/letter.ts";
import {
  buildInteractiveShareLink,
  getPhotoDimensions,
  MAX_DECOMPRESSED_BYTES,
  MAX_PHOTO_BYTES,
  MAX_SHARE_URL_LENGTH,
  MAX_TOTAL_PHOTO_BYTES,
  parseSharedLetterHash,
} from "../src/lib/letter-sharing.ts";

const origin = "https://foryou.example";

test("starts a blank letter and keeps preview placeholders out of shared data", () => {
  assert.equal(DEFAULT_LETTER.to, "");
  assert.equal(DEFAULT_LETTER.from, "");
  assert.equal(DEFAULT_LETTER.message, "");
  assert.equal(DEFAULT_LETTER.blocks[0].text, "");

  const result = buildInteractiveShareLink(DEFAULT_LETTER, origin);
  assert.equal(result.ok, true);
  const shared = parse(result.url);
  assert.equal(shared.to, "");
  assert.equal(shared.from, "");
  assert.equal(shared.message, "");
  assert.equal(shared.blocks[0].text, "");
});

test("migrates an old draft with a single message and photos into ordered blocks", () => {
  const oldDraft = {
    ...DEFAULT_LETTER,
    blocks: undefined,
    message: "Mensagem antiga",
    photos: [{ id: "old-photo", src: "data:image/jpeg;base64,abc", caption: "Legenda antiga" }],
  };
  const restored = normalizeLetterState(oldDraft);
  assert.deepEqual(
    restored.blocks.map(({ type }) => type),
    ["text", "photo"],
  );
  assert.equal(restored.blocks[0].text, "Mensagem antiga");
  assert.equal(restored.blocks[1].photoId, "old-photo");
  assert.deepEqual(restored.photos[0].crop, { x: 0, y: 0, zoom: 1, rotation: 0 });
});

test("provides ten distinct letter inspirations", () => {
  assert.equal(LETTER_EXAMPLES.length, 10);
  assert.equal(new Set(LETTER_EXAMPLES.map(({ id }) => id)).size, 10);
  assert.equal(new Set(LETTER_EXAMPLES.map(({ letter }) => letter.message)).size, 10);
  assert.ok(LETTER_EXAMPLES.every(({ letter }) => letter.message.trim().length > 0));
});

function photo(id, size = 100, random = false, crop = {}) {
  const bytes = random ? randomBytes(size) : Buffer.alloc(size);
  bytes.write("RIFF", 0);
  bytes.write("WEBP", 8);
  return {
    id,
    src: `data:image/webp;base64,${bytes.toString("base64")}`,
    caption: `Foto ${id}`,
    crop: { x: 0, y: 0, zoom: 1, rotation: 0, ...crop },
  };
}

function withContent(message, photos = [], textBlocks = null) {
  const firstText = { ...DEFAULT_LETTER.blocks[0], text: message };
  const blocks = textBlocks ?? [
    firstText,
    ...photos.map((item, index) => ({
      id: `photo-block-${index}`,
      type: "photo",
      photoId: item.id,
    })),
  ];
  return { ...DEFAULT_LETTER, message, blocks, photos };
}

function parse(url) {
  const parsed = new URL(url);
  return parseSharedLetterHash(parsed.hash, parsed.href.length);
}

function versionedUrl(payload, version) {
  const data = Buffer.from(zlibSync(strToU8(JSON.stringify(payload)))).toString("base64url");
  return `${origin}/carta#v=${version}&data=${data}`;
}

test("round-trips version 2 blocks, five photos, crop metadata and source order", () => {
  const photos = [
    photo("a", 100, false, { x: 20, y: -15, zoom: 1.8, rotation: 90 }),
    photo("b"),
    photo("c"),
    photo("d"),
    photo("e"),
  ];
  const blocks = [
    {
      ...DEFAULT_LETTER.blocks[0],
      id: "text-first",
      text: "Primeiro trecho ❤️✨",
      align: "center",
    },
    { id: "photo-a", type: "photo", photoId: "a" },
    {
      ...DEFAULT_LETTER.blocks[0],
      id: "text-second",
      text: "Outro trecho",
      fontSize: 24,
      color: "#A94F69",
    },
    ...photos.slice(1).map((item, index) => ({
      id: `photo-${item.id}-${index}`,
      type: "photo",
      photoId: item.id,
    })),
  ];
  const letter = {
    ...withContent("Primeiro trecho ❤️✨", photos, blocks),
    themeId: "noturno",
    accent: "#EFA3B8",
    fontId: "hand",
    align: "center",
    animation: "hearts",
  };
  const result = buildInteractiveShareLink(letter, origin);
  assert.equal(result.ok, true);
  assert.match(result.url, /#v=2&data=[\w-]+$/);
  assert.equal(result.photosIncluded, true);

  const restored = parse(result.url);
  assert.deepEqual(restored.blocks, blocks);
  assert.deepEqual(restored.photos, photos);
  assert.equal(restored.message, "Primeiro trecho ❤️✨");
  assert.equal(restored.themeId, "noturno");
  assert.equal(restored.animation, "hearts");
  assert.equal(restored.fontId, "hand");
  assert.equal(restored.align, "center");
});

test("keeps version 1 and previous unversioned links readable", () => {
  const legacyPhoto = photo("old");
  const v1 = versionedUrl(
    {
      version: 1,
      from: "Pessoa remetente",
      to: "Pessoa destinatária",
      message: "Carta da versão anterior",
      themeId: "blush",
      accent: "#D96B8A",
      fontId: "serif",
      align: "left",
      animation: "envelope",
      photos: [{ src: legacyPhoto.src, caption: legacyPhoto.caption }],
    },
    1,
  );
  const migrated = parse(v1);
  assert.equal(migrated.message, "Carta da versão anterior");
  assert.equal(migrated.photos.length, 1);
  assert.equal(migrated.blocks[0].text, "Carta da versão anterior");
  assert.equal(migrated.blocks[1].photoId, migrated.photos[0].id);

  const oldData = { ...DEFAULT_LETTER, blocks: undefined, photos: [] };
  const oldUrl = `${origin}/carta#${encodeURIComponent(JSON.stringify(oldData))}`;
  const restoredOld = parse(oldUrl);
  assert.equal(restoredOld.message, "");
  assert.equal(restoredOld.blocks[0].text, "");
});

test("resizes images preserving proportions and maximum dimension", () => {
  assert.deepEqual(getPhotoDimensions(2400, 1600), { width: 1200, height: 800 });
  assert.deepEqual(getPhotoDimensions(800, 600), { width: 800, height: 600 });
});

test("rejects images with invalid signatures and omits the entire set", () => {
  const photos = [photo("a"), { ...photo("b"), src: "data:image/webp;base64,QUFBQUFBQUFBQUFB" }];
  const result = buildInteractiveShareLink(withContent("", photos), origin);
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "photo-limits");
  assert.deepEqual(parse(result.url).photos, []);
  assert.ok(parse(result.url).blocks.every((block) => block.type === "text"));
});

test("omits all photos when an individual or combined byte limit is exceeded", () => {
  const tooLargeIndividually = [photo("a", MAX_PHOTO_BYTES + 1)];
  const overCombined = [
    photo("a", 22_001),
    photo("b", 22_000),
    photo("c", 22_000),
    photo("d", 22_000),
    photo("e", 22_000),
  ];
  for (const photos of [tooLargeIndividually, overCombined]) {
    const result = buildInteractiveShareLink(withContent("", photos), origin);
    assert.equal(result.ok, true);
    assert.equal(result.omittedReason, "photo-limits");
    assert.deepEqual(parse(result.url).photos, []);
  }
});

test("accepts five photos at the configured aggregate byte limit", () => {
  const perPhotoBytes = MAX_TOTAL_PHOTO_BYTES / 5;
  const photos = ["a", "b", "c", "d", "e"].map((id) => photo(id, perPhotoBytes));
  const result = buildInteractiveShareLink(withContent("Cinco fotos", photos), origin);
  assert.equal(result.ok, true);
  assert.equal(result.photosIncluded, true);
  assert.equal(parse(result.url).photos.length, 5);
});

test("rejects crop data that can expose empty space in the photo frame", () => {
  const invalidPhoto = photo("invalid-crop", 100, false, { x: 25, zoom: 1 });
  const blocks = [
    DEFAULT_LETTER.blocks[0],
    { id: "invalid-photo-block", type: "photo", photoId: invalidPhoto.id },
  ];
  const payload = {
    ...DEFAULT_LETTER,
    version: 2,
    blocks,
    photos: [invalidPhoto],
  };
  assert.throws(() => parse(versionedUrl(payload, 2)), /inválidos/);
});

test("rejects links exceeding 220 KB and never truncates the text", () => {
  const blocks = Array.from({ length: 15 }, (_, index) => ({
    ...DEFAULT_LETTER.blocks[0],
    id: `large-text-${index}`,
    text: randomBytes(12_000).toString("base64url"),
  }));
  const result = buildInteractiveShareLink(withContent(blocks[0].text, [], blocks), origin);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "url-limit");
  assert.ok(result.urlLength > MAX_SHARE_URL_LENGTH);
});

test("omits all photos when more than five are supplied", () => {
  const photos = ["a", "b", "c", "d", "e", "f"].map((id) => photo(id));
  const result = buildInteractiveShareLink(withContent("Sem fotos no link", photos), origin);
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "photo-limits");
  assert.deepEqual(parse(result.url).photos, []);
});

test("omits photos when their data pushes the URL over 220 KB and keeps source data", () => {
  const photos = ["a", "b", "c", "d", "e"].map((id) => ({
    ...photo(id),
    caption: randomBytes(36_000).toString("base64url"),
  }));
  const letter = withContent("Carta", photos);
  const result = buildInteractiveShareLink(letter, origin);
  assert.equal(result.ok, true);
  assert.equal(result.omittedReason, "url-limit");
  assert.deepEqual(parse(result.url).photos, []);
  assert.equal(letter.photos, photos);
  assert.ok(result.url.length <= MAX_SHARE_URL_LENGTH);
});

test("blocks content exceeding the decompressed bound without producing a link", () => {
  const result = buildInteractiveShareLink(
    { ...DEFAULT_LETTER, from: "x".repeat(MAX_DECOMPRESSED_BYTES) },
    origin,
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, "url-limit");
});

test("rejects unsupported, truncated and oversized compressed payloads", () => {
  assert.throws(() => parseSharedLetterHash("#v=3&data=AAAA", 100), /não suportada/);
  assert.throws(() => parseSharedLetterHash("#v=2&data=AAAA", 100), /corrompido|incompleto/);
  const bomb = Buffer.from(
    zlibSync(strToU8("x".repeat(MAX_DECOMPRESSED_BYTES + 100_000))),
  ).toString("base64url");
  assert.throws(() => parseSharedLetterHash(`#v=2&data=${bomb}`, bomb.length), /limite permitido/);
});

test("rejects a truncated link generated from an actual letter", () => {
  const result = buildInteractiveShareLink(DEFAULT_LETTER, origin);
  assert.equal(result.ok, true);
  const truncated = result.url.slice(0, -8);
  assert.throws(() => parse(truncated), /corrompido|incompleto/);
});

test("rejects corrupted compressed bytes even when JSON would otherwise be valid", () => {
  const result = buildInteractiveShareLink(DEFAULT_LETTER, origin);
  assert.equal(result.ok, true);
  const url = new URL(result.url);
  const data = Buffer.from(new URLSearchParams(url.hash.slice(1)).get("data"), "base64url");
  data[data.length - 1] ^= 1;
  assert.throws(
    () => parseSharedLetterHash(`#v=2&data=${data.toString("base64url")}`, url.href.length),
    /corrompido/,
  );
});
