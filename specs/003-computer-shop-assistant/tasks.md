---
description: "Implementation tasks for the Computer Shop Purchasing Assistant"
---

# Tasks — Computer Shop Purchasing Assistant

Use the [plan](plan.md) for the stack, the [specification](spec.md) for buyer outcomes, and the [shop contracts](contracts/shop.md) for routes and tools. Source paths below are relative to `candidates/computer-shop-assistant/`. All four stories have priority P1. The first demo is the budget build from an empty cart through the buyer’s first addition.

An unchecked box is work to do. A `[P]` marks work that can run alongside the tasks named in the dependency section once its prerequisites are complete. Field citations use the descriptive field names in the [data model](data-model.md).

## Phase 1 — Package setup

- [X] T001 Create the independent Node.js 24 Next.js App Router package. Add React, TypeScript, AI SDK core, its React and OpenAI packages, and Zod in `package.json`. Lock compatible versions in `package-lock.json`. Provide dev, typecheck, and Node test scripts that run from the candidate directory.
- [X] T002 [P] Configure strict TypeScript in `tsconfig.json` and create the root React layout in `app/layout.tsx`. Keep domain modules usable by the Node test runner.
- [X] T003 [P] Ignore local credentials and build output in `.gitignore`. Document Node.js 24, installation, the server-side `OPENAI_API_KEY`, and the local start command in `README.md`.

## Phase 2 — Shared shop, agent, and screen

**Checkpoint.** Open the desktop page in two separate browser sessions. Each starts with an empty USD cart. A cart inquiry reaches the live agent, calls the shop, and streams the answer.

- [X] T004 [P] Define and validate the catalog records in `shop/catalog.ts` and seed the inventory in `data/products.ts`. Include parts for both supported tower configurations, the ASUS and competing RTX 5090s, two CPUs with different workload leaders, and stock for a repeated addition. Apply [data-model.md](data-model.md) fields `Product.Stable SKU`, `Product.display name`, `Product.brand`, `Product.model`, `Product.family`, `Product.unit price in cents`, `Product.stock`, and `Product.family-specific specs`, including workload scores, cooling, and graphics capability.
- [X] T005 [P] Implement the allowlisted skill registry and validated `loadSkill` binding in `agent/skills.ts`. Expose descriptions for installed skills, load their bundled files by registered name, and support adding each story’s entry when its file is ready. Follow [data-model.md](data-model.md) fields `Shopping skill.Allowlisted name`, `Shopping skill.description`, and `Shopping skill.bundled Markdown instructions`.
- [X] T006 Implement the process-wide session store in `shop/sessions.ts` and the cart operations in `shop/cart.ts`. Resolve browser sessions, store proposals and invocation receipts per session, merge SKU quantities, check current holdings against stock, and commit selections atomically. Return the contract snapshot on reads and successful additions. Apply [data-model.md](data-model.md) fields `Cart.Session ID`, `Cart.revision`, `Cart.SKU-to-quantity map`, `Cart view.Revision`, `Cart view.currency USD`, `Cart view.lines with SKU, name, quantity, unit and line cents`, and `Cart view.total cents`. Cover repeated units, all-or-nothing rejection, revisions, totals, and isolated sessions in `tests/cart.test.ts`.
- [X] T007 [P] Implement uncached GET in `app/api/cart/route.ts`. Establish or reuse the opaque session with the cookie settings in the browser contract and return its authoritative snapshot. Direct edits and chat must use the same session resolver.
- [X] T008 [P] Bind shared `getCart`, `addToCart`, and `loadSkill` tools in `agent/tools.ts` using Zod and server-owned session context. Accept a checked proposal ID or selected SKU/quantity pairs. Replay the recorded outcome for a repeated turn ID and tool-call ID, and treat a new buyer request as a new operation. Cover replay, malformed selections, and cross-session proposal rejection in `tests/tools.test.ts`.
- [X] T009 Configure one `ToolLoopAgent` in `agent/assistant.ts` with OpenAI Responses, `gpt-6-luna`, medium reasoning, and a 16-step limit. Advertise installed skills, require a skill load on flow changes, require buyer intent for additions, clarify ambiguous references, and read the cart for inquiries. Bind tools per request and log turn ID, tool name, loaded skill, and outcome, including rejected operations.
- [X] T010 Expose POST in `app/api/chat/route.ts`. Validate the SDK message envelope, return 400 for malformed input, and use `createAgentUIStreamResponse` with the request’s abort signal and session-bound agent. Surface provider errors and a visible incomplete-turn status at the step limit. Preserve follow-up context using [data-model.md](data-model.md) field `Conversation.SDK UI messages and their tool results`.
- [X] T011 Build the desktop screen in `app/page.tsx`, `app/cart-panel.tsx`, and `app/globals.css`. Initialize the session before enabling chat or cart actions. Use `useChat` for the left transcript and composer. Show the authoritative empty state, product names, quantities, unit prices, line totals, and USD total on the right. Apply snapshots from completed additions, refetch on stream finish, abort, or error, ignore older revisions, and reset the revision baseline for a new session. Show errors in chat and preserve completed additions without automatic resubmission.

