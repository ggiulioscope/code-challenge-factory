# Computer shop purchasing assistant

**Created** 2026-11-27 · **Status** Draft for the first live demo

A buyer talks to a computer shop assistant on the left side of the screen and sees their cart on the right. They can start with a budget, a specific product, or a goal within a product family. The demo ends with a cart the buyer can inspect and edit.

## User scenarios and testing

### 1. Build a computer within a budget (P1)

> “I have $1,000 to spend on a computer.”

The assistant helps the buyer assemble a working desktop from individual parts. If the intended use would change the recommendation, it asks one focused question, such as “What will you mainly use it for?” It proposes a complete build, shows each part and its price, explains a relevant tradeoff, and gives the checked total and the amount left to spend.

**Try it.** Start with an empty cart, send the example, and answer “general use” if asked. The proposed parts fit together and total at most $1,000. The buyer can review the proposal while the cart is empty. “Add that build” adds the entire selection in one action. The cart lines and total match the proposal.

### 2. Find a specific product (P1)

> “I want the RTX 5090 from ASUS.”

The assistant searches by manufacturer and model, identifies the matching catalog entry, and gives its full shop name, price, and availability. If several ASUS variants match, it presents the differences and asks which one the buyer wants. A request naming a product starts a lookup. “Add the ASUS RTX 5090 to my cart” can complete the lookup and addition in one turn when there is exactly one available match.

**Try it.** Include an in-stock ASUS RTX 5090 and a similarly named card from another manufacturer in the demo catalog. Use the example, then ask to add the identified ASUS card. The cart contains the selected ASUS SKU at its catalog price.

### 3. Choose within a product family (P1)

> “I want the fastest CPU.”

The assistant identifies the family and asks which workload matters when that changes the ranking. For example, the best gaming CPU and the best CPU for rendering can differ. It compares in-stock CPUs on the selected shop benchmark, names the leader, and explains the result with the relevant scores and prices.

**Try it.** Seed at least two CPUs whose relative ranking changes between gaming and rendering. Start two conversations with the example and choose a different workload in each. Each recommendation agrees with the corresponding catalog ranking. “Add that one” adds the recommended CPU to that buyer’s cart.

### 4. Edit the cart directly (P1)

**Try it.** With two different products in the cart, click **Delete** on one line. The entire line disappears and the total equals the remaining line. Ask “What’s left in my cart?” and verify the answer against the panel. Click **Clear cart**. The panel shows an empty cart and $0, the conversation stays visible, and the next cart inquiry reports the empty cart.

### Edge cases

- If the catalog cannot supply a complete compatible build within budget, explain the limiting part or price and ask which constraint the buyer wants to change. A partial build cannot be added as a complete one.
- If an exact product is missing or out of stock, say so. The buyer must select any alternative before it can be added.
- When a buyer adds another unit of a SKU already in the cart, increase its quantity and recalculate the line total. If the requested quantity exceeds stock, explain the available quantity and preserve the cart.
- If a live model request fails, show a visible error and keep the cart accessible. The panel always reflects completed cart operations.

## Requirements

### Chat and cart

- **FR-01.** The desktop view has a chat transcript and message composer on the left and an always-visible cart panel on the right. The panel lists the product name, quantity, unit price, line total, and overall total in USD.
- **FR-02.** Buyers add products through chat. Recommendations remain proposals until the buyer asks to add them. A reference such as “that one” must resolve to a specific selection, or the assistant asks the buyer to choose.
- **FR-03.** Each cart line has a **Delete** button. The panel has a **Clear cart** button. Both operate directly on the current buyer’s cart and update the panel without a model call or page reload.
- **FR-04.** The panel and chat tools use the same cart. Every successful addition returns the updated cart to the panel. Follow-up questions about the cart read its current contents, including edits made with the buttons.

### Agent, skills, and tools

- **FR-05.** Use one TypeScript agent with the Vercel AI SDK tool loop and a streaming React chat. Send live requests through the SDK’s OpenAI provider to the Responses API, using model ID `gpt-6-luna` and explicitly setting reasoning effort to `medium`. The server holds the API key. [OpenAI model reference](https://developers.openai.com/api/docs/models/gpt-6-luna) · [AI SDK agent loop](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent)
- **FR-06.** Supply three named skills. The agent sees their descriptions and calls `loadSkill` for the relevant instructions. Each skill directs the agent to invoke its shop tools and use the returned facts before answering. The buyer can switch flows in the same conversation. [AI SDK skills pattern](https://ai-sdk.dev/cookbook/guides/agent-skills)

| Skill | Required shop operations | What the buyer gets |
| --- | --- | --- |
| Build to budget | Call `searchCatalog` for parts, then `checkBuild` with the selected SKUs and budget. Revise the selection if needed. | A priced, compatible desktop proposal or an explanation of why the catalog cannot supply one. |
| Find a specific product | Call `searchCatalog` with the requested brand and model, then `getProduct` for the selected SKU. | An exact product, a choice of variants, or an availability answer. |
| Choose within a family | Call `rankProducts` with the family and agreed metric, then `getProduct` for the leading choice or choices. | A recommendation explained using the shop’s comparison data. |

- **FR-07.** All three skills use `addToCart` when the buyer requests an addition. It accepts SKU and quantity selections, resolves prices from the catalog, checks availability, and applies a complete selection together. Use `getCart` to answer questions about current contents and totals. The model supplies product selections. Shop tools own prices, arithmetic, benchmark ordering, and compatibility decisions.

### Catalog and build rules

- **FR-08.** Bundle a small curated catalog with stable SKUs, names, brands, product families, USD prices, stock quantities, and the specs used by shopping tools. Include parts for at least one complete build within $1,000, the named ASUS card, and CPUs with workload-specific comparison scores. Sample prices, stock, and scores are demo shop data.
- **FR-09.** A desktop needs a CPU, compatible motherboard, memory, storage, power supply, case, cooling, and a graphics output. Integrated graphics and bundled cooling can satisfy those needs. For the curated catalog, record supported part combinations and verify the selection against them. The build check reports missing or incompatible parts, the total, and whether it fits the budget. The first demo covers the desktop tower itself.

### Key entities

A **catalog product** is identified by SKU. A **build proposal** is a selection of SKUs checked against a budget. A **cart** belongs to one buyer session and contains quantities of selected SKUs. A **skill** describes how the agent carries out one shopping task. A **tool** performs a catalog lookup, a shop calculation, or a cart operation.

## Success criteria

1. A buyer can complete each of the three example conversations against the live model and see the chosen product or build appear in the cart.
2. All parts in the $1,000 example are available, form a complete supported desktop, and add up to the quoted amount within budget.
3. The brand-specific lookup and both CPU workload comparisons return the expected catalog SKUs. During each walkthrough, the agent’s tool calls show the corresponding skill loaded and its shop operations executed.
4. After adding a selection, deleting a line, and clearing the cart, the panel and a subsequent chat inquiry agree on every quantity and the total.

## Assumptions

The first demo uses one browser session per buyer, an in-memory cart, and a bundled catalog. Budget means the price of the proposed tower in USD before tax and shipping. A completed shopping session ends at cart review. Running the demo requires a server-side OpenAI API key with access to GPT-6 Luna.
