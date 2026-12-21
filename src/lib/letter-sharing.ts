import {
  ACCENT_COLORS,
  ANIMATIONS,
  createPhotoBlock,
  createTextBlock,
  DEFAULT_PHOTO_CROP,
  LETTER_FONTS,
  LETTER_THEMES,
  type LetterBlock,
  type AnimationId,
  type LetterState,
  type Photo,
  type TextContentBlock,
} from "./letter.ts";
import { strFromU8, strToU8, Unzlib, zlibSync } from "fflate";

export const MAX_PHOTOS_PER_LETTER = 5;
export const MAX_PHOTO_BYTES = 40_000;
export const MAX_TOTAL_PHOTO_BYTES = 110_000;
export const MAX_PHOTO_DIMENSION = 1_200;
export const MAX_SHARE_URL_LENGTH = 220_000;
export const MAX_DECOMPRESSED_BYTES = 1_500_000;
export const MAX_CONTENT_BLOCKS = 40;
export const MAX_TEXT_BLOCK_LENGTH = 20_000;
const MAX_LEGACY_URL_LENGTH = 1_500_000;
const FORMAT_VERSION = 2;

const IMAGE_QUALITIES = [0.86, 0.72, 0.58, 0.44, 0.3];
const IMAGE_MIME_TYPES = ["image/webp", "image/jpeg"] as const;

export type PhotoOmissionReason = "compression" | "photo-limits" | "url-limit";

type SharedLetterV2 = Omit<LetterState, "message"> & { version: 2 };

type SharedFormat = "legacy" | "v1" | "v2";

export type ShareLinkResult =
  | {
      ok: true;
      url: string;
      photosIncluded: boolean;
      omittedReason?: PhotoOmissionReason;
    }
  | {
      ok: false;
      reason: "url-limit";
      urlLength: number;
      photosOmitted: boolean;
    }
  | {
      ok: false;
      reason: "error";
    };

export function getPhotoDimensions(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("A fotografia tem dimensões inválidas.");
  }

  const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function buildInteractiveShareLink(
  letter: LetterState,
  origin: string,
  photos: Photo[] = letter.photos,
  initialOmissionReason?: PhotoOmissionReason,
): ShareLinkResult {
  let linkPhotos = photos;
  let omittedReason = initialOmissionReason;

  if (linkPhotos.length > 0 && !photosFitShareLimits(linkPhotos)) {
    linkPhotos = [];
    omittedReason = "photo-limits";
  }

  let url = serializeLetterUrl(letter, origin, linkPhotos);
  if ((!url || url.length > MAX_SHARE_URL_LENGTH) && linkPhotos.length > 0) {
    linkPhotos = [];
    omittedReason = "url-limit";
    url = serializeLetterUrl(letter, origin, linkPhotos);
  }

  if (!url || url.length > MAX_SHARE_URL_LENGTH) {
    return {
      ok: false,
      reason: "url-limit",
      urlLength: url?.length ?? MAX_SHARE_URL_LENGTH + 1,
      photosOmitted: letter.photos.length > 0 && linkPhotos.length === 0,
    };
  }

  return {
    ok: true,
    url,
    photosIncluded: linkPhotos.length > 0,
    ...(omittedReason ? { omittedReason } : {}),
  };
}

export async function prepareInteractiveShareLink(
  letter: LetterState,
  origin: string,
): Promise<ShareLinkResult> {
  if (letter.photos.length === 0) {
    return buildInteractiveShareLink(letter, origin, []);
  }

  if (letter.photos.length > MAX_PHOTOS_PER_LETTER) {
    return buildInteractiveShareLink(letter, origin, [], "photo-limits");
  }

  const compressedPhotos: Photo[] = [];
  let totalBytes = 0;
  const perPhotoBudget = Math.min(
    MAX_PHOTO_BYTES,
    Math.floor(MAX_TOTAL_PHOTO_BYTES / letter.photos.length),
  );

  try {
    for (const photo of letter.photos) {
      const compressed = await compressPhotoForSharing(photo, perPhotoBudget);
      totalBytes += compressed.bytes;
      if (compressed.bytes > perPhotoBudget || totalBytes > MAX_TOTAL_PHOTO_BYTES) {
        return buildInteractiveShareLink(letter, origin, [], "photo-limits");
      }
      compressedPhotos.push(compressed.photo);
    }
  } catch {
    return buildInteractiveShareLink(letter, origin, [], "compression");
  }

  return buildInteractiveShareLink(letter, origin, compressedPhotos);
}

