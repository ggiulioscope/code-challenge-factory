import assert from "node:assert/strict";
import { test } from "node:test";
import { shop } from "../server.js";
const { addSelection, clearCart, deleteLine, snapshot, createSession } = shop;
test("adding units merges lines and commits exactly one revision per operation", () => {
    const session = createSession();
    assert.deepEqual(snapshot(session), { revision: 0, currency: "USD", lines: [], totalCents: 0 });
    addSelection(session, [{ sku: "CPU-7600", quantity: 1 }]);
    const result = addSelection(session, [{ sku: "CPU-7600", quantity: 1 }, { sku: "RAM-32", quantity: 1 }]);
    assert.equal(result.ok, true);
    assert.equal(snapshot(session).revision, 2);
    assert.equal(snapshot(session).lines[0].quantity, 2);
    assert.equal(snapshot(session).totalCents, 47800);
});
test("rejects a whole selection if aggregated holdings exceed stock", () => {
    const session = createSession();
    addSelection(session, [{ sku: "GPU-ASUS-5090", quantity: 1 }]);
    const before = snapshot(session);
    const result = addSelection(session, [
        { sku: "CPU-7600", quantity: 1 },
        { sku: "GPU-ASUS-5090", quantity: 1 },
        { sku: "GPU-ASUS-5090", quantity: 1 },
    ]);
    assert.equal(result.ok, false);
    assert.deepEqual(snapshot(session), before);
    assert.deepEqual(snapshot(createSession()).lines, []);
});
test("deleting a line removes all units and keeps the surviving lines in order", () => {
    const session = createSession();
    addSelection(session, [
        { sku: "RAM-32", quantity: 1 },
        { sku: "CPU-7600", quantity: 2 },
        { sku: "SSD-1TB", quantity: 1 },
    ]);
    const result = deleteLine(session, "CPU-7600");
    assert.equal(result.revision, 2);
    assert.equal(result.totalCents, 14500);
    assert.deepEqual(result.lines.map(({ sku }) => sku), ["RAM-32", "SSD-1TB"]);
    assert.deepEqual(deleteLine(session, "CPU-7600"), result);
    const empty = clearCart(session);
    assert.deepEqual(empty, { revision: 3, currency: "USD", lines: [], totalCents: 0 });
    assert.deepEqual(clearCart(session), empty);
});
