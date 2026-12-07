"use client";
import Image from "next/image";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { fileExtension } from "@/lib/games";

type DropZoneProps = {
    id: string;
    title: string;
    file: File | null;
    onFile: (file: File | null) => void;
    // Atributo `accept` real (".jpg,.png"); también filtra lo que se arrastra.
    accept: string;
    hint?: string;
    instructions?: string;
};

// Base 1024, como los límites del backend (5 MB = 5 MiB).
const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const DropZone: React.FC<DropZoneProps> = ({ id, title, file, onFile, accept, hint, instructions }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [rejected, setRejected] = useState(false);
    const preview = useMemo(
        () => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : null),
        [file],
    );
    useEffect(() => () => {
        if (preview) URL.revokeObjectURL(preview);
    }, [preview]);

    const inputId = `dropzone-file-${id}`;
    const titleId = `${id}-title`;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const allowed = accept.split(",").map((a) => a.trim().toLowerCase());

    function choose(chosen: File | undefined) {
        if (!chosen) return;
        // El `accept` del input no filtra lo que se arrastra.
        if (!allowed.includes(`.${fileExtension(chosen.name)}`)) {
            setRejected(true);
            return;
        }
        setRejected(false);
        onFile(chosen);
    }

    function remove() {
        // Vaciarlo permite volver a elegir el mismo archivo (si no, no hay `change`).
        if (inputRef.current) inputRef.current.value = "";
        setRejected(false);
        onFile(null);
    }

    function onDrop(e: React.DragEvent<HTMLLabelElement>) {
        e.preventDefault();
        setDragging(false);
        choose(e.dataTransfer.files[0]);
    }

    const describedBy = [hint && hintId, rejected && errorId].filter(Boolean).join(" ") || undefined;
    const zoneClass = dragging
        ? "border-blue-500 bg-blue-50 dark:bg-gray-600"
        : "border-gray-300 bg-gray-50 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:border-gray-500 dark:hover:bg-gray-600";

    return (
        <div>
            <span id={titleId} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {title}
            </span>
            <label
                htmlFor={inputId}
                onDragEnter={() => setDragging(true)}
                onDragOver={(e) => e.preventDefault()}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`mt-1 flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 ${zoneClass}`}
            >
                {/* Sin eventos de puntero en los hijos: si no, dragleave salta al pasar sobre ellos. */}
                <div className="pointer-events-none flex flex-col items-center justify-center pt-5 pb-6">
                    <svg
                        className="w-8 h-8 mb-4 text-gray-500 dark:text-gray-400"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 20 16"
                    >
                        <path
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                        />
                    </svg>
                    {instructions && <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">{instructions}</p>}
                    {hint && (
                        <p id={hintId} className="text-xs text-gray-500 dark:text-gray-400">
                            {hint}
                        </p>
                    )}
                </div>
                <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept={accept}
                    aria-labelledby={titleId}
                    aria-describedby={describedBy}
                    aria-invalid={rejected || undefined}
                    className="sr-only"
                    onChange={(e) => choose(e.target.files?.[0])}
                />
            </label>
            {rejected && (
                <p id={errorId} role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    Tipo de archivo no admitido. Usa: {allowed.join(", ")}.
                </p>
            )}
            {file && (
                <div className="mt-2 flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                    {preview && (
                        <Image src={preview} alt="" width={48} height={48} className="h-12 w-12 rounded object-cover" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                        <span className="font-semibold">{file.name}</span> ({formatBytes(file.size)})
                    </span>
                    <button
                        type="button"
                        onClick={remove}
                        aria-label={`Quitar ${file.name}`}
                        className="rounded-lg px-2 py-1 text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-red-400"
                    >
                        Quitar
                    </button>
                </div>
            )}
        </div>
    );
};

export default DropZone;
