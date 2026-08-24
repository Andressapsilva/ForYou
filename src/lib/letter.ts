export type LetterTheme = {
  id: string;
  name: string;
  paper: string;
  ink: string;
  accent: string;
  decor: "none" | "flowers" | "stars" | "hearts";
  premium?: boolean;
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
    premium: true,
  },
  {
    id: "estrelas",
    name: "Estrelas",
    paper: "linear-gradient(160deg, #1E1A2B 0%, #120E1A 100%)",
    ink: "#F1EEF8",
    accent: "#EFA3B8",
    decor: "stars",
    premium: true,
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
  premium?: boolean;
}[] = [
  { id: "none", name: "Nenhuma", description: "A carta aparece direto.", emoji: "○" },
  { id: "soft", name: "Suave", description: "Um leve fade elegante.", emoji: "✿" },
  { id: "envelope", name: "Envelope", description: "O envelope abre e a carta desliza.", emoji: "💌" },
  { id: "confetti", name: "Confetes", description: "Pequenos confetes ao abrir.", emoji: "🎉", premium: true },
  { id: "hearts", name: "Corações", description: "Corações flutuando devagar.", emoji: "💗", premium: true },
  { id: "stars", name: "Estrelas", description: "Brilhos suaves no fundo.", emoji: "✨", premium: true },
];

export const EMOJI_PALETTE = ["❤️", "💌", "✨", "🌸", "🥰", "🫶", "🌙", "⭐", "🍃", "☕", "🎁", "😊"];

export type Photo = { id: string; src: string; caption: string };

export type LetterState = {
  from: string;
  to: string;
  message: string;
  photos: Photo[];
  themeId: string;
  accent: string;
  fontId: string;
  align: "left" | "center";
  animation: AnimationId;
};

export const DEFAULT_LETTER: LetterState = {
  from: "Andressa",
  to: "Jhonatan",
  message:
    "Cada palavra dessa carta foi escolhida pensando em você. Nos detalhes que só a gente entende, nos silêncios confortáveis, nas risadas fora de hora.\n\nObrigada por ser casa.",
  photos: [],
  themeId: "blush",
  accent: "#D96B8A",
  fontId: "serif",
  align: "left",
  animation: "envelope",
};

export const MOCK_PHOTOS = [
  { id: "m1", src: "", caption: "Nosso primeiro café" },
  { id: "m2", src: "", caption: "Aquele fim de tarde" },
];