export function parseSharedLetterHash(hash: string, urlLength: number): LetterState {
  const fragment = hash.replace(/^#/, "");
  const legacy = !fragment.startsWith("v=");
  if (urlLength > (legacy ? MAX_LEGACY_URL_LENGTH : MAX_SHARE_URL_LENGTH)) {
    throw new Error("Este link excede o limite de tamanho do ForYou.");
  }

  if (!fragment) {
    throw new Error("O link não contém uma carta.");
  }

  let parsed: unknown;
  let format: SharedFormat = "legacy";
  try {
    if (legacy) {
      parsed = JSON.parse(decodeURIComponent(fragment));
    } else {
      const params = new URLSearchParams(fragment);
      const version = params.get("v");
      if (version !== "1" && version !== String(FORMAT_VERSION)) {
        throw new Error("Versão de carta não suportada.");
      }
      if (params.size !== 2 || !params.get("data")) {
        throw new Error("Link incompleto.");
      }
      const data = decodeBase64Url(params.get("data")!);
      parsed = JSON.parse(strFromU8(decompressBounded(data)));
      if (!isRecord(parsed) || parsed["version"] !== Number(version)) {
        throw new Error("Versão de carta não suportada.");
      }
      format = version === "1" ? "v1" : "v2";
    }
  } catch (error) {
    if (error instanceof Error && error.message === "Versão de carta não suportada.") throw error;
    throw new Error("O link está incompleto, corrompido ou excede o limite permitido.");
  }

  const letter = parseLetterPayload(parsed, format);
  if (!letter) {
    throw new Error("Os dados da carta são inválidos ou excedem os limites.");
  }

  return letter;
}

function serializeLetterUrl(letter: LetterState, origin: string, photos: Photo[]): string | null {
  const baseUrl = new URL("/carta", origin).toString();
  const includedPhotoIds = new Set(photos.map((photo) => photo.id));
  const blocks = letter.blocks.filter(
    (block) => block.type === "text" || includedPhotoIds.has(block.photoId),
  );
  const textBlocks = blocks.filter((block): block is TextContentBlock => block.type === "text");
  const onlyTextBlock = textBlocks.length === 1 ? textBlocks[0] : undefined;
  if (onlyTextBlock && onlyTextBlock.text !== letter.message) {
    const targetId = onlyTextBlock.id;
    const index = blocks.findIndex((block) => block.id === targetId);
    if (index >= 0) blocks.splice(index, 1, { ...onlyTextBlock, text: letter.message });
  }
  if (blocks.length === 0) blocks.push(createTextBlock(""));
  const referencedPhotoIds = new Set(
    blocks.flatMap((block) => (block.type === "photo" ? [block.photoId] : [])),
  );
  for (const photo of photos) {
    if (!referencedPhotoIds.has(photo.id)) blocks.push(createPhotoBlock(photo.id));
  }
  if (
    blocks.length > MAX_CONTENT_BLOCKS ||
    blocks.some((block) => block.type === "text" && block.text.length > MAX_TEXT_BLOCK_LENGTH)
  ) {
    return null;
  }
  const payload: SharedLetterV2 = {
    version: FORMAT_VERSION,
    from: letter.from,
    to: letter.to,
    blocks,
    photos,
    themeId: letter.themeId,
    accent: letter.accent,
    fontId: letter.fontId,
    align: letter.align,
    animation: letter.animation,
  };
  const json = strToU8(JSON.stringify(payload));
  if (json.length > MAX_DECOMPRESSED_BYTES) return null;
  return `${baseUrl}#v=${FORMAT_VERSION}&data=${encodeBase64Url(zlibSync(json))}`;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(encoded: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || encoded.length % 4 === 1) {
    throw new Error("Dados codificados inválidos.");
  }
  const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decompressBounded(data: Uint8Array): Uint8Array {
  const chunks: Uint8Array[] = [];
  let total = 0;
  const decoder = new Unzlib((chunk) => {
    total += chunk.length;
    if (total > MAX_DECOMPRESSED_BYTES) throw new Error("Carta descompactada muito grande.");
    chunks.push(chunk);
  });
  // Feeding bounded chunks limits temporary allocations before the output limit is checked.
  for (let offset = 0; offset < data.length; offset += 256) {
    decoder.push(data.subarray(offset, offset + 256), offset + 256 >= data.length);
  }
  const output = new Uint8Array(total);
  let position = 0;
  for (const chunk of chunks) {
    output.set(chunk, position);
    position += chunk.length;
  }
  if (data.length < 6) throw new Error("Dados compactados inválidos.");
  let a = 1;
  let b = 0;
  for (const byte of output) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const expected = new DataView(data.buffer, data.byteOffset + data.length - 4, 4).getUint32(0);
  if (((b << 16) | a) >>> 0 !== expected) throw new Error("Dados compactados corrompidos.");
  return output;
}

function photosFitShareLimits(photos: Photo[]): boolean {
  if (photos.length > MAX_PHOTOS_PER_LETTER) return false;

  let totalBytes = 0;
  for (const photo of photos) {
    const bytes = getEmbeddedImageBytes(photo.src);
    if (bytes === null || bytes > MAX_PHOTO_BYTES) return false;
    totalBytes += bytes;
  }

  return totalBytes <= MAX_TOTAL_PHOTO_BYTES;
}

function getEmbeddedImageBytes(src: string): number | null {
  const match = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(src);
  const data = match?.[2];
  if (!data || data.length % 4 !== 0) return null;

  const padding = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  const size = (data.length / 4) * 3 - padding;
  if (size > MAX_PHOTO_BYTES || size < 12) return null;
  try {
    const header = atob(data.slice(0, 16));
    const isWebp = header.startsWith("RIFF") && header.slice(8, 12) === "WEBP";
    const isJpeg =
      header.charCodeAt(0) === 0xff &&
      header.charCodeAt(1) === 0xd8 &&
      header.charCodeAt(2) === 0xff;
    if (match?.[1]?.toLowerCase() === "webp" ? !isWebp : !isJpeg) return null;
  } catch {
    return null;
  }
  return size;
}

export async function validateSharedPhotoDimensions(letter: LetterState): Promise<void> {
  for (const photo of letter.photos) {
    const image = await loadImage(photo.src);
    if (
      image.naturalWidth <= 0 ||
      image.naturalHeight <= 0 ||
      Math.max(image.naturalWidth, image.naturalHeight) > MAX_PHOTO_DIMENSION
    ) {
      throw new Error("Fotografia inválida ou acima do limite de dimensões.");
    }
  }
}

async function compressPhotoForSharing(
  photo: Photo,
  maxBytes: number,
): Promise<{ photo: Photo; bytes: number }> {
  const image = await loadImage(photo.src);
  const initialDimensions = getPhotoDimensions(image.naturalWidth, image.naturalHeight);

  for (const mimeType of IMAGE_MIME_TYPES) {
    let width = initialDimensions.width;
    let height = initialDimensions.height;

    while (width >= 1 && height >= 1) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Não foi possível preparar a fotografia.");

      context.drawImage(image, 0, 0, width, height);

      for (const quality of IMAGE_QUALITIES) {
        const blob = await canvasToBlob(canvas, mimeType, quality);
        if (!blob) continue;
        if (blob.type !== mimeType) break;
        if (blob.size <= maxBytes) {
          return {
            photo: { ...photo, src: await blobToDataUrl(blob) },
            bytes: blob.size,
          };
        }
      }

      if (Math.max(width, height) <= 128) break;
      width = Math.max(1, Math.floor(width * 0.8));
      height = Math.max(1, Math.floor(height * 0.8));
    }
  }

  throw new Error("Não foi possível comprimir a fotografia dentro do limite.");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  if (!isAllowedImageSource(src)) {
    return Promise.reject(new Error("A origem da fotografia não é permitida."));
  }

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível carregar a fotografia."));
    image.src = src;
  });
}

