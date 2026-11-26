# Casino Darts data model

The starter keeps the following data in memory. These are ownership and lifetime rules for tracing a credit. They leave the candidate free to choose a refactored representation.

| Record | Fields and relationships | Lifetime and rules |
| --- | --- | --- |
| Player seed | Unique stable ID and positive whole opening balance | Trusted input to the server. The default pair is `p1` and `p2`, each with 100 credits. A run copies its initial state from these seeds. |
| Run configuration | Round count, manipulation flag and ordered player seeds | Validate the count as an integer from 1 through the smallest opening balance before building schedules or consuming throws. Default the operator's form to ten rounds with Manipulate unchecked. |
| Player in a run | Player ID, opening balance, current balance, base stake and ordered stake schedule | Current balance begins at the opening balance. The schedule belongs to this player in this run and is indexed by round. Results do not change it. |
| Round | One-based round number, shared house score and one settlement per player | Append once in round order. Each score is an integer from 1 through 20. Use seed order within the round. |
| Player settlement | Player ID, player score, actual stake, outcome and balance after settlement | A snapshot of one transaction. Later mutations to a player record cannot change an earlier settlement. |
| Final balance | Player ID and last recorded balance | One entry per player in seed order after the last round. Each summary value equals the last settlement for that player. |

## From request to final balance

1. Read and validate the request. Invalid input terminates the attempt with a validation error, zero throws and zero recorded rounds.
2. For each player, let `B` be their opening balance and `R` the count. Compute `base = floor(B / R)`. Schedule `base` for rounds 1 through R−1 and `base + (B % R)` for the last. All scheduled stakes are positive and sum to B. At R = 1 the only scheduled stake is B.
3. For each ordinary round, draw one independent uniform integer in [1, 20] for the house, then one per player. In manipulated mode, give the house 20 and draw one player score in [1, 20] per player. This guarantees house wins, including ties, under the same comparison rule.
4. Compare each player with the shared house score. A strictly higher score wins. Use the previous balance plus the actual stake on a win and minus the actual stake on a loss. Record the amount used in that operation and the new balance together.
5. Return the ordered snapshots and final balances. A second request repeats the sequence from the seeds.

## Interviewer acceptance

In the delivered starter, the planner produces the full schedule and the legacy settlement reads the player's cached base stake every round. In a repaired game the actual stake must equal that player's scheduled amount for that round. Replaying actual stakes must explain every balance in **both** versions, so assessment also compares each actual stake against the independently calculated schedule. The [private acceptance matrix](../../options/casino-darts.md#interviewer-only-defect-and-acceptance-check) supplies the expected evidence.
