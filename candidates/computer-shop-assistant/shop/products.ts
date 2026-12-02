import { catalog } from "../data/products.ts";
import type { Family } from "./catalog.ts";

export type ProductFilters = { brand?: string; model?: string; family?: Family; text?: string };

export function searchProducts(filters: ProductFilters, inventory = catalog) {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
  const brand = normalize(filters.brand ?? "");
  const model = normalize(filters.model ?? "");
  const text = normalize(filters.text ?? "");
  const products = Array.from(inventory.values()).filter((product) =>
    (!brand || normalize(product.brand) === brand) &&
    (!model || normalize(product.model).includes(model)) &&
    (!filters.family || product.family === filters.family) &&
    (!text || normalize(`${product.sku} ${product.name} ${product.brand} ${product.model}`).includes(text)),
  );
  return { products };
}

export function getProduct(sku: string, inventory = catalog) {
  const product = inventory.get(sku);
  if (!product) return { status: "missing" as const, sku };
  return { status: product.stock > 0 ? "available" as const : "out-of-stock" as const, product };
}