function isAllowedImageSource(src: string): boolean {
  if (/^data:image\/(?:png|jpe?g|webp|gif|bmp|avif);base64,/i.test(src)) return true;

  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Não foi possível codificar a fotografia."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Não foi possível ler a fotografia."));
    reader.readAsDataURL(blob);
  });
}

function parseLetterPayload(payload: unknown, format: SharedFormat): LetterState | null {
  if (!isRecord(payload)) return null;
  if (format === "v2") return parseVersion2Letter(payload);

  const legacy = format === "legacy";
  if (
    typeof payload["from"] !== "string" ||
    typeof payload["to"] !== "string" ||
    typeof payload["message"] !== "string" ||
    typeof payload["themeId"] !== "string" ||
    typeof payload["accent"] !== "string" ||
    typeof payload["fontId"] !== "string" ||
    (payload["align"] !== "left" && payload["align"] !== "center") ||
    !isAnimationId(payload["animation"]) ||
    !LETTER_THEMES.some((theme) => theme.id === payload["themeId"]) ||
    !ACCENT_COLORS.some((color) => color === payload["accent"]) ||
    !LETTER_FONTS.some((font) => font.id === payload["fontId"]) ||
    !Array.isArray(payload["photos"])
  ) {
    return null;
  }

  const photos: Photo[] = [];
  for (const [index, entry] of payload["photos"].entries()) {
    if (
      !isRecord(entry) ||
      (legacy && typeof entry["id"] !== "string") ||
      (typeof entry["id"] !== "undefined" && typeof entry["id"] !== "string") ||
      typeof entry["caption"] !== "string" ||
      typeof entry["src"] !== "string"
    ) {
      return null;
    }
    photos.push({
      id: legacy && typeof entry["id"] === "string" ? entry["id"] : String(index),
      caption: entry["caption"],
      src: entry["src"],
      crop: DEFAULT_PHOTO_CROP,
    });
  }

  if (!photosFitShareLimits(photos)) return null;

  const message = payload["message"];
  const align = payload["align"];
  const fontId = payload["fontId"];
  const blocks: LetterBlock[] = [
    createTextBlock(message, {
      id: "legacy-message",
      align,
      fontId,
    }),
    ...photos.map((photo) => createPhotoBlock(photo.id)),
  ];

  return {
    from: payload["from"],
    to: payload["to"],
    message,
    blocks,
    themeId: payload["themeId"],
    accent: payload["accent"],
    fontId,
    align,
    animation: payload["animation"],
    photos,
  };
}

