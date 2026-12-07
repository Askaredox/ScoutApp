"use client";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

import Badge from "@/app/_components/Badge";
import CreateModal from "@/app/_components/CreateModal";
import DropZone from "@/app/_components/DropZone";
import YouTubeEmbed from "@/app/_components/YouTubeEmbed";
import {
    AREA_COLORS,
    GameForm,
    IMAGE_EXTENSIONS,
    SECTION_COLORS,
    VIDEO_EXTENSIONS,
    fileExtension,
    parseYoutubeId,
    validateGameForm,
} from "@/lib/games";
import {
    ApiError,
    GAME_AREAS,
    GAME_SECTIONS,
    Game,
    GameArea,
    GameInput,
    GameSaveResponse,
    GameSection,
    GameUpload,
} from "@/lib/interfaces";
import { isForbiddenError, request } from "@/lib/request-utils";
import { FORBIDDEN_MESSAGE, upload_presigned_post } from "@/lib/utils";

type GameFormModalProps = {
    // Con `game` edita ese juego; sin él, da de alta uno nuevo.
    game?: Game;
    onClose: () => void;
    onSaved: () => void;
};

const FIELD_LABELS: Record<string, string> = {
    name: "Nombre",
    areas: "Áreas de crecimiento",
    sections: "Secciones",
    duration_minutes: "Duración (minutos)",
    objective: "Objetivo",
    materials: "Materiales",
    development: "Desarrollo",
    notes: "Notas",
    image: "Imagen",
    video: "Vídeo",
    youtube_url: "Enlace de YouTube",
    remove_video: "Vídeo",
};

type VideoMode = "none" | "mp4" | "youtube";

const VIDEO_MODES: [VideoMode, string][] = [
    ["none", "Sin vídeo"],
    ["mp4", "Subir MP4"],
    ["youtube", "Enlace de YouTube"],
];

const INPUT_CLASS =
    "mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-sm p-3 focus:outline-none focus:ring-2 focus:ring-primary-500";
const LABEL_CLASS = "block text-sm font-medium text-gray-700 dark:text-gray-300";

const accept = (extensions: string[]) => extensions.map((e) => `.${e}`).join(",");

