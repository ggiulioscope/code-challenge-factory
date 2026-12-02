# Computer Shop Assistant

The shop helps buyers choose PC parts in chat. A buyer can ask for a complete tower within a budget, find a specific graphics card, or compare CPUs for a workload. Buyers often change their minds while comparing builds. They use the quote to decide what to buy and the cart to review exactly what they selected. The demo ends at cart review.

## User report

> “I had $1,000 for one desktop. The assistant quoted me $663 for everyday use. Then I told it I do CPU rendering and asked it to replace that build, still under $1,000. The revised quote listed two processors and came to $1,456. I hadn’t asked for two computers or added anything to my cart.”

To replay the report without an API key, install the dependencies and run `npm run replay:budget`. The replay sends two requests through the shop’s catalog and quote tools in one fresh session. It prints the parts, quantities, approved total, remaining budget, and cart total. Compare the processor and motherboard lines across the two quotes.

To try the same case in chat, start a fresh browser session and say **“I have $1,000 for a general-use desktop.”** After receiving the quote, say **“Actually, replace that with a desktop for CPU rendering. My maximum is still $1,000.”** The live assistant may flag the overrun or retry. The replay exposes the underlying quote in either case.

## Run locally

Use Node.js 24. From this directory, install the dependencies and start the app.

```sh
npm ci
npm run dev
```

Open the local address printed in the terminal. Live chat uses an interviewer-provided `OPENAI_API_KEY` with access to GPT-6 Luna. Set it in the server environment or in a local `.env.local` file. Tool calls appear in the server terminal.

To replay the budget incident and run the tests, use a second terminal in the same directory.

```sh
npm run replay:budget
npm test
```

The replay, tests, and production build (`npm run build`) all work without a key.

## Shop rules

- A tower budget is a maximum in USD before tax and shipping. Each quote must describe one complete, supported tower for the requested workload. Its total is the sum of the quoted quantities at catalog prices. The remaining budget equals the buyer’s maximum minus that total.
- A revision gives the buyer a new choice. Earlier quotes remain available if the buyer explicitly selects one. For the incident’s **$1,000** limit, the eligible general-use tower costs **$663** and the eligible CPU-rendering tower costs **$793**, leaving **$207**. A higher limit opens up additional configurations. If no supported tower fits, explain the constraint and let the buyer decide what to change.
- Asking for a quote or a revision leaves the cart alone. “Add the revised build” adds its exact parts together after a stock check. If the shop cannot supply the full selection, it should leave the cart intact.
- For a named part, use the requested brand and model. For a CPU comparison, ask which workload matters. Each browser session has its own cart. Prices, stock, and benchmarks are demo data.

## Assignment

1. **Fix the reported budget bug.** Add a repeatable regression test that fails on the starter and passes with your repair. In one buyer session, request the general-use quote, switch to CPU rendering, and add the revised build. Verify that the revised quote contains one $793 tower, leaves $207 of the $1,000 budget, and adds exactly the quoted parts and quantities when the buyer asks.
2. **Preserve the shopping experience.** Follow the shop rules above. Buyers must still be able to get and revise a budget build, look up a specific part, compare CPUs by workload, and switch between those flows in a streaming conversation. They can review, remove, and clear items in their own cart. A completed addition should survive an interrupted reply.
3. **Refactor the application into TypeScript and run the backend on Node.js.** Organize the source into files and modules with clear responsibilities. Another engineer should be able to trace a revised request from the conversation to the checked quote and the cart. Review what the model decides, what each tool contributes, and where the shop enforces its rules.
4. **Implement one new agentic feature.** Choose a shopping task the assistant doesn’t handle today and make it available through chat. You can implement a tool, write a skill that uses existing tools, or design a new conversation flow. For example, a buyer might ask, “Which part of this build could I swap to save $100 and still meet my rendering needs?” Choose a feature that fits the shop and explain why your approach suits the task.

## Design choices and submission

Choose the frontend and backend frameworks, API design, and UI that best serve the shopping flows. You can keep the current agent framework or use a different one if it better suits your design. Optional features that improve the buyer’s experience are welcome. For example, you might show which parts changed between two quotes or let the buyer compare them side by side.

Submit a pull request with your implementation, regression test, and commands to run the app and verify the fix. Briefly explain how you organized the code and use the reported quote revision to illustrate your agent and tool design choices. Include a buyer prompt and the expected outcome so a reviewer can try your new feature.