## Phase 3 — US1 · Assemble a desktop within budget (P1, first demo)

**Independent check.** In a fresh session ask for a $1,000 computer and specify general use if asked. Verify the skill trace, each part and price, one tradeoff, and that total plus remainder equals $1,000. The cart stays empty until “Add that build,” then shows every quoted part together. Try a $1 budget and verify the explanation and unchanged cart.

- [X] T012 [P] [US1] Seed two compatible configurations in `data/towers.ts`, including the general-use tower within budget and a meaningful tradeoff. Resolve every component against the catalog, including roles supplied by bundled cooling and integrated graphics. Apply [data-model.md](data-model.md) fields `Supported tower.Stable configuration ID`, `Supported tower.intended use`, and `Supported tower.list of component SKUs and quantities`.
- [X] T013 [P] [US1] Write `skills/build-to-budget/SKILL.md`. Ask one workload question when it affects the build, search for configurations, check a selection and revise if needed, quote the checked parts, tradeoff, total and remainder, and use the proposal ID only when the buyer asks to add. For an infeasible budget, explain the limiting price or part and ask what can change.
- [X] T014 [US1] Implement tower search and build validation in `shop/builds.ts`. Search by workload and budget and return the cheapest available supported option when needed. Check required roles, exact supported selection, quantities, stock and budget before storing a proposal in the requesting session. Preserve the quoted selection across turns and make supersession explicit. Implement [data-model.md](data-model.md) fields `Checked proposal.Session-scoped proposal ID`, `Checked proposal.validated selection`, `Checked proposal.budget cents`, `Checked proposal.total cents`, and `Checked proposal.remainder cents`. Cover complete, incompatible, incomplete, unavailable, and over-budget selections in `tests/builds.test.ts`.
- [X] T015 [US1] Register `build-to-budget` in `agent/skills.ts` and expose tower-mode `searchCatalog` and `checkBuild` in `agent/tools.ts`. Pass successful proposal IDs through the existing atomic addition path, rechecking availability at add time. Verify the independent check above against the live agent and its terminal trace.

## Phase 4 — US2 · Buy a specific product (P1)

**Independent check.** Ask for the ASUS RTX 5090 with the competing card in stock. Verify the full name, price, stock, and empty cart. “Add that one” adds the ASUS SKU. In a fresh session an explicit request to add the unique card succeeds in one turn. With two matching ASUS variants, the assistant waits for the buyer’s choice.

- [X] T016 [P] [US2] Implement filtered product search and exact SKU detail lookup in `shop/products.ts`, including missing and out-of-stock results. Cover brand/model discrimination, price, availability, and the alternate two-ASUS-variant catalog in `tests/products.test.ts`.
- [X] T017 [P] [US2] Write `skills/find-product/SKILL.md` to search by brand/model, get details, distinguish inquiry from an explicit add, and resolve follow-up references. Present variant differences or unavailable items and wait for the buyer to select any substitute.
- [X] T018 [US2] Register `find-product` in `agent/skills.ts` and bind product filters on `searchCatalog` plus `getProduct` in `agent/tools.ts`, preserving tower search. Exercise the unique, direct-add, ambiguous, and unavailable paths against the skill instructions and confirm the selected SKU on the panel.

## Phase 5 — US3 · Choose the fastest product for a workload (P1)

