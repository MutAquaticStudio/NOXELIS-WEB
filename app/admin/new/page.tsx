import { ProductForm } from "../_components/ProductForm";
import { createProductAction } from "../_actions/products";

export default function NewProductPage() {
  return (
    <div className="admin-page">
      <h1>NEW SPECIMEN</h1>
      <ProductForm mode="create" action={createProductAction} />
    </div>
  );
}