function parseVersion2Letter(payload: Record<string, unknown>): LetterState | null {
  if (
    payload["version"] !== FORMAT_VERSION ||
    !isValidLetterSettings(payload) ||
    !Array.isArray(payload["photos"]) ||
    !Array.isArray(payload["blocks"]) ||
    payload["photos"].length > MAX_PHOTOS_PER_LETTER ||
    payload["blocks"].length === 0 ||
    payload["blocks"].length > MAX_CONTENT_BLOCKS
  ) {
    return null;
  }

  const photos: Photo[] = [];
  const photoIds = new Set<string>();
  for (const entry of payload["photos"]) {
    const photo = parseVersion2Photo(entry);
    if (!photo || photoIds.has(photo.id)) return null;
    photoIds.add(photo.id);
    photos.push(photo);
  }
  if (!photosFitShareLimits(photos)) return null;

  const blocks: LetterBlock[] = [];
  const blockIds = new Set<string>();
  const referencedPhotoIds = new Set<string>();

  for (const entry of payload["blocks"]) {
    const block = parseVersion2Block(entry, photoIds);
    if (!block || blockIds.has(block.id)) return null;
    if (block.type === "photo") {
      if (referencedPhotoIds.has(block.photoId)) return null;
      referencedPhotoIds.add(block.photoId);
    }
    blockIds.add(block.id);
    blocks.push(block);
  }

  if (referencedPhotoIds.size !== photos.length) return null;
  const message =
    blocks.find((block): block is TextContentBlock => block.type === "text")?.text ?? "";

  return {
    from: payload["from"] as string,
    to: payload["to"] as string,
    message,
    blocks,
    photos,
    themeId: payload["themeId"] as string,
    accent: payload["accent"] as string,
    fontId: payload["fontId"] as string,
    align: payload["align"] as "left" | "center",
    animation: payload["animation"] as AnimationId,
  };
}

