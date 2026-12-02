# Browser and agent contracts

## Browser to shop

The desktop page at `/` uses a left-hand transcript and composer beside a right-hand cart. Before enabling the first chat send or cart edit, fetch the cart to establish a session. The server issues an opaque HttpOnly, SameSite=Lax session cookie with path `/`. Requests use the same origin. The browser reads cart responses with caching disabled.

| Method and path | Request | Success |
| --- | --- | --- |
| GET /api/cart | Session cookie when present | 200 with the current cart snapshot, establishing a session when needed |
| POST /api/chat | SDK transport envelope containing UI messages | 200 SDK UI-message stream with text and typed tool results. Bind tools to the session resolved from the request. |
| DELETE /api/cart/items/{sku} | SKU in the URL | 200 with the cart after deleting the entire line |
| DELETE /api/cart | Current session | 200 with the cart after clearing |

A snapshot has the following shape. Prices are integer cents.
```json
{"revision":2,"currency":"USD","lines":[{"sku":"CPU-A","name":"Demo CPU A","quantity":2,"unitPriceCents":15000,"lineTotalCents":30000}],"totalCents":30000}
```

Malformed request input returns 400 with an error message. Report a provider startup or streaming failure in the chat area. Keep the cart usable during a failed turn. On initial load, completed add results, or direct edits, render the latest snapshot for the current session. Refetch on stream finish, abort, or error. Discard older revisions. Never reconstruct the panel from narrative text. Do not automatically resubmit a chat addition after an interrupted response.

## Agent to shop

Use SDK tools with validated inputs and typed outputs. The session comes from the route context. Prices, stock, and compatibility in model-supplied arguments are never authoritative.

| Tool | Input | Return and behavior |
| --- | --- | --- |
| loadSkill | One of the three registered names | Return the bundled instructions. At the start of a new flow, invoke the matching skill before using its shop operations. |
| searchCatalog | Optional brand, model, family or text. For tower search, request supported configurations and optionally provide workload and budget cents. | Matching products with SKU, brand, price, and availability. For towers return candidate component lists and available totals. If none fits budget, also return the cheapest available supported option when one exists. |
| getProduct | SKU | Full product details, price, workload scores where relevant, and stock, or an explicit missing result. |
| checkBuild | Item quantities and proposed budget in cents | Check against supported combinations and the current catalog. Return a proposal ID, priced lines, total, and remainder on success. On failure identify unmet roles, unsupported selection, stock shortfall, or budget gap as applicable. |
| rankProducts | Family and workload metric | All comparable in-stock products with scores and prices, ordered by score. Surface tied leaders or an unsupported metric explicitly. |
| addToCart | Either a checked proposal ID or a list of selected SKU and quantity pairs | Resolve a build from the stored proposal. Recheck all quantities including current holdings. Commit once and return the cart snapshot, or report a reason without a partial mutation. |
| getCart | No arguments | Return the latest snapshot, including direct panel edits. |

For each turn, the server terminal records the turn identifier, executed tool names, skill name for a load, and success or failure. For retries of the same tool invocation, identify it by turn and SDK tool-call ID and return its prior outcome. A new buyer request for an additional unit is a new addition. Preserve ambiguity in the conversation until the buyer chooses a product. From every shopping skill, use the shared addition tool only on a request to add.
