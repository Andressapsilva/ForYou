export type LetterTheme = {
  id: string;
  name: string;
  paper: string;
  ink: string;
  accent: string;
  decor: "none" | "flowers" | "stars" | "hearts";
};

export const LETTER_THEMES: LetterTheme[] = [
  {
    id: "blush",
    name: "Blush",
    paper: "linear-gradient(160deg, #FFFFFF 0%, #FFF3F7 100%)",
    ink: "#3D3035",
    accent: "#D96B8A",
    decor: "none",
  },
  {
    id: "romantico",
    name: "Romântico",
    paper: "linear-gradient(160deg, #FFF1F4 0%, #F8DCE5 100%)",
    ink: "#5A2B39",
    accent: "#A94F69",
    decor: "hearts",
  },
  {
    id: "minimalista",
    name: "Minimalista",
    paper: "linear-gradient(160deg, #FFFFFF 0%, #FAFAF9 100%)",
    ink: "#2C2A2B",
    accent: "#8A747C",
    decor: "none",
  },
  {
    id: "noturno",
    name: "Noturno",
    paper: "linear-gradient(160deg, #251B1F 0%, #120E10 100%)",
    ink: "#F8EEF1",
    accent: "#C96B84",
    decor: "stars",
  },
  {
    id: "flores",
    name: "Flores",
    paper: "linear-gradient(160deg, #FFFAF4 0%, #FDEDE4 100%)",
    ink: "#4A3630",
    accent: "#D96B8A",
    decor: "flowers",
  },
  {
    id: "estrelas",
    name: "Estrelas",
    paper: "linear-gradient(160deg, #1E1A2B 0%, #120E1A 100%)",
    ink: "#F1EEF8",
    accent: "#EFA3B8",
    decor: "stars",
  },
];

export const LETTER_FONTS = [
  { id: "serif", name: "Serifada", stack: "var(--font-serif)" },
  { id: "hand", name: "Manuscrita", stack: "var(--font-hand)" },
  { id: "sans", name: "Moderna", stack: "var(--font-sans)" },
];

export const ACCENT_COLORS = ["#D96B8A", "#EFA3B8", "#A94F69", "#C58F6B", "#7C8AA8", "#6E7F72"];

export type AnimationId = "none" | "soft" | "envelope" | "confetti" | "hearts" | "stars";

export const ANIMATIONS: {
  id: AnimationId;
  name: string;
  description: string;
  emoji: string;
}[] = [
  { id: "none", name: "Nenhuma", description: "A carta aparece direto.", emoji: "○" },
  { id: "soft", name: "Suave", description: "Um leve fade elegante.", emoji: "✿" },
  {
    id: "envelope",
    name: "Envelope",
    description: "O envelope abre e a carta desliza.",
    emoji: "💌",
  },
  {
    id: "confetti",
    name: "Confetes",
    description: "Pequenos confetes ao abrir.",
    emoji: "🎉",
  },
  {
    id: "hearts",
    name: "Corações",
    description: "Corações flutuando devagar.",
    emoji: "💗",
  },
  {
    id: "stars",
    name: "Estrelas",
    description: "Brilhos suaves no fundo.",
    emoji: "✨",
  },
];

export const EMOJI_PALETTE = [
  "❤️",
  "💌",
  "✨",
  "🌸",
  "🥰",
  "🫶",
  "🌙",
  "⭐",
  "🍃",
  "☕",
  "🎁",
  "😊",
];

export type PhotoCrop = {
  x: number;
  y: number;
  zoom: number;
  rotation: number;
};

export const DEFAULT_PHOTO_CROP: PhotoCrop = { x: 0, y: 0, zoom: 1, rotation: 0 };

export type Photo = {
  id: string;
  src: string;
  caption: string;
  crop: PhotoCrop;
};

export type TextContentBlock = {
  id: string;
  type: "text";
  text: string;
  align: "left" | "center";
  fontId: string;
  fontSize: number;
  color: string;
};

