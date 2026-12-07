import React from "react";

import { isYoutubeId } from "@/lib/games";

type YouTubeEmbedProps = {
    id: unknown;
    title: string;
};

const YouTubeEmbed: React.FC<YouTubeEmbedProps> = ({ id, title }) => {
    // El id viene de la API: si no tiene el formato de YouTube no se mete en la URL.
    if (!isYoutubeId(id)) return null;
    return (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <iframe
                src={`https://www.youtube-nocookie.com/embed/${id}`}
                title={title}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 h-full w-full"
            />
        </div>
    );
};

export default YouTubeEmbed;
