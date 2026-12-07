"use client";
import CreateModal from "@/app/_components/CreateModal";
import Badge from "@/app/_components/Badge";
import GameFormModal from "@/app/_components/GameFormModal";
import Header from "@/app/_components/Header";
import Loader from "@/app/_components/Loader";
import NavBar from "@/app/_components/NavBar";
import YouTubeEmbed from "@/app/_components/YouTubeEmbed";

import { AREA_COLORS, SECTION_COLORS, formatDuration, isGameSlug, sectionLabel } from "@/lib/games";
import { Game, User } from "@/lib/interfaces";
import { isForbiddenError, request } from "@/lib/request-utils";
import { FORBIDDEN_MESSAGE } from "@/lib/utils";
import { isAxiosError } from "axios";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

const isNotFound = (err: unknown) => isAxiosError(err) && err.response?.status === 404;

type JuegoClientProps = {
  slug: string;
};

export default function JuegoClient({ slug }: JuegoClientProps) {
  const router = useRouter();
  // Un slug con otro formato no puede existir: no se llega a pedir.
  const validSlug = isGameSlug(slug);
  const [user, setUser] = useState<User | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [notFound, setNotFound] = useState(!validSlug);
  const [loadFailed, setLoadFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function loadGame() {
    if (!validSlug) return;
    try {
      setGame(await request("GET", `/game?slug=${slug}`));
      setImageFailed(false);
    } catch (err) {
      if (isNotFound(err)) setNotFound(true);
      else {
        toast.error("No se pudo cargar el juego.");
        setLoadFailed(true);
      }
    }
  }

  async function deleteGame(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!game) return;
    try {
      // undefined: el refresh falló y request() ya redirige a /logout.
      if (!(await request("DELETE", `/game?id_game=${encodeURIComponent(game.id)}`))) return;
    } catch (err) {
      if (isForbiddenError(err)) toast.error(FORBIDDEN_MESSAGE);
      else if (isNotFound(err)) {
        toast.error("El juego ya no existe.");
        router.push("/juegos");
      } else toast.error("No se pudo borrar el juego.");
      throw err;
    }
    toast.success("Juego borrado.");
    router.push("/juegos");
  }

  const isAdmin = user?.groups === "Admin";
  const backLink = (
    <Link
      href="/juegos"
      aria-label="Volver al catálogo"
      title="Volver al catálogo"
      className="inline-flex rounded-lg p-1 text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <svg className="h-6 w-6" aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 12H5m0 0 6-6m-6 6 6 6" />
      </svg>
    </Link>
  );

  return (
    <main>
      <NavBar
        callback={(me) => {
          setUser(me);
          loadGame();
        }}
      />
      <div className="md:ml-56 mt-16 md:mt-14">
        <section className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {notFound ? (
              <div className="space-y-4">
                <Header title="Juego no encontrado" />
                {backLink}
              </div>
            ) : loadFailed ? (
              <div className="space-y-4">
                {backLink}
                <p className="text-gray-600 dark:text-gray-300">No se pudo cargar el juego.</p>
              </div>
            ) : !game ? (
              <Loader />
            ) : (
              <>
                {backLink}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <Header title={game.name} />
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(true)}
                        className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-red-400"
                      >
                        Borrar
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative aspect-video overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
                  {imageFailed ? (
                    <div className="flex h-full items-center justify-center text-gray-400">
                      <svg className="h-16 w-16" aria-hidden="true" fill="none" viewBox="0 0 24 24">
                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m3 16 5-7 6 6.5m6.5 2.5L16 13l-4.286 6M14 10h.01M4 19h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z" />
                      </svg>
                    </div>
                  ) : (
                    <Image
                      src={game.image_url}
                      alt=""
                      fill
                      sizes="(max-width: 896px) 100vw, 896px"
                      className="object-contain"
                      onError={() => setImageFailed(true)}
                    />
                  )}
                </div>

                {game.video_url ? (
                  <video controls preload="metadata" src={game.video_url} className="w-full rounded-2xl bg-black" />
                ) : (
                  <YouTubeEmbed id={game.youtube_id} title={`Vídeo: ${game.name}`} />
                )}

                <div className="rounded-2xl bg-white dark:bg-gray-800 p-6 shadow space-y-4 text-gray-700 dark:text-gray-300">
                  <ul className="flex flex-wrap gap-2">
                    {game.areas.map((area) => (
                      <li key={area}>
                        <Badge label={area} color={AREA_COLORS[area]} className="px-3 py-1 text-sm" />
                      </li>
                    ))}
                  </ul>
                  <ul className="flex flex-wrap gap-2">
                    {game.sections.map((section) => (
                      <li key={section}>
                        <Badge label={sectionLabel(section)} color={SECTION_COLORS[section]} className="px-3 py-1 text-sm" />
                      </li>
                    ))}
                  </ul>
                  <p>Duración: {formatDuration(game.duration_minutes)}</p>

                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Objetivo</h2>
                  <p className="whitespace-pre-line">{game.objective}</p>

                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Materiales</h2>
                  <ul className="list-disc pl-6">
                    {game.materials.map((material, i) => (
                      <li key={i}>{material}</li>
                    ))}
                  </ul>

                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Desarrollo</h2>
                  <p className="whitespace-pre-line">{game.development}</p>

                  {game.notes && (
                    <>
                      <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Notas</h2>
                      <p className="whitespace-pre-line">{game.notes}</p>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {game && editing && <GameFormModal game={game} onClose={() => setEditing(false)} onSaved={loadGame} />}
      {game && deleting && (
        <CreateModal title="Borrar juego" toggleModal onClose={() => setDeleting(false)} onSubmit={deleteGame}>
          <p className="text-gray-700 dark:text-gray-300">
            ¿Seguro que quieres borrar «{game.name}»? Esta acción no se puede deshacer desde la aplicación.
          </p>
        </CreateModal>
      )}
    </main>
  );
}
