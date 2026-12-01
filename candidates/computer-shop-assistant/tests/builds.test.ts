import assert from "node:assert/strict";
import { test } from "node:test";
import { addSelection, snapshot } from "../shop/cart.ts";
import { checkBuild, searchTowers } from "../shop/builds.ts";
import { towers } from "../data/towers.ts";
import { createSession } from "../shop/sessions.ts";

test("quotes a complete tower, including bundled roles, and preserves the selection", () => {
  const session = createSession();
  const { candidates } = searchTowers(session, { workload: "general", budgetCents: 100000 });
  assert.equal(candidates.length, 1);
  const first = checkBuild(session, candidates[0].items, 100000);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.totalCents, 66300);
  assert.equal(first.totalCents + first.remainderCents, 100000);
  assert.equal(snapshot(session).revision, 0);
  assert.equal(checkBuild(session, towers[1].items, 100000).ok, true);
  const original = session.proposals.get(first.proposalId)!;
  assert.deepEqual(original.items, candidates[0].items);
  assert.equal(addSelection(session, original.items).ok, true);
  assert.equal(snapshot(session).totalCents, first.totalCents);
});

test("explains an incomplete, unsupported, unavailable, or over-budget desktop", () => {
  const session = createSession();
  const { items } = towers[0];
  const invalid = (selection: typeof items, budget: number, reason: RegExp) => {
    const result = checkBuild(session, selection, budget);
    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.reason, reason);
  };
  invalid(items.filter(({ sku }) => sku !== "CPU-7600"), 100000, /cpu.*cooler.*gpu/i);
  invalid([...items, { sku: "GPU-ASUS-5090", quantity: 1 }], 1000000, /supported/i);
  invalid(items, 100, /budget/i);
  const search = searchTowers(session, { budgetCents: 100 });
  assert.equal(search.candidates.length, 0);
  assert.equal(search.cheapestAvailable?.totalCents, 66300);
  addSelection(session, [{ sku: "CASE-AIR", quantity: 8 }]);
  invalid(items, 100000, /stock/i);
  assert.equal(searchTowers(session, {}).cheapestAvailable, null);
  assert.equal(session.proposals.size, 0);
});
