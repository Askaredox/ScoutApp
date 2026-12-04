import { GAME_AREAS, GAME_SECTIONS } from "@/lib/interfaces";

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
    ["video", !form.video || fileOk(form.video, VIDEO_EXTENSIONS, VIDEO_MAX_BYTES)],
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
