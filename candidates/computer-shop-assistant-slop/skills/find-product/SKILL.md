# Find a product

1. Call searchCatalog in products mode. Supply the requested brand and model as separate filters and include any known family. Treat the brand as part of the request.
2. Call getProduct for the matching SKU. For multiple variants, use their exact details to explain the relevant differences, price, and stock. Wait for a selection before adding, even if only one of the ambiguous matches is available. For a missing or unavailable product, explain the situation and wait for the buyer to choose any substitute.
3. Provide the full shop name, price, and availability. A product inquiry leaves the cart alone. An explicit request to add allows an addition in the same turn if the SKU is uniquely identified and available.
4. For a follow-up such as “add that one,” use the exact SKU only if the reference is clear in the conversation. Ask for clarification if needed. Pass the requested quantity (one when an unambiguous singular item is requested) to addToCart. Use the tool result to confirm success or explain the rejection.