function isValidLetterSettings(payload: Record<string, unknown>): boolean {
  return (
    typeof payload["from"] === "string" &&
    typeof payload["to"] === "string" &&
    typeof payload["themeId"] === "string" &&
    typeof payload["accent"] === "string" &&
    typeof payload["fontId"] === "string" &&
    (payload["align"] === "left" || payload["align"] === "center") &&
    isAnimationId(payload["animation"]) &&
    LETTER_THEMES.some((theme) => theme.id === payload["themeId"]) &&
    ACCENT_COLORS.some((color) => color === payload["accent"]) &&
    LETTER_FONTS.some((font) => font.id === payload["fontId"])
  );
}

function parseVersion2Photo(value: unknown): Photo | null {
  if (!isRecord(value)) return null;
  const crop = value["crop"];
  const cropX = isRecord(crop) ? crop["x"] : undefined;
  const cropY = isRecord(crop) ? crop["y"] : undefined;
  const zoom = isRecord(crop) ? crop["zoom"] : undefined;
  const rotation = isRecord(crop) ? crop["rotation"] : undefined;
  if (
    typeof value["id"] !== "string" ||
    value["id"].length === 0 ||
    typeof value["src"] !== "string" ||
    typeof value["caption"] !== "string" ||
    !isRecord(crop) ||
    !isFiniteInRange(cropX, -100, 100) ||
    !isFiniteInRange(cropY, -100, 100) ||
    !isFiniteInRange(zoom, 1, 3) ||
    typeof rotation !== "number" ||
    ![0, 90, 180, 270].includes(rotation)
  ) {
    return null;
  }

  const offsetLimit = Math.max(0, (zoom - 1) * 50);
  if (Math.abs(cropX) > offsetLimit || Math.abs(cropY) > offsetLimit) return null;

  return {
    id: value["id"],
    src: value["src"],
    caption: value["caption"],
    crop: {
      x: cropX,
      y: cropY,
      zoom,
      rotation,
    },
  };
}

function parseVersion2Block(value: unknown, photoIds: Set<string>): LetterBlock | null {
  if (!isRecord(value) || typeof value["id"] !== "string" || value["id"].length === 0) {
    return null;
  }

  if (value["type"] === "photo") {
    if (typeof value["photoId"] !== "string" || !photoIds.has(value["photoId"])) return null;
    return { id: value["id"], type: "photo", photoId: value["photoId"] };
  }

  if (
    value["type"] !== "text" ||
    typeof value["text"] !== "string" ||
    value["text"].length > MAX_TEXT_BLOCK_LENGTH ||
    (value["align"] !== "left" && value["align"] !== "center") ||
    typeof value["fontId"] !== "string" ||
    !LETTER_FONTS.some((font) => font.id === value["fontId"]) ||
    !isFiniteInRange(value["fontSize"], 8, 30) ||
    !(
      value["color"] === "theme" ||
      (typeof value["color"] === "string" && /^#[\da-f]{6}$/i.test(value["color"]))
    )
  ) {
    return null;
  }

  return {
    id: value["id"],
    type: "text",
    text: value["text"],
    align: value["align"],
    fontId: value["fontId"],
    fontSize: value["fontSize"],
    color: value["color"],
  };
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function isAnimationId(value: unknown): value is AnimationId {
  return ANIMATIONS.some((animation) => animation.id === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
