# Casino darts simulator

Interviewer and starter-author spec. Give the candidate the business case, support report, contract, and assignment. Keep the generation notes and reproduction in this file private.

## Business case and support report

A game designer wants a local darts simulator that makes wins, losses, and balances easy to inspect. The operator chooses the number of rounds, optionally checks **Manipulate**, and presses **Run**. Each round the house throws once and each player throws once. Players bet automatically. The results screen shows each throw, stake, outcome, and balance after settlement, followed by the players' final balances. The simulator uses fictional whole credits.

> “I gave everyone 100 credits and ticked Manipulate. Ten rounds worked. When I tried three, the house won every round but everyone still had one credit. Where did that credit come from?”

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
- Mix routing, run configuration, mutable player records, round history, and response shaping in the prototype. Include a few credible leftovers such as an unused leaderboard formatter, a mock tournament loader, and an abandoned odds helper. Keep a single intentional correctness defect in the live path.
- GET / serves the complete client. POST /runs accepts the round count and manipulation flag and returns the simulated run, including all rounds and final balances. The client renders the returned numbers verbatim and displays server validation errors. All throws, stakes, settlement, and history are backend responsibilities.
- Ship passing smoke coverage for a divisible opening balance and for ordinary score comparisons. Keep the diagnostic fixture below in the interviewer's copy.

## Interviewer-only defect and acceptance check

Seed a mismatch between wager planning and settlement. The planner builds an accurate per-player schedule including the final remainder. An older settlement routine still reads the cached base stake for every round. History and balances both use the amount actually settled, so they agree with each other even when the wrong amount was wagered. The default ten-round demo masks the defect.

| Check | Expected evidence |
| --- | --- |
| 100 credits, ten manipulated rounds | Ten losses of 10, final balance 0. This should already pass on the starter. |
| 100 credits, three manipulated rounds | The first two balances are 67 and 34. The starter charges 33 again and leaves 1. The repair records a final stake of 34 and a balance of 0. |
| Two players starting at 100 and 101, three manipulated rounds | Final stakes are 34 and 35 respectively. Both balances reach 0 through recorded losses. |
| 100 credits, three ordinary rounds, scripted loss/loss/win | The last stake is still 34. The win moves the balance from 34 to 68, which is also the reported final balance. |

Grade the repair through settled rounds as well as the summary. Setting final balances to zero in manipulated mode would leave the wrong transaction in history and the ordinary run would still pay the wrong amount.
