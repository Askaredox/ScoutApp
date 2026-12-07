import { GAME_AREAS, GAME_SECTIONS, GameArea, GameSection } from "@/lib/interfaces";

// Mismos límites que el backend (game_common.py).
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const NAME_MAX = 100;
const SLUG_MAX = 100;
const OBJECTIVE_MAX = 1000;
const DEVELOPMENT_MAX = 10000;
const NOTES_MAX = 2000;
const MATERIALS_MAX = 50;
const MATERIAL_MAX = 100;
const DURATION_MIN = 1;
const DURATION_MAX = 600;
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png"];
export const VIDEO_EXTENSIONS = ["mp4"];
const YOUTUBE_URL_MAX = 300;
const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];

export type GameForm = {
  name: string;
  areas: string[];
  sections: string[];
  duration_minutes: number;
  objective: string;
  materials: string[];
  development: string;
  notes: string;
  image: File | null;
  video: File | null;
  // null: no se envía.
  youtube_url: string | null;
  // Se eligió un tipo de vídeo nuevo (MP4) sin conservar el actual: el archivo es obligatorio.
  videoRequired: boolean;
};

export const isYoutubeId = (v: unknown): v is string =>
  typeof v === "string" && /^[A-Za-z0-9_-]{11}$/.test(v);

// Lo mismo que quita `str.strip()` en Python; `trim()` difiere en \x1c-\x1f, \x85 y \ufeff.
const PY_STRIP =
  /^[\t\n\v\f\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\t\n\v\f\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/g;

/**
 * Id del vídeo de un enlace https de YouTube en una de las formas admitidas, o null: la
 * misma regla que `parse_youtube_id` del backend. Sin `new URL()`, que normaliza `\` a `/`,
 * quita el puerto 443 y pasa el host por IDNA: aceptaría enlaces que el backend rechaza.
 */
export function parseYoutubeId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.replace(PY_STRIP, "");
  if (url.length > YOUTUBE_URL_MAX || !/^[\x21-\x7e]+$/.test(url)) return null;
  const parts = /^https:\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?(?:#.*)?$/i.exec(url);
  if (!parts) return null;
  const [, netloc, path, query = ""] = parts;
  const host = netloc.toLowerCase();
  if (!YOUTUBE_HOSTS.includes(host)) return null;
  if (host === "youtu.be") return /^\/([A-Za-z0-9_-]{11})$/.exec(path)?.[1] ?? null;
  const embedded = /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})$/.exec(path);
  if (embedded) return embedded[1];
  if (path !== "/watch") return null;
  // El "&" evita que URLSearchParams descarte un "?" inicial que `parse_qs` conserva en la clave.
  const ids = new URLSearchParams("&" + query).getAll("v");
  return ids.length === 1 && isYoutubeId(ids[0]) ? ids[0] : null;
}

export type BadgeColor = { bg: string; text: string };

const WHITE = "#ffffff";
// gray-900 de Tailwind.
const DARK = "#101828";

// Colores oficiales con el texto que da contraste AA (≥ 4.5). Afectividad (#EE3839) no llega
// a 4.5 con ninguno de los dos: se oscurece lo mínimo (#DE3435) conservando el tono.
export const SECTION_COLORS: Record<GameSection, BadgeColor> = {
  Cubil: { bg: "#528fcc", text: DARK },
  Manada: { bg: "#ffc800", text: DARK },
  Unidad: { bg: "#06692d", text: WHITE },
  Caminantes: { bg: "#133370", text: WHITE },
  Clan: { bg: "#c90202", text: WHITE },
};

export const AREA_COLORS: Record<GameArea, BadgeColor> = {
  Corporalidad: { bg: "#3a447c", text: WHITE },
  Creatividad: { bg: "#773c81", text: WHITE },
  Carácter: { bg: "#f36c2e", text: DARK },
  Afectividad: { bg: "#de3435", text: WHITE },
  Sociabilidad: { bg: "#f79923", text: DARK },
  Espiritualidad: { bg: "#45b749", text: DARK },
};

// Misma definición que `_visible` del backend: control, formato y separadores no cuentan.
const visible = (text: string) => text.replace(/[\p{Cc}\p{Cf}\p{Z}]/gu, "") !== "";

// Code points, como `len` en Python: un emoji cuenta 1. Sin nada visible cuenta 0.
const length = (text: string) => (visible(text) ? Array.from(text.trim()).length : 0);

const textOk = (text: string, min: number, max: number) =>
  typeof text === "string" && length(text) >= min && length(text) <= max;

export const fileExtension = (name: string): string =>
  name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";

const choicesOk = (values: string[], allowed: readonly string[]) =>
  values.length > 0 && new Set(values).size === values.length && values.every((v) => allowed.includes(v));

const SECTION_VALUES: readonly string[] = GAME_SECTIONS.map((s) => s.value);

export const sectionLabel = (value: string): string =>
  GAME_SECTIONS.find((s) => s.value === value)?.label ?? value;

export const isGameSlug = (v: unknown): v is string =>
  typeof v === "string" && v.length <= SLUG_MAX && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);

const fileOk = (file: File, extensions: string[], maxBytes: number) =>
  extensions.includes(fileExtension(file.name)) && file.size >= 1 && file.size <= maxBytes;

/** Primer campo inválido, en el mismo orden que el backend, o null si todo es válido. */
export function validateGameForm(form: GameForm, mode: "create" | "edit"): string | null {
  const { areas, sections, materials, duration_minutes: duration } = form;
  const checks: [string, boolean][] = [
    ["name", textOk(form.name, 1, NAME_MAX)],
    ["areas", choicesOk(areas, GAME_AREAS)],
    ["sections", choicesOk(sections, SECTION_VALUES)],
    [
      "duration_minutes",
      Number.isInteger(duration) && duration >= DURATION_MIN && duration <= DURATION_MAX,
    ],
    ["objective", textOk(form.objective, 1, OBJECTIVE_MAX)],
    [
      "materials",
      materials.length >= 1 &&
        materials.length <= MATERIALS_MAX &&
        materials.every((m) => textOk(m, 1, MATERIAL_MAX)),
    ],
    ["development", textOk(form.development, 1, DEVELOPMENT_MAX)],
    ["notes", textOk(form.notes, 0, NOTES_MAX)],
    [
      "image",
      form.image ? fileOk(form.image, IMAGE_EXTENSIONS, IMAGE_MAX_BYTES) : mode === "edit",
    ],
    ["video", form.video ? fileOk(form.video, VIDEO_EXTENSIONS, VIDEO_MAX_BYTES) : !form.videoRequired],
    // Como en el backend, vídeo y enlace se excluyen.
    [
      "youtube_url",
      form.youtube_url === null || (!form.video && parseYoutubeId(form.youtube_url) !== null),
    ],
  ];
  return checks.find(([, ok]) => !ok)?.[0] ?? null;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const matches = (selected: readonly string[], values: readonly string[]) =>
  selected.length === 0 || values.some((v) => selected.includes(v));

/** Áreas y secciones en OR dentro de cada grupo (vacío no filtra); grupos y búsqueda en AND. */
export function filterGames<
  T extends { name: string; areas: readonly string[]; sections: readonly string[] },
>(games: T[], areas: readonly string[], sections: readonly string[], query: string): T[] {
  const needle = normalize(query.trim());
  return games.filter(
    (game) =>
      matches(areas, game.areas) &&
      matches(sections, game.sections) &&
      normalize(game.name).includes(needle),
  );
}
