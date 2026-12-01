import { catalog } from "../data/products.ts";
import { metricSchema, type Family } from "./catalog.ts";

export function rankProducts(family: Family, metric: string, inventory = catalog) {
  const benchmark = metricSchema.safeParse(metric);
  if (family !== "cpu" || !benchmark.success) {
    return { ok: false as const, reason: `No ${metric} benchmark is available for ${family} products.` };
  }
  const products = Array.from(inventory.values()).flatMap((product) => {
    if (product.family !== "cpu" || product.stock === 0) return [];
    const { sku, name, unitPriceCents } = product;
    return [{ sku, name, unitPriceCents, score: product.specs.scores[benchmark.data] }];
  }).sort((left, right) => right.score - left.score || left.sku.localeCompare(right.sku, "en"));
  const leaders = products.filter(({ score }) => score === products[0]?.score);
  return { ok: true as const, metric: benchmark.data, products, leaders };
}
