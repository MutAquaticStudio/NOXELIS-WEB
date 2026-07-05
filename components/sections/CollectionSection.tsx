import { getAllProducts } from "@/lib/products-db";
import { ProductGrid } from "@/components/catalog/ProductGrid";

export async function CollectionSection() {
  const products = await getAllProducts();
  return (
    <section className="section" id="collection">
      <div className="section-head reveal">
        <span className="sec-idx">02</span>
        <h2 className="sec-title">COLLECTION</h2>
        <span className="sec-sub">SPECIMEN ARCHIVE — {products.length} ACTIVE</span>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}
