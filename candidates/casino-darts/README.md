# Casino Darts

A game designer uses this local simulator to inspect throws, wagers and balances. Choose a round count, optionally check **Manipulate**, and press **Run**. Use **← Previous** and **Next →** to review each round on the dartboard. The board marks the casino with **C** and the two players with **1** and **2**. Beside the board, each player’s result shows how many credits they won or lost against the casino. The round history lists the casino’s throw first, followed by each player’s throw and settlement.

> “I gave everyone 100 credits and ticked Manipulate. Ten rounds worked. When I tried three, the house won every round but everyone still had one credit. Where did that credit come from?”

## Run locally

Use Node.js 24 and a browser. From this directory, start the server with:

```sh
node server.js
```

Open `http://127.0.0.1:3000/`. If that port is busy, set the `PORT` environment variable to a free port and open the address printed at startup. To run the smoke tests, use:

```sh
node --test
```

## Game rules

- Each run starts with two players, `p1` and `p2`, at 100 fictional whole credits apiece. The round count must be a whole number from 1 through the smallest opening balance. An invalid request ends before the first throw.
- At the start of a run, divide each player's own opening credits by the number of rounds. Use the whole-number quotient as the stake for the first rounds and add the remainder to the last stake. For 100 credits across three rounds the stakes are 33, 33 and 34. An early win leaves later stakes unchanged.
- In each round the house throws once, then each player throws once. Scores range from 1 to 20. Beating the house earns the stake. Tying or scoring lower costs the stake.
- In ordinary play the throws are random. **Manipulate** makes the house win every comparison. Settling all the scheduled losses should spend each player's opening credits by the final round. The round history must account for every final balance.

## Assignment

Investigate the support report, repair the defect, and refactor the backend so another engineer can trace a credit from the opening balance through settlement. Preserve the web client and its HTTP contract. Explain which data owns each player's stake and show how the recorded rounds account for a final balance.

Run the same regression test with identical inputs against the starter and your repair. On the starter, its first failing assertion should identify the player, round, expected stake and actual stake. On the repair, the test should pass.

## Interfaces to preserve

`GET /` serves the complete client. `POST /runs` accepts JSON such as `{"roundCount":10,"manipulate":true}`. Both fields are required. On success the server returns HTTP 200 with these JSON fields, in round order and player seed order.

| Field | Contents |
| --- | --- |
| `rounds[]` | One-based `roundNumber`, shared `houseScore`, and `players[]` |
| `rounds[].players[]` | `playerId`, `score`, actual `stake`, `outcome` (`win` or `loss`), and `balance` after the round |
| `finalBalances[]` | `playerId` and final `balance` |

Invalid input returns HTTP 400 with a JSON object containing a single `error` string, which the client displays.

For repeatable tests, import `createGameServer({ players, nextThrow })` from `./server.js`. Both options are optional. Supply players as an ordered array of `{ playerId, openingBalance }` and ordinary scores with a zero-argument `nextThrow()` function in house-then-player order. The factory returns an HTTP server you can start on a free port and close after the test.
