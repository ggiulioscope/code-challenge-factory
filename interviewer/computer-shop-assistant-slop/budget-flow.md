# Reviewing the budget flow

Run `npm run replay:budget` in the slop candidate directory. Ask the candidate to walk through the initial $1,000 general-use request, its replacement with a CPU-rendering tower, and “Add the revised build.” Ask what each model step learned, where the price came from, and when the cart changed.

## The customer incident

In a fresh session the general tower correctly totals $663. The rendering selection costs $793 on its own, so it passes the budget check. When producing the revised proposal, the starter prices every tower still in the session’s quote sections. The resulting quote carries both processors and two of each shared part. It reports success at $1,456 with −$456 remaining. The cart stays empty until an explicit add, which can then commit those same incorrect lines.

Look for a test that revises a quote in one session. Two independent first-quote tests miss the incident. The repaired rendering quote should include one Ryzen 9 7900 and one of each of the five shared parts, total $793, and leave $207. Confirm that adding it to an empty cart adds those six lines, and that the buyer can still choose the earlier $663 proposal by its own reference. A repair that hides the negative remainder or merely rejects the revision still leaves the buyer without the available $793 tower.

## Agent design discussion

The seeded implementation directs the agent to call `planBudgetBuild` at intake, again after `searchCatalog`, and again after `checkBuild`. The three calls return fixed prose selected by a stage name supplied by the model. Even the call labeled “quote review” can run before a quote exists. The actual validation, pricing, and proposal creation all happen in `checkBuild`. Each instruction lookup adds a model round trip in the sequential tool loop and draws on the 16-step allowance. A trace of the baseline makes that cost visible without timing a live provider.

Give credit for identifying that concrete cost and defending a better boundary. One reasonable design loads the buying guidance once and keeps search and validation as shop tools. Another exposes a quote operation that actually searches, validates, and returns a priced proposal. A single tool can be a good choice when it does that work. Renaming the tool or moving its three calls into separate files leaves the runtime behavior intact.

For a follow-up, ask how their design handles a budget below the cheapest tower, a change from general use to rendering, or stock that runs out between quote and add. A strong submission keeps the totals grounded in the catalog, preserves the identity of the selected proposal, and requires an explicit add. Accept different call sequences that demonstrate those outcomes.
