# Casino Darts interviewer quickstart

Use this guide once the starter exists. Prerequisites are Node.js 24, a browser and, for the HTTP examples, curl. Run these commands from the repository root:

```sh
cd candidates/casino-darts
node --test
node server.js
```

The smoke suite should pass. Open `http://127.0.0.1:3000/`. Run the HTTP commands in another terminal. Stop each server with Ctrl-C when finished.

## Validate the starter through the browser

1. Check **Manipulate** and press **Run** with the default count of ten. Expect ten house wins against each player, stakes of 10 and both final balances at zero.
2. Open the browser's Network panel, change the count to three and press **Run**. Select the `POST /runs` request from that click. Compare the displayed scores, stakes, outcomes and balances with its JSON response. Both players start fresh, lose all three rounds and finish at one credit.
3. Enter 0 and press **Run**. Expect the server's validation message. Repeat with a blank field, a fraction and 101. A subsequent valid one-round run stakes the whole opening balance.
4. Uncheck **Manipulate** and run again. Each round shows one house score shared by both players. Verify the reported outcome and balance from each actual stake. Ordinary random runs may contain any mix of valid outcomes.

```sh
curl -sS -H 'Content-Type: application/json' -d '{"roundCount":3,"manipulate":true}' http://127.0.0.1:3000/runs
curl -i -H 'Content-Type: application/json' -d '{"roundCount":101,"manipulate":false}' http://127.0.0.1:3000/runs
```

The first curl request starts a fresh game. Expect HTTP 200, three losses of 33 per player and final balances of one credit each. Player scores may vary between runs. The second request should return HTTP 400. Compare names, types and ordering with the [HTTP contract](contracts/http.md). Also submit a missing count, a string count and a negative count. Each invalid response contains the error alone.

## Exercise private fixtures

From the candidate directory start this fixture server in its own terminal. Use it for one scripted ordinary run. Restart the command to reset the script before another ordinary run.

```sh
node -e '
const { createGameServer } = require("./server.js")
const players = [{ playerId: "p1", openingBalance: 100 }, { playerId: "p2", openingBalance: 101 }]
const scores = [10, 1, 20, 10, 10, 1, 10, 20, 1]
const nextThrow = () => {
  if (scores.length === 0) throw new Error("Unexpected extra throw")
  return scores.shift()
}
createGameServer({ players, nextThrow }).listen(3001, "127.0.0.1")
'
```

First submit the invalid count and then the ordinary run. The valid run must still start with the first scripted throw. Use the third request to check unequal balances under manipulation.

```sh
curl -i -H 'Content-Type: application/json' -d '{"roundCount":0,"manipulate":false}' http://127.0.0.1:3001/runs
curl -sS -H 'Content-Type: application/json' -d '{"roundCount":3,"manipulate":false}' http://127.0.0.1:3001/runs
curl -sS -H 'Content-Type: application/json' -d '{"roundCount":3,"manipulate":true}' http://127.0.0.1:3001/runs
```

- In the ordinary fixture, p1 loses, ties, then wins. Compare each row to the [interviewer's four acceptance cases](../../options/casino-darts.md#interviewer-only-defect-and-acceptance-check). For p2 the first win takes the balance to 134, the next loss to 101, and the repaired final loss of 35 to 66. The initial win must leave the later stakes intact.
- In the manipulated fixture, verify each player's last stake and resulting balance against their own opening credits. Confirm the summary equals the last recorded balance in both starter and repair.
- For count boundaries, use openings of 5 and 8 in the same factory and submit manipulated runs with counts 1, 5 and 6. Expect one and five completed rounds, respectively, followed by a validation error. For endpoint ties, script three 1s, then three 20s, in a two-round ordinary run. Both players lose both rounds.

## Handoff and assessment

Export only the three planned files under `candidates/casino-darts/`. From the exported directory, verify that the start and test commands work and the README gives the business case, report, rules and assignment. Keep this guide and the private fixtures in the interviewer workspace.

Assess a candidate's regression on both versions with the same inputs. It should fail on the starter at the first incorrect player, round and stake and pass on the repair. Check all four private cases through the settled rows and summary. Assess architecture separately by asking the candidate to trace one credit from the configured opening through stake selection and settlement using their own model.