export type PhotoContentBlock = {
  id: string;
  type: "photo";
  photoId: string;
};

export type LetterBlock = TextContentBlock | PhotoContentBlock;

export type LetterState = {
  from: string;
  to: string;
  /** First text block, retained as a compatibility alias for older integrations. */
  message: string;
  blocks: LetterBlock[];
  photos: Photo[];
  themeId: string;
  accent: string;
  fontId: string;
  align: "left" | "center";
  animation: AnimationId;
};

let blockIdSequence = 0;

export function createLetterId(prefix: string): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") return `${prefix}-${randomUUID.call(globalThis.crypto)}`;
  blockIdSequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${blockIdSequence.toString(36)}`;
}

export function createTextBlock(
  text = "",
  options: Partial<Omit<TextContentBlock, "type" | "text">> & { id?: string } = {},
): TextContentBlock {
  return {
    id: options.id ?? createLetterId("text"),
    type: "text",
    text,
    align: options.align ?? "left",
    fontId: options.fontId ?? "serif",
    fontSize: options.fontSize ?? 17,
    color: options.color ?? "theme",
  };
}

export function createPhotoBlock(photoId: string): PhotoContentBlock {
  return { id: createLetterId("photo"), type: "photo", photoId };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizePhoto(value: unknown): Photo | null {
  if (!isRecord(value)) return null;
  if (
    typeof value["id"] !== "string" ||
    typeof value["src"] !== "string" ||
    typeof value["caption"] !== "string"
  ) {
    return null;
  }

  const crop = isRecord(value["crop"]) ? value["crop"] : DEFAULT_PHOTO_CROP;
  const zoom = finiteNumber(crop["zoom"], 1, 1, 3);
  const offsetLimit = Math.max(0, (zoom - 1) * 50);
  return {
    id: value["id"],
    src: value["src"],
    caption: value["caption"],
    crop: {
      x: finiteNumber(crop["x"], 0, -offsetLimit, offsetLimit),
      y: finiteNumber(crop["y"], 0, -offsetLimit, offsetLimit),
      zoom,
      rotation: [0, 90, 180, 270].includes(Number(crop["rotation"])) ? Number(crop["rotation"]) : 0,
    },
  };
}

function finiteNumber(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

function normalizeTextBlock(value: unknown): TextContentBlock | null {
  if (!isRecord(value) || value["type"] !== "text") return null;
  if (
    typeof value["id"] !== "string" ||
    typeof value["text"] !== "string" ||
    (value["align"] !== "left" && value["align"] !== "center") ||
    typeof value["fontId"] !== "string"
  ) {
    return null;
  }

  return {
    id: value["id"],
    type: "text",
    text: value["text"],
    align: value["align"],
    fontId: LETTER_FONTS.some((font) => font.id === value["fontId"]) ? value["fontId"] : "serif",
    fontSize: finiteNumber(value["fontSize"], 12, 8, 30),
    color:
      value["color"] === "theme" ||
      (typeof value["color"] === "string" && /^#[\da-f]{6}$/i.test(value["color"]))
        ? value["color"]
        : "theme",
  };
}

function normalizePhotoBlock(value: unknown, photoIds: Set<string>): PhotoContentBlock | null {
  if (!isRecord(value) || value["type"] !== "photo") return null;
  if (
    typeof value["id"] !== "string" ||
    typeof value["photoId"] !== "string" ||
    !photoIds.has(value["photoId"])
  ) {
    return null;
  }
  return { id: value["id"], type: "photo", photoId: value["photoId"] };
}

export function normalizeLetterState(value: unknown): LetterState {
  const candidate = isRecord(value) ? value : {};
  const photos = Array.isArray(candidate["photos"])
    ? candidate["photos"]
        .map(normalizePhoto)
        .filter((photo): photo is Photo => photo !== null)
        .slice(0, 5)
    : [];
  const photoIds = new Set(photos.map((photo) => photo.id));
  const existingBlocks = Array.isArray(candidate["blocks"])
    ? candidate["blocks"]
        .map((block) =>
          isRecord(block) && block["type"] === "photo"
            ? normalizePhotoBlock(block, photoIds)
            : normalizeTextBlock(block),
        )
        .filter((block): block is LetterBlock => block !== null)
    : [];

  const message = typeof candidate["message"] === "string" ? candidate["message"] : "";
  const legacyBlocks = [
    createTextBlock(message, {
      align: candidate["align"] === "center" ? "center" : "left",
      fontId:
        typeof candidate["fontId"] === "string" &&
        LETTER_FONTS.some((font) => font.id === candidate["fontId"])
          ? candidate["fontId"]
          : "serif",
    }),
    ...photos.map((photo) => createPhotoBlock(photo.id)),
  ];
  const blocks = existingBlocks.length > 0 ? existingBlocks : legacyBlocks;
  if (!blocks.some((block) => block.type === "text")) {
    blocks.unshift(createTextBlock(""));
  }
  const referencedPhotos = new Set(
    blocks.flatMap((block) => (block.type === "photo" ? [block.photoId] : [])),
  );
  for (const photo of photos) {
    if (!referencedPhotos.has(photo.id)) blocks.push(createPhotoBlock(photo.id));
  }

  const firstText = blocks.find((block): block is TextContentBlock => block.type === "text");
  return {
    from: typeof candidate["from"] === "string" ? candidate["from"] : "",
    to: typeof candidate["to"] === "string" ? candidate["to"] : "",
    message: firstText?.text ?? "",
    blocks,
    photos,
    themeId:
      typeof candidate["themeId"] === "string" &&
      LETTER_THEMES.some((theme) => theme.id === candidate["themeId"])
        ? candidate["themeId"]
        : "blush",
    accent:
      typeof candidate["accent"] === "string" && /^#[\da-f]{6}$/i.test(candidate["accent"])
        ? candidate["accent"]
        : "#D96B8A",
    fontId:
      typeof candidate["fontId"] === "string" &&
      LETTER_FONTS.some((font) => font.id === candidate["fontId"])
        ? candidate["fontId"]
        : "serif",
    align: candidate["align"] === "center" ? "center" : "left",
    animation: ANIMATIONS.some((animation) => animation.id === candidate["animation"])
      ? (candidate["animation"] as AnimationId)
      : "envelope",
  };
}

export const DEFAULT_LETTER: LetterState = {
  from: "",
  to: "",
  message: "",
  blocks: [createTextBlock("", { id: "text-default" })],
  photos: [],
  themeId: "blush",
  accent: "#D96B8A",
  fontId: "serif",
  align: "left",
  animation: "envelope",
};

const LETTER_EXAMPLES_SOURCE: {
  id: string;
  label: string;
  emoji: string;
  letter: LetterState;
}[] = [
  {
    id: "aniversario",
    label: "Carta de aniversário",
    emoji: "🎂",
    letter: {
      ...DEFAULT_LETTER,
      to: "Alguém especial",
      from: "Com carinho",
      message:
        "Que seu novo ciclo venha cheio de momentos leves e motivos para sorrir. Feliz aniversário!",
      themeId: "estrelas",
      accent: "#EFA3B8",
      animation: "stars",
    },
  },
  {
    id: "romantica",
    label: "Carta romântica",
    emoji: "💗",
    letter: {
      ...DEFAULT_LETTER,
      to: "Meu amor",
      from: "Com amor",
      message: "Entre tantos caminhos, meu lugar favorito continua sendo ao seu lado.",
      themeId: "romantico",
      accent: "#A94F69",
      animation: "hearts",
    },
  },
  {
    id: "amizade",
    label: "Carta de amizade",
    emoji: "🫶",
    letter: {
      ...DEFAULT_LETTER,
      to: "Pessoa querida",
      from: "Sua amizade",
      message:
        "Obrigada por transformar dias comuns em boas histórias. Ter você por perto faz diferença.",
      themeId: "blush",
      align: "center",
      animation: "soft",
    },
  },
  {
    id: "agradecimento",
    label: "Carta de agradecimento",
    emoji: "🌷",
    letter: {
      ...DEFAULT_LETTER,
      to: "Quem esteve comigo",
      from: "Com gratidão",
      message:
        "Seu cuidado chegou na hora certa. Obrigada por estar por perto e tornar tudo mais leve.",
      themeId: "flores",
      accent: "#D96B8A",
      animation: "soft",
    },
  },
  {
    id: "saudade",
    label: "Carta de saudade",
    emoji: "🌙",
    letter: {
      ...DEFAULT_LETTER,
      to: "Quem faz falta",
      from: "Com saudade",
      message:
        "A distância muda os dias, mas não diminui o carinho. Espero que a gente se encontre logo.",
      themeId: "noturno",
      fontId: "hand",
      animation: "stars",
    },
  },
  {
    id: "desculpas",
    label: "Carta de pedido de desculpas",
    emoji: "🕊️",
    letter: {
      ...DEFAULT_LETTER,
      to: "Pessoa importante",
      from: "Com sinceridade",
      message: "Eu reconheço que poderia ter agido melhor. Sinto muito e quero aprender com isso.",
      themeId: "minimalista",
      fontId: "sans",
      animation: "soft",
    },
  },
  {
    id: "motivacao",
    label: "Carta de motivação e apoio",
    emoji: "✨",
    letter: {
      ...DEFAULT_LETTER,
      to: "Você",
      from: "Alguém que acredita em você",
      message: "Um passo de cada vez também é caminho. Você não precisa passar por tudo sem apoio.",
      themeId: "estrelas",
      fontId: "sans",
      animation: "stars",
    },
  },
  {
    id: "especial",
    label: "Carta para alguém especial",
    emoji: "💌",
    letter: {
      ...DEFAULT_LETTER,
      to: "Alguém especial",
      from: "Com carinho",
      message: "Só queria lembrar que sua presença deixa o mundo um pouco mais bonito.",
      themeId: "blush",
      fontId: "hand",
      animation: "envelope",
    },
  },
  {
    id: "namorados",
    label: "Carta de Dia dos Namorados",
    emoji: "❤️",
    letter: {
      ...DEFAULT_LETTER,
      to: "Meu bem",
      from: "Seu par",
      message: "Hoje é uma boa desculpa para dizer de novo: gosto de construir a vida ao seu lado.",
      themeId: "romantico",
      align: "center",
      animation: "hearts",
    },
  },
  {
    id: "conquista",
    label: "Carta de comemoração de uma conquista",
    emoji: "🏆",
    letter: {
      ...DEFAULT_LETTER,
      to: "Quem chegou lá",
      from: "Na sua torcida",
      message:
        "Você se dedicou, persistiu e conseguiu. Que orgulho ver essa conquista ganhar vida!",
      themeId: "flores",
      accent: "#C58F6B",
      animation: "confetti",
    },
  },
];

export const LETTER_EXAMPLES = LETTER_EXAMPLES_SOURCE.map((example) => ({
  ...example,
  letter: {
    ...example.letter,
    blocks: [
      createTextBlock(example.letter.message, {
        id: `${example.id}-text-1`,
        align: example.letter.align,
        fontId: example.letter.fontId,
      }),
    ],
  },
}));

export const MOCK_PHOTOS = [
  { id: "m1", src: "", caption: "Nosso primeiro café", crop: DEFAULT_PHOTO_CROP },
  { id: "m2", src: "", caption: "Aquele fim de tarde", crop: DEFAULT_PHOTO_CROP },
];
