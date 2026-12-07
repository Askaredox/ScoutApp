"use client";
import AddButton from "@/app/_components/AddButton";
import Badge from "@/app/_components/Badge";
import FilterDropdown from "@/app/_components/FilterDropdown";
import GameCard from "@/app/_components/GameCard";
import GameFormModal from "@/app/_components/GameFormModal";
import Header from "@/app/_components/Header";
import Loader from "@/app/_components/Loader";
import NavBar from "@/app/_components/NavBar";
import SearchBar from "@/app/_components/SearchBar";

import { AREA_COLORS, SECTION_COLORS, filterGames } from "@/lib/games";
import { GAME_AREAS, GAME_SECTIONS, GameArea, GameSection, GameSummary, User } from "@/lib/interfaces";
import { request } from "@/lib/request-utils";
import React, { useState } from "react";
import toast from "react-hot-toast";

const SECTION_OPTIONS = GAME_SECTIONS.map(({ value, label }) => ({ value, label, color: SECTION_COLORS[value] }));
const AREA_OPTIONS = GAME_AREAS.map((area) => ({ value: area, label: area, color: AREA_COLORS[area] }));

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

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

  const toggleArea = (area: GameArea) => setAreas(toggle(areas, area));
  const toggleSection = (section: GameSection) => setSections(toggle(sections, section));

  const visible = games ? filterGames(games, areas, sections, searchTerm) : [];
  const active = [
    ...SECTION_OPTIONS.filter((o) => sections.includes(o.value)).map((o) => ({ ...o, remove: () => toggleSection(o.value) })),
    ...AREA_OPTIONS.filter((o) => areas.includes(o.value)).map((o) => ({ ...o, remove: () => toggleArea(o.value) })),
  ];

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

            <div className="flex flex-wrap gap-2 mb-2">
              <FilterDropdown label="Sección" options={SECTION_OPTIONS} selected={sections} onToggle={toggleSection} />
              <FilterDropdown label="Áreas de crecimiento" options={AREA_OPTIONS} selected={areas} onToggle={toggleArea} />
            </div>

            {active.length > 0 && (
              <ul className="flex flex-wrap items-center gap-2 mb-2" aria-label="Filtros activos">
                {active.map((filter) => (
                  <li key={filter.value} className="flex items-center gap-1">
                    <Badge label={filter.label} color={filter.color} className="px-3 py-1 text-sm" />
                    <button
                      type="button"
                      onClick={filter.remove}
                      aria-label={`Quitar filtro ${filter.label}`}
                      className="rounded-full px-2 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      ×
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setAreas([]);
                      setSections([]);
                    }}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                  >
                    Limpiar filtros
                  </button>
                </li>
              </ul>
            )}

            {games !== null && (
              <p role="status" className="mb-6 text-sm text-gray-600 dark:text-gray-400">
                {visible.length === 1 ? "1 juego" : `${visible.length} juegos`}
              </p>
            )}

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
