import { randomUUID } from "node:crypto";
import { catalog } from "../data/products.ts";
import { towers, type Workload } from "../data/towers.ts";
import { mergeSelection, priceSelection } from "./cart.ts";
import { centsSchema, componentRoles, itemsSchema, type Catalog, type Family, type Selection } from "./catalog.ts";
import type { Session } from "./sessions.ts";

function stockShortfall(session: Session, quantities: ReadonlyMap<string, number>, inventory: Catalog): string | undefined {
  for (const [sku, quantity] of quantities) {
    const product = inventory.get(sku);
    if (!product) return `Unknown SKU ${sku}.`;
    const remaining = product.stock - (session.quantities.get(sku) ?? 0);
    if (quantity > remaining) return `Only ${Math.max(remaining, 0)} more of ${product.name} are in stock for this cart.`;
  }
}

export function searchTowers(
  session: Session,
  filters: { workload?: Workload; budgetCents?: number },
  inventory = catalog,
) {
  const available = towers.flatMap((tower) => {
    const quantities = mergeSelection(tower.items);
    if (stockShortfall(session, quantities, inventory)) return [];
    return [{ ...tower, ...priceSelection(quantities, inventory) }];
  }).sort((left, right) => left.totalCents - right.totalCents);
  const candidates = available.filter((tower) =>
    (!filters.workload || tower.workloads.includes(filters.workload)) &&
    (filters.budgetCents === undefined || tower.totalCents <= filters.budgetCents),
  );
  return { candidates, cheapestAvailable: available[0] ?? null };
}

export function checkBuild(session: Session, items: Selection, budgetCents: number, inventory = catalog) {
  const reject = (reason: string) => ({ ok: false as const, reason });
  if (!itemsSchema.safeParse(items).success || !centsSchema.safeParse(budgetCents).success) {
    return reject("Enter item quantities and a valid budget in cents.");
  }

  const quantities = mergeSelection(items);
  const roles = new Set<Family>();
  for (const sku of quantities.keys()) {
    const product = inventory.get(sku);
    if (!product) return reject(`Unknown SKU ${sku}.`);
    roles.add(product.family);
    if (product.family === "cpu") {
      if (product.specs.includesCooler) roles.add("cooler");
      if (product.specs.integratedGraphics) roles.add("gpu");
    }
  }
  const missing = componentRoles.filter((role) => !roles.has(role));
  if (missing.length) return reject(`The build is missing these roles: ${missing.join(", ")}.`);

  const tower = towers.find((candidate) =>
    candidate.items.length === quantities.size &&
    candidate.items.every(({ sku, quantity }) => quantities.get(sku) === quantity),
  );
  if (!tower) return reject("This exact combination and quantity is not a supported tower.");

  const unavailable = stockShortfall(session, quantities, inventory);
  if (unavailable) return reject(unavailable);
  const { lines, totalCents } = priceSelection(quantities, inventory);
  if (totalCents > budgetCents) return reject(`The build exceeds the budget by ${totalCents - budgetCents} cents.`);

  const proposalId = randomUUID();
  const remainderCents = budgetCents - totalCents;
  session.proposals.set(proposalId, {
    id: proposalId, items: lines.map(({ sku, quantity }) => ({ sku, quantity })), budgetCents, totalCents, remainderCents,
  });
  return { ok: true as const, proposalId, lines, totalCents, remainderCents, tradeoff: tower.tradeoff };
}
