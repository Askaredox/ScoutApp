"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";

import { formatDuration, isGameSlug, sectionLabel } from "@/lib/games";
import { GameSummary } from "@/lib/interfaces";

type GameCardProps = {
    game: GameSummary;
};

const GameCard: React.FC<GameCardProps> = ({ game }) => {
    // La miniatura puede no existir aún (o nunca, si la subida falló).
    const [imageFailed, setImageFailed] = useState(false);

    const content = (
        <>
            <div className="relative aspect-video bg-gray-100 dark:bg-gray-700">
                {game.thumbnail_url && !imageFailed ? (
                    <Image
                        src={game.thumbnail_url}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-gray-400">
                        <svg className="h-12 w-12" aria-hidden="true" fill="none" viewBox="0 0 24 24">
                            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m3 16 5-7 6 6.5m6.5 2.5L16 13l-4.286 6M14 10h.01M4 19h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z" />
                        </svg>
                    </div>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
                <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{game.name}</h2>
                <p className="flex-1 text-sm text-gray-600 dark:text-gray-300">{game.excerpt}</p>
                <ul className="flex flex-wrap gap-1">
                    {game.areas.map((area) => (
                        <li key={area} className="rounded-full bg-blue-100 dark:bg-blue-900 px-2 py-0.5 text-xs text-blue-800 dark:text-blue-200">
                            {area}
                        </li>
                    ))}
                </ul>
                <ul className="flex flex-wrap gap-1">
                    {game.sections.map((section) => (
                        <li key={section} className="rounded-full bg-green-100 dark:bg-green-900 px-2 py-0.5 text-xs text-green-800 dark:text-green-200">
                            {sectionLabel(section)}
                        </li>
                    ))}
                </ul>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatDuration(game.duration_minutes)}</p>
            </div>
        </>
    );
    const className = "flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow";

    // El slug viene de la API: si no tiene el formato esperado no se convierte en URL.
    return isGameSlug(game.slug) ? (
        <Link
            href={`/juegos/${game.slug}`}
            className={`${className} hover:shadow-lg transition focus:outline-none focus:ring-2 focus:ring-blue-500`}
        >
            {content}
        </Link>
    ) : (
        <div className={className}>{content}</div>
    );
};

export default GameCard;
