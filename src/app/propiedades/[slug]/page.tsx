import { notFound } from "next/navigation";
import { PROPERTIES } from "@/lib/data";
import { PropertyDetail } from "@/components/property-detail";
export function generateStaticParams() {
  return PROPERTIES.map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = PROPERTIES.find((x) => x.slug === slug);
  return {
    title: p ? `${p.title} en ${p.commune}` : "Propiedad no encontrada",
  };
}
export default async function PropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = PROPERTIES.find((p) => p.slug === slug);
  if (!property) notFound();
  return <PropertyDetail property={property} />;
}
