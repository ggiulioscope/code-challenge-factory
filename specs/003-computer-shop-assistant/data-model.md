# Phase 1 data model

| Entity | Fields and relationships | Rules |
| --- | --- | --- |
| Product | Stable SKU, display name, brand, model, family, unit price in cents, stock, family-specific specs | Unique SKU. Prices and stock are nonnegative integers. Store gaming and rendering scores for ranked CPUs. Record whether a component supplies cooling or graphics. |
| Supported tower | Stable configuration ID, intended use, list of component SKUs and quantities | Every SKU exists. The combination is known to fit and provides CPU, board, RAM, storage, power supply, case, cooling, and graphics output. A bundled cooler and integrated graphics can fulfill their roles. |
| Checked proposal | Session-scoped proposal ID, validated selection, budget cents, total cents, remainder cents | Create only after checking stock, completeness, supported combination and budget. Preserve its exact items for “add that build.” Superseding a proposal is explicit in the conversation. |
| Cart | Session ID, revision, SKU-to-quantity map | Starts empty at revision 0. Positive integer quantities, at most the catalog stock for each SKU. A cart represents intent to buy. Stock is a per-cart availability limit in this demo. |
| Cart view | Revision, currency USD, lines with SKU, name, quantity, unit and line cents, total cents | Derive prices from catalog records. Sum line totals on the server. Preserve insertion order for display. |
| Shopping skill | Allowlisted name, description, bundled Markdown instructions | Names are `build-to-budget`, `find-product`, and `choose-within-family`. Each skill names its permitted workflow and the shared cart operations. |
| Conversation | SDK UI messages and their tool results, retained by the page during the session | Resolve follow-up references from the current conversation. Consult the server for facts about the current cart. A page reload may start a new transcript while the session cart survives. |

## Catalog fixtures

Seed a complete general-use tower for a budget of 100,000 cents. Assign a SKU to each priced part. Include a second supported combination to demonstrate a tradeoff, one in-stock ASUS RTX 5090 and one competing brand’s RTX 5090, and two in-stock CPUs with opposite workload rankings. Include stock of at least two units for one demo item. An alternate test catalog can add a second ASUS variant to exercise ambiguity. All prices and scores are illustrative shop data.

## State transitions

1. Lookups and rankings leave the cart untouched. Rank available products by descending workload score. Report joint leaders on ties, with SKU ordering for stable display.
2. Checking a build produces either a proposal or reasons it cannot be recommended. An infeasible budget can be explained using the cheapest complete in-stock supported configuration.
3. On a buyer-requested addition, resolve the selection, combine repeated SKUs, and validate the resulting cart quantities. Apply all changes in one synchronous operation and increment the revision once. A rejected selection leaves quantities and revision intact.
4. Delete removes the entire SKU line. Clear empties all lines. Each actual mutation advances the revision. Repeated deletion or clearing an already-empty cart returns the current snapshot.
5. Keep each buyer’s cart and proposals in a single process-level session store shared by the route handlers. A server restart starts fresh sessions. When re-establishing a session, reset the client’s revision baseline.
