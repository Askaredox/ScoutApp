"use client";
import React, { useEffect, useId, useRef, useState } from "react";

import Badge from "@/app/_components/Badge";
import { BadgeColor } from "@/lib/games";

export type FilterOption<T extends string> = { value: T; label: string; color: BadgeColor };

type FilterDropdownProps<T extends string> = {
    label: string;
    options: FilterOption<T>[];
    selected: readonly T[];
    onToggle: (value: T) => void;
};

// Patrón disclosure (botón + panel de casillas), no `menu` ARIA: no exige navegar con flechas.
export default function FilterDropdown<T extends string>({ label, options, selected, onToggle }: FilterDropdownProps<T>) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();

    useEffect(() => {
        if (!open) return;
        // Sin mover el foco: se lo robaría a lo que se acaba de pulsar.
        const onMouseDown = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", onMouseDown);
        return () => document.removeEventListener("mousedown", onMouseDown);
    }, [open]);

    function onKeyDown(e: React.KeyboardEvent) {
        if (e.key === "Escape" && open) {
            e.stopPropagation();
            setOpen(false);
            buttonRef.current?.focus();
        }
    }

    // Solo con un destino conocido fuera: algunos navegadores no enfocan una casilla al pulsarla.
    function onBlur(e: React.FocusEvent) {
        const next = e.relatedTarget as Node | null;
        if (next && !rootRef.current?.contains(next)) setOpen(false);
    }

    return (
        <div ref={rootRef} className="relative" onKeyDown={onKeyDown} onBlur={onBlur}>
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(!open)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                {selected.length ? `${label} (${selected.length})` : label}
                <svg className="h-4 w-4" aria-hidden="true" fill="none" viewBox="0 0 24 24">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m8 10 4 4 4-4" />
                </svg>
            </button>
            {open && (
                <div
                    id={panelId}
                    className="absolute z-10 mt-2 w-56 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-3 shadow-lg"
                >
                    <fieldset className="space-y-2">
                        <legend className="sr-only">{label}</legend>
                        {options.map((option) => (
                            <label key={option.value} className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={selected.includes(option.value)}
                                    onChange={() => onToggle(option.value)}
                                />
                                <Badge label={option.label} color={option.color} />
                            </label>
                        ))}
                    </fieldset>
                </div>
            )}
        </div>
    );
}
