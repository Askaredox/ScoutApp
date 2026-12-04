"use client";
import AddButton from "@/app/_components/AddButton";
import GameCard from "@/app/_components/GameCard";
import GameFormModal from "@/app/_components/GameFormModal";
import Header from "@/app/_components/Header";
import Loader from "@/app/_components/Loader";
import NavBar from "@/app/_components/NavBar";
import SearchBar from "@/app/_components/SearchBar";

import { filterGames } from "@/lib/games";
import { GAME_AREAS, GAME_SECTIONS, GameArea, GameSection, GameSummary, User } from "@/lib/interfaces";
import { request } from "@/lib/request-utils";
import React, { useState } from "react";
import toast from "react-hot-toast";

export default function JuegosClient() {
  const [user, setUser] = useState<User | null>(null);
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const [areas, setAreas] = useState<GameArea[]>([]);
  const [sections, setSections] = useState<GameSection[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadGames() {
    try {
      // request() devuelve undefined si el refresh falla (ya redirige a /logout).
      setGames((await request("GET", "/game")) ?? []);
    } catch {
      toast.error("No se pudieron cargar los juegos.");
      setGames([]);
    }
  }

  function toggleArea(area: GameArea) {
    setAreas(areas.includes(area) ? areas.filter((a) => a !== area) : [...areas, area]);
  }

  function toggleSection(section: GameSection) {
    setSections(sections.includes(section) ? sections.filter((s) => s !== section) : [...sections, section]);
  }

  const visible = games ? filterGames(games, areas, sections, searchTerm) : [];
  const chipClass = (active: boolean) =>
    "rounded-full px-3 py-1 text-sm border transition " +
    (active
      ? "bg-blue-600 border-blue-600 text-white"
      : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700");

  return (
    <main>
      <NavBar
        callback={(me) => {
          setUser(me);
          loadGames();
        }}
      />
      <div className="md:ml-56 mt-16 md:mt-14">
        <section className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6">
          <div className="max-w-7xl mx-auto">
            <Header title="Juegos" />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 my-4">
              <SearchBar
                handleSubmit={(e: React.FormEvent<HTMLFormElement>) => e.preventDefault()}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                placeholder="Buscar juegos por nombre..."
              />
              {user?.groups === "Admin" && <AddButton text="Agregar juego" onClick={setCreating} />}
            </div>

            <div className="flex flex-wrap gap-2 mb-2" aria-label="Filtrar por área">
              {GAME_AREAS.map((area) => (
                <button
                  key={area}
                  type="button"
                  aria-pressed={areas.includes(area)}
                  onClick={() => toggleArea(area)}
                  className={chipClass(areas.includes(area))}
                >
                  {area}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 mb-6" aria-label="Filtrar por sección">
              {GAME_SECTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={sections.includes(value)}
                  onClick={() => toggleSection(value)}
                  className={chipClass(sections.includes(value))}
                >
                  {label}
                </button>
              ))}
            </div>

            {games === null ? (
              <Loader />
            ) : visible.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-300">
                {games.length ? "No hay juegos que coincidan." : "Todavía no hay juegos."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {creating && <GameFormModal onClose={() => setCreating(false)} onSaved={loadGames} />}
    </main>
  );
}
