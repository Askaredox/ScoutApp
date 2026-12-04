import { Metadata } from "next";
import JuegosClient from "./JuegosClient";

export const metadata: Metadata = {
  title: "Juegos",
  description: "Catálogo de juegos y actividades scout con su objetivo, áreas de crecimiento, materiales y desarrollo.",
  keywords: ["scouts", "scouteca", "guatemala", "juegos scout", "actividades scout", "áreas de crecimiento"],
};

export default function JuegosPage() {
  return <JuegosClient />;
}
