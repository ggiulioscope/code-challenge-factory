import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog } from "../data/products.ts";
import { createCatalog } from "../shop/catalog.ts";
import { getProduct, searchProducts } from "../shop/products.ts";

test("finds the ASUS card by brand and model while preserving exact SKU details", () => {
  assert.equal(searchProducts({ model: "RTX 5090" }).products.length, 2);
  const { products } = searchProducts({ brand: " asus ", model: "rtx 5090", family: "gpu" });
  assert.deepEqual(products.map(({ sku }) => sku), ["GPU-ASUS-5090"]);
  assert.equal(products[0].unitPriceCents, 279999);
  assert.equal(products[0].stock, 2);
  assert.equal(getProduct("GPU-ASUS-5090").status, "available");
  assert.equal(getProduct("GPU-UNKNOWN").status, "missing");
  assert.equal(searchProducts({ brand: "AMD", model: "RTX 5090" }).products.length, 0);
});

test("preserves both variants and distinguishes an out-of-stock product from a missing SKU", () => {
  const astral = catalog.get("GPU-ASUS-5090")!;
  const variants = createCatalog([
    astral,
    { ...astral, sku: "GPU-ASUS-TUF-5090", name: "ASUS TUF RTX 5090", model: "TUF RTX 5090", stock: 0, unitPriceCents: 249999 },
  ]);
  const { products } = searchProducts({ brand: "ASUS", model: "RTX 5090" }, variants);
  assert.deepEqual(products.map(({ sku, stock }) => [sku, stock]), [["GPU-ASUS-5090", 2], ["GPU-ASUS-TUF-5090", 0]]);
  assert.equal(getProduct("GPU-ASUS-TUF-5090", variants).status, "out-of-stock");
});
