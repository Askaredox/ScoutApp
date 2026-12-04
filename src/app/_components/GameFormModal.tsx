"use client";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

import CreateModal from "@/app/_components/CreateModal";
import {
    GameForm,
    IMAGE_EXTENSIONS,
    VIDEO_EXTENSIONS,
    fileExtension,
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
    remove_video: "Quitar vídeo",
};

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
    const [removeVideo, setRemoveVideo] = useState(false);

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
            video,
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
            ...(video && { video: { extension: fileExtension(video.name) } }),
            ...(game && { id_game: game.id }),
            ...(game?.video_url && removeVideo && !video && { remove_video: true }),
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
            ["el vídeo", video, response.uploads.video],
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
                                {area}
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
                                {label}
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

                <div>
                    <label htmlFor="game-image" className={LABEL_CLASS}>
                        {game ? "Imagen nueva (opcional; vacía conserva la actual)" : "Imagen (JPG o PNG, máx. 5 MB)"}
                    </label>
                    <input id="game-image" type="file" accept={accept(IMAGE_EXTENSIONS)} onChange={(e) => setImage(e.target.files?.[0] ?? null)} className={INPUT_CLASS} />
                </div>

                <div>
                    <label htmlFor="game-video" className={LABEL_CLASS}>
                        {game?.video_url ? "Vídeo nuevo (opcional; reemplaza el actual)" : "Vídeo (opcional, MP4, máx. 100 MB)"}
                    </label>
                    <input id="game-video" type="file" accept={accept(VIDEO_EXTENSIONS)} onChange={(e) => setVideo(e.target.files?.[0] ?? null)} className={INPUT_CLASS} />
                    {game?.video_url && (
                        <label className="mt-2 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input type="checkbox" checked={removeVideo && !video} disabled={Boolean(video)} onChange={(e) => setRemoveVideo(e.target.checked)} />
                            Quitar vídeo
                        </label>
                    )}
                </div>
            </div>
        </CreateModal>
    );
};

export default GameFormModal;
