import { shop } from "../server.js";

// Replay the two quote requests in one buyer session, using the same shop tools as chat.
const session = shop.createSession();
const budgetCents = 100_000;
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usd = cents => money.format(cents / 100);

for (const workload of ["general", "rendering"]) {
    console.log(`\nRequested workload: ${workload} | Budget: ${usd(budgetCents)}`);
    const tools = shop.shopTools(session, workload);
    const results = await tools.searchCatalog.execute(
        { mode: "towers", workload, budgetCents }, { toolCallId: "search", messages: [] },
    );
    const tower = results.candidates[0];
    if (!tower) throw new Error(`No in-budget tower found for ${workload}.`);
    const quote = await tools.checkBuild.execute(
        { items: tower.items, budgetCents }, { toolCallId: "quote", messages: [] },
    );
    if (!quote.ok) throw new Error(quote.reason);
    for (const line of quote.lines) console.log(`  ${line.quantity} × ${line.name}   ${usd(line.lineTotalCents)}`);
    console.log(`Approved quote: ${usd(quote.totalCents)} | Remaining: ${usd(quote.remainderCents)}`);
}
console.log(`Cart total before any purchase request: ${usd(shop.snapshot(session).totalCents)}`);