const GameFormModal: React.FC<GameFormModalProps> = ({ game, onClose, onSaved }) => {
    const mode = game ? "edit" : "create";
    const router = useRouter();
    const [name, setName] = useState(game?.name ?? "");
    const [nameTaken, setNameTaken] = useState(false);
    const [areas, setAreas] = useState<GameArea[]>(game?.areas ?? []);
    const [sections, setSections] = useState<GameSection[]>(game?.sections ?? []);
    const [duration, setDuration] = useState(game ? String(game.duration_minutes) : "");
    const [objective, setObjective] = useState(game?.objective ?? "");
    const [materials, setMaterials] = useState(game?.materials.join("\n") ?? "");
    const [development, setDevelopment] = useState(game?.development ?? "");
    const [notes, setNotes] = useState(game?.notes ?? "");
    const [image, setImage] = useState<File | null>(null);
    const [video, setVideo] = useState<File | null>(null);
    // Tipo de vídeo que ya tiene el juego; el backend guarda como mucho uno.
    const current: VideoMode = game?.video_url ? "mp4" : game?.youtube_id ? "youtube" : "none";
    const [videoMode, setVideoMode] = useState<VideoMode>(current);
    const [youtubeUrl, setYoutubeUrl] = useState("");
    const youtubeText = youtubeUrl.trim();
    // Se valida lo mismo que se envía.
    const youtubeId = parseYoutubeId(youtubeText);
    const youtubeInvalid = youtubeText !== "" && youtubeId === null;

    function toggleArea(area: GameArea) {
        setAreas(areas.includes(area) ? areas.filter((a) => a !== area) : [...areas, area]);
    }

    function toggleSection(section: GameSection) {
        setSections(sections.includes(section) ? sections.filter((s) => s !== section) : [...sections, section]);
    }

    function saveError(err: unknown): string {
        if (isForbiddenError(err)) return FORBIDDEN_MESSAGE;
        if (isAxiosError<ApiError & { field?: string }>(err)) {
            const field = err.response?.data?.field;
            if (err.response?.status === 400 && field) {
                return `Revisa el campo: ${FIELD_LABELS[field] ?? field}.`;
            }
            if (err.response?.status === 404) return "El juego ya no existe.";
        }
        return "No se pudo guardar el juego.";
    }

    // Rechazar mantiene abierto el modal (contrato de CreateModal).
    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form: GameForm = {
            name,
            areas,
            sections,
            duration_minutes: Number(duration),
            objective,
            materials: materials.split("\n").map((m) => m.trim()).filter(Boolean),
            development,
            notes,
            image,
            video: videoMode === "mp4" ? video : null,
            // Vacío conserva el vídeo actual si ya era de YouTube; si no, es un error de campo.
            youtube_url: videoMode === "youtube" && (youtubeText || current !== "youtube") ? youtubeText : null,
            videoRequired: videoMode === "mp4" && current !== "mp4",
        };
        const field = validateGameForm(form, mode);
        if (field) {
            toast.error(`Revisa el campo: ${FIELD_LABELS[field]}.`);
            throw new Error(field);
        }

        const body: GameInput = {
            name: form.name,
            areas,
            sections,
            duration_minutes: form.duration_minutes,
            objective,
            materials: form.materials,
            development,
            notes,
            ...(image && { image: { extension: fileExtension(image.name) } }),
            ...(form.video && { video: { extension: fileExtension(form.video.name) } }),
            ...(form.youtube_url !== null && { youtube_url: form.youtube_url }),
            ...(game && { id_game: game.id }),
            ...(videoMode === "none" && current !== "none" && { remove_video: true }),
        };

        let response: GameSaveResponse | undefined;
        try {
            response = await request(game ? "PUT" : "POST", "/game", "application/json", body);
        } catch (err) {
            if (isAxiosError<ApiError>(err) && err.response?.status === 409 && err.response.data?.error === "slug_taken") {
                setNameTaken(true);
                throw err;
            }
            toast.error(saveError(err));
            if (isAxiosError(err) && err.response?.status === 404) router.push("/juegos");
            throw err;
        }
        if (!response) return;

        const pending: [string, File | null, GameUpload | null][] = [
            ["la imagen", image, response.uploads.image],
            ["el vídeo", form.video, response.uploads.video],
        ];
        const results = await Promise.allSettled(
            pending.map(([, file, upload]) => (file && upload ? upload_presigned_post(file, upload) : null)),
        );
        const failed = pending.filter((_, i) => results[i].status === "rejected").map(([label]) => label);
        if (failed.length) {
            toast.error(`El juego se guardó, pero no se pudo subir ${failed.join(" ni ")}. Edítalo para reintentar.`);
        } else {
            toast.success("Juego guardado.");
        }
        onSaved();
    }

    return (
        <CreateModal title={game ? "Editar juego" : "Agregar juego"} toggleModal onClose={onClose} onSubmit={handleSubmit}>
            <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-2">
                <div>
                    <label htmlFor="game-name" className={LABEL_CLASS}>Nombre</label>
                    <input
                        id="game-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            setNameTaken(false);
                        }}
                        aria-invalid={nameTaken || undefined}
                        aria-describedby={nameTaken ? "game-name-error" : undefined}
                        className={INPUT_CLASS}
                    />
                    {nameTaken && (
                        <p id="game-name-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                            Ya existe un juego con un nombre equivalente
                        </p>
                    )}
                </div>

                <fieldset>
                    <legend className={LABEL_CLASS}>Áreas de crecimiento</legend>
                    <div className="mt-1 flex flex-wrap gap-3">
                        {GAME_AREAS.map((area) => (
                            <label key={area} className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
                                <input type="checkbox" checked={areas.includes(area)} onChange={() => toggleArea(area)} />
                                <Badge label={area} color={AREA_COLORS[area]} />
                            </label>
                        ))}
                    </div>
                </fieldset>

                <fieldset>
                    <legend className={LABEL_CLASS}>Secciones</legend>
                    <div className="mt-1 flex flex-wrap gap-3">
                        {GAME_SECTIONS.map(({ value, label }) => (
                            <label key={value} className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
                                <input type="checkbox" checked={sections.includes(value)} onChange={() => toggleSection(value)} />
                                <Badge label={label} color={SECTION_COLORS[value]} />
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <label htmlFor="game-duration" className={LABEL_CLASS}>Duración (minutos)</label>
                    <input id="game-duration" type="number" min={1} max={600} step={1} value={duration} onChange={(e) => setDuration(e.target.value)} className={INPUT_CLASS} />
                </div>

                <div>
                    <label htmlFor="game-objective" className={LABEL_CLASS}>Objetivo</label>
                    <textarea id="game-objective" value={objective} onChange={(e) => setObjective(e.target.value)} className={INPUT_CLASS} />
                </div>

                <div>
                    <label htmlFor="game-materials" className={LABEL_CLASS}>Materiales (uno por línea)</label>
                    <textarea id="game-materials" value={materials} onChange={(e) => setMaterials(e.target.value)} className={INPUT_CLASS} />
                </div>

                <div>
                    <label htmlFor="game-development" className={LABEL_CLASS}>Desarrollo</label>
                    <textarea id="game-development" rows={6} value={development} onChange={(e) => setDevelopment(e.target.value)} className={INPUT_CLASS} />
                </div>

                <div>
                    <label htmlFor="game-notes" className={LABEL_CLASS}>Notas (opcional)</label>
                    <textarea id="game-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className={INPUT_CLASS} />
                </div>

                <DropZone
                    id="game-image"
                    title={game ? "Imagen nueva (opcional; vacía conserva la actual)" : "Imagen"}
                    file={image}
                    onFile={setImage}
                    accept={accept(IMAGE_EXTENSIONS)}
                    hint="JPG o PNG, máx. 5 MB"
                    instructions="Haz clic para elegir la imagen o arrástrala aquí"
                />

                <fieldset className="space-y-3">
                    <legend className={LABEL_CLASS}>Vídeo</legend>
                    <div className="flex flex-wrap gap-4">
                        {VIDEO_MODES.map(([value, label]) => (
                            <label key={value} className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
                                <input type="radio" name="game-video-mode" value={value} checked={videoMode === value} onChange={() => setVideoMode(value)} />
                                {label}
                            </label>
                        ))}
                    </div>

                    {videoMode === "mp4" && (
                        <>
                            <DropZone
                                id="game-video"
                                title={current === "mp4" ? "MP4 nuevo (opcional; vacío conserva el actual)" : "Archivo MP4"}
                                file={video}
                                onFile={setVideo}
                                accept={accept(VIDEO_EXTENSIONS)}
                                hint="MP4, máx. 100 MB"
                                instructions="Haz clic para elegir el vídeo o arrástralo aquí"
                            />
                            {!video && game?.video_url && (
                                <video controls preload="metadata" src={game.video_url} className="w-full rounded-2xl bg-black" />
                            )}
                        </>
                    )}

                    {videoMode === "youtube" && (
                        <div className="space-y-3">
                            <div>
                                <label htmlFor="game-youtube" className={LABEL_CLASS}>
                                    {current === "youtube" ? "URL de YouTube nueva (opcional; vacía conserva la actual)" : "URL de YouTube"}
                                </label>
                                <input
                                    id="game-youtube"
                                    type="text"
                                    inputMode="url"
                                    placeholder="https://youtu.be/…"
                                    value={youtubeUrl}
                                    onChange={(e) => setYoutubeUrl(e.target.value)}
                                    aria-invalid={youtubeInvalid || undefined}
                                    aria-describedby={youtubeInvalid ? "game-youtube-error" : undefined}
                                    className={INPUT_CLASS}
                                />
                                {youtubeInvalid && (
                                    <p id="game-youtube-error" role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                                        Enlace de YouTube no válido
                                    </p>
                                )}
                            </div>
                            {youtubeId ? (
                                <YouTubeEmbed id={youtubeId} title="Vista previa del vídeo" />
                            ) : (
                                !youtubeText && current === "youtube" && <YouTubeEmbed id={game?.youtube_id} title="Vídeo actual" />
                            )}
                        </div>
                    )}
                </fieldset>
            </div>
        </CreateModal>
    );
};

export default GameFormModal;
