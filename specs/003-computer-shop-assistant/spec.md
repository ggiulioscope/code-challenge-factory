# Feature Specification — Computer Shop Purchasing Assistant

**Feature directory** `specs/003-computer-shop-assistant`  
**Created** 2026-11-27  
**Status** Ready for planning  
**Input** [Written spec and agreed technology choices](../002-computer-shop-assistant/spec.md)

A computer shop buyer describes what they want in chat and sees their selections in a cart alongside it. The first live demo covers three ways to shop and ends when the buyer has reviewed their cart.

## User Scenarios & Testing

### User Story 1 — Assemble a desktop within budget (P1)

A buyer says, “I have $1,000 to spend on a computer.” If the intended use changes which parts fit the buyer’s needs, the assistant asks one focused question. It recommends a complete desktop assembled from available parts and explains one tradeoff.

**Independent test.** Start with an empty cart, give the $1,000 budget, and choose general use if asked. Review the proposal and ask to add the build.

1. **Given** the shop can supply a compatible tower within budget, **when** the buyer asks for a recommendation, **then** the assistant lists each part and price, the checked total, and the remaining budget. The cart is still empty.
2. **Given** that proposal, **when** the buyer says “Add that build,” **then** all proposed items appear together in the cart at the quoted total.

### User Story 2 — Buy a specific product (P1)

A buyer says, “I want the RTX 5090 from ASUS.” The assistant looks up the requested brand and model and gives the full shop name, price, and availability.

**Independent test.** Stock one ASUS RTX 5090 and a similarly named card from another manufacturer. Ask about the ASUS card and then say “Add that one.”

1. **Given** one exact match, **when** the buyer asks about it, **then** the assistant identifies the ASUS product. The follow-up addition places that SKU in the cart.
2. **Given** one available match, **when** the buyer starts with “Add the ASUS RTX 5090 to my cart,” **then** the card is added in that turn.
3. **Given** several matching ASUS variants, **when** the buyer leaves the variant open, **then** the assistant explains the differences and asks the buyer to choose before adding a card.

### User Story 3 — Choose the fastest product for a workload (P1)

A buyer asks for “the fastest CPU.” The answer depends on what the buyer runs. The assistant asks which workload matters, compares available CPUs on the relevant shop benchmark, and gives the leading choice with scores and prices.

**Independent test.** Try the same opening in two conversations with a catalog where different CPUs lead for gaming and rendering.

1. **Given** different workload leaders, **when** the buyer specifies gaming or rendering, **then** the assistant recommends the in-stock leader for that workload and explains the ranking.
2. **Given** a recommendation, **when** the buyer says “Add that one,” **then** the cart shows the recommended CPU and its catalog price.

### User Story 4 — Review and edit the cart (P1)

The buyer can see what they have added while they continue talking to the assistant. They can remove a product or empty the cart directly.

**Independent test.** With two different products in the cart, delete one line, ask what remains, clear the cart, and ask again.

1. **Given** a cart line with two units, **when** the buyer clicks **Delete** on that line, **then** both units disappear, the other lines remain, and the panel displays the revised total.
2. **Given** a populated cart, **when** the buyer clicks **Clear cart**, **then** the panel shows an empty cart and $0, and the transcript remains visible.
3. **Given** either edit, **when** the buyer asks what is in the cart, **then** the reply agrees with the panel on products, quantities, and total.

### Edge Cases

- If the budget cannot cover a complete supported desktop, explain the limiting part or price and ask which constraint the buyer wants to change.
- If a requested product is missing or unavailable, explain its availability. Adding a substitute requires the buyer to select it.
- Adding another unit increases the quantity of the existing line. If a selection exceeds stock, report the available quantity and preserve the cart as it was before that request.
- If a live reply fails, show a visible error. The buyer can still review and edit the cart, including any additions that already completed.

## Requirements

### Functional Requirements

- **FR-001.** Keep the transcript and message composer on the left and the cart visible on the right at desktop size. Show each product’s name, quantity, unit price, and line total, plus a cart total in USD.
- **FR-002.** Accept additions through chat after the buyer selects an item or build. Ask for clarification when a reference could mean several items. Apply a complete build as one addition.
- **FR-003.** Provide **Delete** per line and **Clear cart** for the whole cart. Both controls take effect directly without a page reload or assistant reply. Chat and panel reflect the same buyer’s current cart.
- **FR-004.** Support a live conversation across all three shopping flows. A buyer can ask about a CPU after discussing a build and continue using the same cart.
- **FR-005.** Give each flow its own skill that invokes shop tools. In a demo walkthrough, the operator can verify which skill the assistant loaded and which shop operations it performed. The shop supplies prices, stock, compatibility checks, benchmark rankings, and totals.

| Skill | Operations the skill calls for |
| --- | --- |
| Build to budget | Search for parts. Check the proposed selection for completeness, compatibility, and total against the budget. Revise the selection if needed. |
| Find a specific product | Search by brand and model. Retrieve the selected product’s details and availability. |
| Choose within a family | Rank available products by the agreed workload metric. Retrieve details for the leading product or products. |

- **FR-006.** Each skill can invoke the cart addition tool with the buyer’s selection and quantity. The assistant reads the current cart when answering cart questions.
- **FR-007.** The demo catalog includes a complete supported build within $1,000, the named ASUS card and a similarly named competing card, and at least two CPUs whose gaming and rendering rankings differ. Each product has a stable SKU, name, brand, family, USD price, stock, and the specs relevant to its family.
- **FR-008.** A complete tower provides a CPU, compatible motherboard, memory, storage, power supply, case, cooling, and graphics output. Integrated graphics and bundled cooling qualify. Check the selected parts against supported catalog combinations before recommending a complete build.

### Key Entities

- **Catalog product.** One purchasable SKU with a price, available quantity, and product-specific attributes.
- **Build proposal.** A priced selection of parts checked against a buyer’s budget and the shop’s supported combinations.
- **Buyer cart.** The selected SKUs and quantities for one shopping session.
- **Shopping skill.** Instructions for handling one kind of buying request using catalog and cart tools.

## Success Criteria

### Measurable Outcomes

- **SC-001.** Each of the three opening requests can end with the buyer’s chosen item or complete build visible in the cart.
- **SC-002.** The $1,000 walkthrough produces a complete supported tower costing at most $1,000. The quoted total matches the sum of the parts and the amount added to an empty cart.
- **SC-003.** The exact-product walkthrough returns the matching ASUS SKU. The two CPU walkthroughs each identify the catalog leader for the buyer’s stated workload and explain the choice using its benchmark.
- **SC-004.** After each of the three cart actions (add, delete one line, clear all), a cart inquiry agrees with every displayed quantity and the displayed total.

## Assumptions

- The demo serves one shopping session per buyer. Catalog prices, stock, and benchmarks are illustrative shop data.
- A desktop budget covers the tower before tax and shipping. The buyer’s last step is cart review.
- The demo uses the live hosted model. The agreed provider, model, reasoning level, SDK, tool names, and session storage choices carry forward into planning from the [written spec](../002-computer-shop-assistant/spec.md#agent-skills-and-tools).
