# Live demo walkthrough

These commands describe the planned candidate package once implemented. Use Node.js 24, npm, a desktop browser, and an OpenAI API key with access to GPT-6 Luna. From the repository root, run:

```sh
cd candidates/computer-shop-assistant
npm ci
npm run typecheck
npm test
```

Set `OPENAI_API_KEY` in the server environment or in the package’s ignored `.env.local`. Start the app with `npm run dev` and open the local address it prints. Keep the server terminal visible for tool traces. Type checking and domain tests run independently of model access. The browser walkthrough uses the real model.

| Walkthrough | Actions | Check |
| --- | --- | --- |
| $1,000 desktop | Begin with an empty cart. Say “I have $1,000 to spend on a computer.” Choose general use if asked. Read the proposal, then say “Add that build.” | Trace shows `loadSkill(build-to-budget)`, `searchCatalog`, and `checkBuild`. The cart changes only after the add. Every quoted part appears, the total is at most $1,000, and total plus quoted remainder is $1,000. |
| Specific GPU | Clear the cart. Say “I want the RTX 5090 from ASUS.” Ask to add that card. | Trace shows `loadSkill(find-product)`, brand/model search, product detail, then an addition. The cart has the ASUS SKU and catalog price. In a fresh conversation ask directly to add the uniquely matching ASUS card and check it appears in one turn. |
| Fastest CPU | Ask “I want the fastest CPU.” Choose gaming and ask to add the recommendation. Repeat for rendering in a fresh conversation. | Trace shows `loadSkill(choose-within-family)`, ranking, and product detail. Compare each recommended SKU and score to the seeded catalog. Different CPUs win the two workloads. |
| Cart edits | Put two units of one item and one unit of a different item in the cart. Delete the two-unit line. Ask what remains. Clear the cart and ask again. | Buttons update the right panel immediately and preserve the transcript. Cart replies call `getCart`. The first total matches the remaining item. The last total is $0. |
| Switch flows | Ask for a build. In the same chat ask about the ASUS card. | New skill loads. The buyer can choose the card. The unselected build contributes zero lines. |
| Unavailable selection | Ask for a tower under $1, or request more units than stock. | The assistant explains the constraint. The cart has the same revision, lines, and total as before the request. |

Inspect the cart response in the browser’s Network panel if a total differs. Compare its SKU, quantity, cents, and revision with the related tool result. Verify failure recovery by interrupting a stream after a successful cart tool call, then reading the cart again. Verify session isolation in a second private browser session. See the [interface contract](contracts/shop.md) and [catalog fixtures](data-model.md#catalog-fixtures).
