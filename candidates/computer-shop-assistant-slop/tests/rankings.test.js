import assert from "node:assert/strict";
import { test } from "node:test";
import { shop } from "../server.js";
const { catalog, createCatalog, rankProducts } = shop;
test("gaming and rendering benchmarks produce different leaders", () => {
    const gaming = rankProducts("cpu", "gaming");
    const rendering = rankProducts("cpu", "rendering");
    assert.equal(gaming.ok, true);
    assert.equal(rendering.ok, true);
    if (!gaming.ok || !rendering.ok)
        return;
    assert.deepEqual(gaming.leaders.map(({ sku, score, unitPriceCents }) => [sku, score, unitPriceCents]), [["CPU-7800X3D", 138, 38900]]);
    assert.deepEqual(rendering.leaders.map(({ sku }) => sku), ["CPU-7950X"]);
    assert.deepEqual(gaming.products.map(({ score }) => score), [138, 108, 100, 96, 93]);
});
test("ranks tied leaders in SKU order and excludes products out of stock", () => {
    const cpu = catalog.get("CPU-7600");
    const tied = createCatalog([{ ...cpu, sku: "CPU-Z" }, { ...cpu, sku: "CPU-A" }, { ...cpu, sku: "CPU-X", stock: 0 }]);
    const result = rankProducts("cpu", "gaming", tied);
    assert.equal(result.ok, true);
    if (result.ok)
        assert.deepEqual(result.leaders.map(({ sku }) => sku), ["CPU-A", "CPU-Z"]);
    assert.equal(rankProducts("gpu", "gaming").ok, false);
    assert.equal(rankProducts("cpu", "office").ok, false);
});
