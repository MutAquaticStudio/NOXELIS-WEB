import { PRODUCTS } from "@/lib/products";
import { ProductGrid } from "@/components/catalog/ProductGrid";

export function CollectionSection() {
  return (
    <section className="section" id="collection">
      <div className="section-head reveal">
        <span className="sec-idx">02</span>
        <h2 className="sec-title">COLLECTION</h2>
        <span className="sec-sub">SPECIMEN ARCHIVE — 3 ACTIVE</span>
      </div>
      <ProductGrid products={PRODUCTS} />
    </section>
  );
}
