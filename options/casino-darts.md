# Casino darts simulator

Interviewer and starter-author spec. Give the candidate the business case, support report, contract, and assignment. Keep the generation notes and reproduction in this file private.

## Business case and support report

A game designer wants a local darts simulator that makes wins, losses, and balances easy to inspect. The operator chooses the number of rounds, optionally checks **Manipulate**, and presses **Run**. Each round the house throws once and each player throws once. Players bet automatically. The results screen shows each throw, stake, outcome, and balance after settlement, followed by the players' final balances. The simulator uses fictional whole credits.

> “I left Manipulate unchecked and ran ten rounds. Both players won a 10-credit wager in the same round. Player 1 gained 20 credits and Player 2’s balance stayed the same.”

## Contract

- A run starts fresh from each player's opening balance. The operator chooses a positive whole number of rounds up to the smallest opening balance, so every player can stake at least one credit per round. Reject an invalid run before recording any rounds.
- Set each player's stakes from their own opening balance and the chosen round count, once per run. Use equal whole-credit stakes for the first rounds and put any remainder into the last stake. For 100 credits over three rounds the stakes are 33, 33, and 34. Winning a round does not change later stakes.
- Scores run from 1 to 20 inclusive. A player wins if their score exceeds the house score. Ties go to the house. A win increases the previous balance by the stake and a loss decreases it by the stake. Every round records the scores, actual stake, outcome, and resulting balance for each player.
- With Manipulate checked, the throws must yield a house win against every player every round. Normal settlement then brings every balance to zero on the last round. With it unchecked, use ordinary random throws. In both modes the final balances must agree with the round history.

## Candidate assignment and evaluation

Refactor the backend so another engineer can trace a credit from the opening balance through each settled round. Investigate the report, repair the defect, and add a repeatable regression test. Preserve the existing web client and its HTTP contract. Explain which data owns a stake and how the round history accounts for the final balances.

Evaluate architecture and debugging independently. For architecture, follow the round configuration, wager calculation, and settlement through the candidate's data model. For debugging, check whether the regression identifies the first incorrect transaction and whether the repair holds for different players and for ordinary wins. File count and UI polish carry no weight.

## Starter generation

- Put the entire runnable prototype in one large plain JavaScript file, `server.js`. Use Node's standard library, in-memory run data, and embedded HTML, CSS, and browser JavaScript. Start with `node server.js`. A short candidate brief and passing smoke tests using `node --test` can sit alongside it.
- Seed two players with stable IDs and 100 credits each. Allow backend fixtures to supply different starting balances. Ten rounds is the default. Use a replaceable source of throws so a test can settle an ordinary round with known scores.
- Mix routing, run configuration, mutable player records, round history, and response shaping in the prototype. Include a few credible leftovers such as an unused leaderboard formatter, a mock tournament loader, and an abandoned odds helper. Use the two backend defects described below.
- GET / serves the complete client. POST /runs accepts the round count and manipulation flag and returns the simulated run, including all rounds and final balances. The client renders the returned numbers verbatim and displays server validation errors. All throws, stakes, settlement, and history are backend responsibilities.
- Ship passing smoke coverage for a divisible opening balance and for ordinary score comparisons. Keep the diagnostic fixture below in the interviewer's copy.

## Interviewer-only acceptance checks

The working checkpoint is `ae4ce31`. The original Spec Kit planning documents describe the earlier remainder exercise. Use the current candidate README for the assignment and the following fixtures to assess the backend independently.

1. **Reported bug — one player receives both winnings.** In `createGameServer`, the round loop sums every winning stake and credits `winners[0]`. Remove that pooled payout. When building each settlement, update that player's balance exactly once by adding their stake on a win or subtracting it on a loss, then record the updated balance in their history row. [Starter source](../candidates/casino-darts/server.js#L369-L377)
2. **Private bug — unequal opening balances share a wager schedule.** The roster builder caches schedules by round count alone, so the second player can inherit stakes calculated from the first player's opening balance. Compute the schedule separately for each player when creating the roster. If retaining the cache, key it by both opening balance and round count. [Starter source](../candidates/casino-darts/server.js#L350-L358)

| Scenario | Starter observation | Correct settlement |
| --- | --- | --- |
| Reported payout. Use the default seeds and ten ordinary rounds. Script the first throws as house 5, Player 1 12, Player 2 17. Supply 10 for every subsequent throw. | Round one records two wins of 10. The balances are 120 and 100. | Each player earns their own 10, so both balances become 110. Nine subsequent ties cost each player 90, leaving 20 apiece. |
| Private wager check. Start players at 100 and 101 and run three manipulated rounds. | The round-count cache supplies the first player’s schedule to both. The final stakes are 34 and 34, leaving balances of 0 and 1. | The final stakes are 34 and 35. Both players finish at zero through the recorded losses. |

For the report, compare each player's balance before and after the round. The combined total is correct even in the faulty starter. For the private case, compare each recorded stake with the schedule calculated from that player's opening credits. Keep this fixture in the interviewer workspace.

## Reference snippets

Build each schedule when creating the roster for a validated run. For opening balances of 100 and 101 over three rounds, the final entries are 34 and 35.

```js
const roster = players.map(({ playerId, openingBalance }) => {
  const schedule = Array(roundCount).fill(Math.floor(openingBalance / roundCount));
  schedule[roundCount - 1] += openingBalance % roundCount;
  return { playerId, balance: openingBalance, schedule };
});
```

Replace the pooled payout and settlement loop with one posting per throw. For the reported first round, each winner goes from 100 to 110.

```js
const settlements = throws.map(({ player, score, outcome, stake }) => {
  player.balance += outcome === "win" ? stake : -stake;
  return { playerId: player.playerId, score, stake, outcome, balance: player.balance };
});
```
