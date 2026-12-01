import { catalog } from "../data/products.ts";
import { itemsSchema, type Catalog, type Selection } from "./catalog.ts";
import type { Session } from "./sessions.ts";

export type CartLine = {
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type CartSnapshot = {
  revision: number;
  currency: "USD";
  lines: CartLine[];
  totalCents: number;
};

export type AddResult = { ok: true; cart: CartSnapshot; sessionVersion: string } | { ok: false; reason: string };

export function mergeSelection(items: Selection): Map<string, number> {
  const quantities = new Map<string, number>();
  for (const { sku, quantity } of items) quantities.set(sku, (quantities.get(sku) ?? 0) + quantity);
  return quantities;
}

export function priceSelection(quantities: ReadonlyMap<string, number>, inventory: Catalog) {
  const lines = Array.from(quantities, ([sku, quantity]): CartLine => {
    const product = inventory.get(sku);
    if (!product) throw new Error(`Unknown SKU ${sku}`);
    return { sku, quantity, name: product.name, unitPriceCents: product.unitPriceCents,
      lineTotalCents: product.unitPriceCents * quantity };
  });
  return { lines, totalCents: lines.reduce((total, line) => total + line.lineTotalCents, 0) };
}

export function snapshot(session: Session, inventory = catalog): CartSnapshot {
  return { revision: session.revision, currency: "USD", ...priceSelection(session.quantities, inventory) };
}

export function addSelection(session: Session, items: Selection, inventory = catalog): AddResult {
  if (!itemsSchema.safeParse(items).success) return { ok: false, reason: "Invalid item quantities." };
  const next = new Map(session.quantities);
  for (const [sku, quantity] of mergeSelection(items)) {
    const product = inventory.get(sku);
    if (!product) return { ok: false, reason: `Unknown SKU ${sku}.` };
    const newQuantity = (next.get(sku) ?? 0) + quantity;
    if (newQuantity > product.stock) {
      return { ok: false, reason: `Only ${product.stock} of ${product.name} are in stock, including units already in your cart.` };
    }
    next.set(sku, newQuantity);
  }
  session.quantities = next;
  session.revision++;
  return { ok: true, cart: snapshot(session, inventory), sessionVersion: session.version };
}

export function deleteLine(session: Session, sku: string): CartSnapshot {
  if (session.quantities.delete(sku)) session.revision++;
  return snapshot(session);
}

export function clearCart(session: Session): CartSnapshot {
  if (session.quantities.size > 0) {
    session.quantities.clear();
    session.revision++;
  }
  return snapshot(session);
}
