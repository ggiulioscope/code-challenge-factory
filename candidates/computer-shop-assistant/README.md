# Computer Shop Purchasing Assistant

Use Node.js 24 and install the candidate's dependencies with `npm ci` from this directory. Set `OPENAI_API_KEY` in the server environment or the ignored `.env.local` file. The key needs access to GPT-6 Luna.

Start the app with `npm run dev` and open the local address it prints. The terminal logs tool activity during the demo.

Run `npm run typecheck` and `npm test` without model credentials. The [live walkthrough](../../specs/003-computer-shop-assistant/quickstart.md) covers the shopping flows and cart behavior.

Prices, stock counts, and benchmark scores are demo data. Each browser session has its own cart, which is stored in memory for the lifetime of the local server.
