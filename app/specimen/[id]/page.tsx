import { notFound } from "next/navigation";
import { PRODUCTS, byId } from "@/lib/products";
import { ProductDossier } from "@/components/dossier/ProductDossier";

export const dynamicParams = false;

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/specimen/[id]">) {
  const { id } = await params;
  const p = byId(id);
  return p ? { title: `${p.code} ${p.name} — NØXELIS PARFUMS` } : {};
}

export default async function SpecimenPage({ params }: PageProps<"/specimen/[id]">) {
  const { id } = await params;
  const p = byId(id);
  if (!p) notFound();
  return <ProductDossier product={p} />;
}
