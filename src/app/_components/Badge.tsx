import React from "react";

import { BadgeColor } from "@/lib/games";

type BadgeProps = {
    label: string;
    color: BadgeColor;
    className?: string;
};

// Colores inline: Tailwind solo genera las clases que encuentra escritas en el código.
const Badge: React.FC<BadgeProps> = ({ label, color, className = "px-2 py-0.5 text-xs" }) => (
    <span className={`inline-block rounded-full ${className}`} style={{ backgroundColor: color.bg, color: color.text }}>
        {label}
    </span>
);

export default Badge;
