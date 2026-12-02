import assert from "node:assert/strict";
import { test } from "node:test";
import { addToCartInput, shopTools } from "../agent/tools.ts";
import { createSession } from "../shop/sessions.ts";
import { snapshot } from "../shop/cart.ts";

test("replays an invocation and treats a new turn as a new addition", async () => {
  const session = createSession();
  const input = { kind: "items" as const, items: [{ sku: "CPU-7600", quantity: 1 }] };
  const options = { toolCallId: "call-1", messages: [] };
  const tool = shopTools(session, "turn-1").addToCart;
  const original = await tool.execute!(input, options);
  assert.deepEqual(await tool.execute!(input, options), original);
  assert.equal(snapshot(session).revision, 1);
  await shopTools(session, "turn-2").addToCart.execute!(input, options);
  assert.equal(snapshot(session).lines[0].quantity, 2);
});

test("validates malformed selections and isolates checked proposals", async () => {
  assert.equal(addToCartInput.safeParse({ kind: "items", items: [{ sku: "CPU-7600", quantity: 0 }] }).success, false);
  assert.equal(addToCartInput.safeParse({ kind: "items", items: [] }).success, false);
  const owner = createSession();
  const other = createSession();
  owner.proposals.set("proposal-a", { id: "proposal-a", items: [{ sku: "CPU-7600", quantity: 1 }], budgetCents: 20000, totalCents: 19900, remainderCents: 100 });
  const result = await shopTools(other, "turn").addToCart.execute!(
    { kind: "proposal", proposalId: "proposal-a" },
    { toolCallId: "call", messages: [] },
  );
  assert.deepEqual(result, { ok: false, reason: "That build proposal was not found in this session." });
  assert.equal(snapshot(other).revision, 0);
});

test("an already interrupted tool cannot change the cart", async () => {
  const session = createSession();
  const result = await shopTools(session, "cancelled").addToCart.execute!(
    { kind: "items", items: [{ sku: "CPU-7600", quantity: 1 }] },
    { toolCallId: "call", messages: [], abortSignal: AbortSignal.abort() },
  );
  assert.deepEqual(result, { ok: false, reason: "The request was interrupted before the cart changed." });
  assert.equal(snapshot(session).revision, 0);
});
