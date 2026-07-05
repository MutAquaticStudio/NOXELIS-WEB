import { notFound } from "next/navigation";
import { getProductByIdForAdmin } from "@/lib/products-db";
import { ProductForm } from "../../_components/ProductForm";
import { updateProductAction } from "../../_actions/products";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductByIdForAdmin(id);
  if (!product) notFound();

  return (
    <div className="admin-page">
      <h1>EDIT — {product.code}</h1>
      <ProductForm mode="edit" action={updateProductAction.bind(null, id)} initial={product} />
    </div>
  );
}
