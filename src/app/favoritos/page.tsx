import { Catalog } from "@/components/catalog";
export const metadata = { title: "Tus favoritos" };
export default function Favorites() {
  return <Catalog favoritesOnly />;
}