**Independent check.** Start separate gaming and rendering conversations with “I want the fastest CPU.” Each asks for the workload, then explains its in-stock leader using catalog scores and prices. Verify that “Add that one” adds the corresponding SKU in each session.

- [X] T019 [P] [US3] Implement family and workload ranking in `shop/rankings.ts`. Return comparable in-stock products with scores and prices in descending score order, identify tied leaders in stable SKU order, and report unsupported metrics. Cover crossed gaming/rendering rankings, ties, unavailable products, and unsupported metrics in `tests/rankings.test.ts`.
- [X] T020 [P] [US3] Write `skills/choose-within-family/SKILL.md` to clarify the workload, call `rankProducts`, fetch leader details with `getProduct`, compare scores and prices, and resolve a tie or ambiguous reference before adding the buyer’s selection.
- [X] T021 [US3] Register `choose-within-family` in `agent/skills.ts` and expose `rankProducts` in `agent/tools.ts`. Reuse the product detail and cart bindings. Exercise both workloads and compare the streamed answer, terminal trace, and added SKU with the seeded rankings.

## Phase 6 — US4 · Review and edit the cart (P1)

**Independent check.** Add two units of one SKU and one of another through chat. Delete the two-unit line, ask what remains, clear the cart, and ask again. The transcript stays visible, both actions update the panel directly, and both replies match the displayed quantities and totals.

- [X] T022 [US4] Implement full-line deletion and clearing in `shop/cart.ts`. Extend `tests/cart.test.ts` to cover removal of a multi-unit line, ordering and totals of surviving lines, repeated deletes, clearing an empty cart, and revision increments only on actual changes.
- [X] T023 [P] [US4] Add the two direct DELETE handlers in `app/api/cart/items/[sku]/route.ts` and `app/api/cart/route.ts`. Resolve the cookie session and return its snapshot for each edit, including repeated edits. Use the browser contract’s 400 response for malformed inputs.
- [X] T024 [P] [US4] Add **Delete** per line and **Clear cart** to `app/cart-panel.tsx`. Wire them through `app/page.tsx` to their respective DELETE routes. Use the same revision handling as streamed additions, leave the conversation visible, and keep the controls usable after a chat error. Run the independent check once T023 is integrated.

## Phase 7 — Whole-demo verification

- [X] T025 Verify a clean install, type check, and deterministic suite using the scripts in `package.json`. Correct any failures and confirm these checks run without model credentials.
- [X] T026 Run all live walkthroughs in repository file `specs/003-computer-shop-assistant/quickstart.md`. Switch skills in one chat, check every cart action against a fresh inquiry, and verify logs, isolation in a private session, and recovery after interruption following a completed addition. Confirm a delayed older snapshot cannot reverse a direct edit. Update `README.md` if the verified startup or demo instructions differ.

## Dependencies and parallel execution

| Increment | Prerequisites and parallel work |
| --- | --- |
| Setup and foundation | T002 and T003 can run together after T001. After setup, run T004 and T005 together. T006 uses T004. T007 and T008 can run together after T005–T006. Finish T009–T011 before story walkthroughs. |
| US1 | After foundation, T012 (tower fixtures) and T013 (skill text) can run together. T014 uses the fixtures. T015 integrates the service and skill. |
| US2 | After foundation, T016 (product lookup) and T017 (skill text) can run together. T018 combines them. |
| US3 | After foundation, T019 (rankings) and T020 (skill text) can run together, including alongside US2’s T016 and T017. T021 also needs the shared product lookup exposed by T018. |
| US4 | After foundation, T022 can start. T023 (routes) and T024 (panel) can then be built in parallel against the browser contract. Run the walkthrough with any integrated shopping skill. |
| Integration and polish | Serialize T015, T018, and T021 in that order when editing the shared tool and skill registries. T025 and T026 follow integration of all four stories. |

## Implementation strategy

1. Deliver phases 1–3 first. Demo the $1,000 proposal and the first atomic addition in the two-panel UI.
2. Integrate exact-product lookup, then CPU ranking. Run each independent check in a fresh session so earlier purchases cannot hide a wrong selection.
3. Integrate direct cart edits and finish with the cross-flow, session, and interrupted-stream walkthroughs. The completed increment is the working purchasing assistant.
