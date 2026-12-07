export interface Event_response {
    PK: string;
    title: string;
    description: string;
    post: string;
    information: string;
    created: string;
    expire_date: string;
}

export interface Folder_data {
    parent_id: string,
    id: string,
    name: string,
    can_download: boolean,
    can_view: boolean,
    type: string
}

export interface File_data {
    parent_id: string,
    id: string,
    name: string,
    data: string,
    can_download: boolean,
    can_view: boolean,
    thumbnail: string,
    created: number,
    type: string,
    description?: string
}

export interface Data {
    parent_id: string,
    id: string,
    name: string,
    data?: string,
    can_download: boolean,
    can_view: boolean,
    thumbnail?: string,
    created: number,
    type: string,
    description?: string
}

export interface Event {
    id_event: string;
    title: string;
    description: string;
    post: string;
    information: string;
    created: string;
    expire_date: string;
}

export interface Metadata<T> {
    metadata: {
        page: number, // current page
        per_page: number, // data that is supossed to be in each page
        total_pages: number, // current data that is in the page
        total: number, // total number of all items
        links: {
            first: string,
            previous: string,
            self: string,
            next: string,
            last: string
        }
    },
    data: Array<T>
}

export interface User {
    avatar: string;
    email: string;
    email_verified: string;
    groups: string;
    name: string;
    sub: string;
    section: string;
}

export interface Donation_general {
    description: string;
    goal: number;
    link: string;
}
export interface Donation_donations {
    amount: number;
    donor_name: string;
    ts: number;
}

export interface Donation {
    general: Donation_general[];
    donations: Donation_donations[];
}

export interface ApiError {
    error: string;
}

export const GAME_AREAS = [
    "Corporalidad",
    "Creatividad",
    "Carácter",
    "Afectividad",
    "Sociabilidad",
    "Espiritualidad",
] as const;

export type GameArea = (typeof GAME_AREAS)[number];

// `value` viaja en la API; `label` es lo que se muestra.
export const GAME_SECTIONS = [
    { value: "Cubil", label: "Cachorros" },
    { value: "Manada", label: "Manada" },
    { value: "Unidad", label: "Unidad" },
    { value: "Caminantes", label: "Caminantes" },
    { value: "Clan", label: "Clan" },
] as const;

export type GameSection = (typeof GAME_SECTIONS)[number]["value"];

// Respuesta de GET /game.
export interface GameSummary {
    id: string;
    slug: string;
    name: string;
    areas: GameArea[];
    sections: GameSection[];
    duration_minutes: number;
    excerpt: string;
    thumbnail_url: string | null;
    created: number;
}

// Respuesta de GET /game?slug=<slug> o ?id_game=<id>.
export interface Game {
    id: string;
    slug: string;
    name: string;
    areas: GameArea[];
    sections: GameSection[];
    duration_minutes: number;
    objective: string;
    materials: string[];
    development: string;
    notes: string | null;
    image_url: string;
    thumbnail_url: string | null;
    // Como mucho uno de video_url / youtube_id.
    video_url: string | null;
    youtube_id: string | null;
    created: number;
    updated: number;
}

// POST presignado de S3.
export interface GameUpload {
    url: string;
    fields: Record<string, string>;
}

// Respuesta de POST y PUT /game.
export interface GameSaveResponse {
    id: string;
    slug: string;
    uploads: {
        image: GameUpload | null;
        video: GameUpload | null;
    };
}

// Cuerpo de POST /game; PUT añade id_game y remove_video, e image es opcional. video,
// youtube_url y remove_video se excluyen entre sí.
// Alias y no interface: request() exige un Record<string, unknown>.
export type GameInput = {
    id_game?: string;
    name: string;
    areas: GameArea[];
    sections: GameSection[];
    duration_minutes: number;
    objective: string;
    materials: string[];
    development: string;
    notes?: string;
    image?: { extension: string };
    video?: { extension: string };
    youtube_url?: string;
    remove_video?: boolean;
};
