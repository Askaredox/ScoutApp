import { Metadata } from "next";
import JuegoClient from "./JuegoClient";

// Estática: GET /game exige sesión y serverRequest no lleva cookies.
export const metadata: Metadata = {
  title: "Juego",
  description: "Detalle de un juego scout: objetivo, áreas de crecimiento, materiales y desarrollo.",
  keywords: ["scouts", "scouteca", "guatemala", "juegos scout", "actividades scout"],
};

type JuegoPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function JuegoPage({ params }: JuegoPageProps) {
  const { slug } = await params;
  return <JuegoClient slug={slug} />;
}
