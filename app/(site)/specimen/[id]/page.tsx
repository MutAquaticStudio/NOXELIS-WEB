import { notFound } from "next/navigation";
import { getProductById } from "@/lib/products-db";
import { ProductDossier } from "@/components/dossier/ProductDossier";

export async function generateMetadata({ params }: PageProps<"/specimen/[id]">) {
  const { id } = await params;
  const p = await getProductById(id);
  return p ? { title: `${p.code} ${p.name} — NØXELIS PARFUMS` } : {};
}

export default async function SpecimenPage({ params }: PageProps<"/specimen/[id]">) {
  const { id } = await params;
  const p = await getProductById(id);
  if (!p) notFound();
  return <ProductDossier product={p} />;
}
