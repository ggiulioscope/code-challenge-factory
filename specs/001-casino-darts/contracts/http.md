# Casino Darts interface contract

These are the wire names chosen for the first starter. The candidate preserves this browser-facing interface through the refactor. All credits, stakes, round numbers and scores in successful responses are JSON integers.

## GET /

Return `200` and `text/html; charset=utf-8` with the complete client, including styles and browser script. The operator sees a round-count field initially set to 10, an unchecked **Manipulate** checkbox and a **Run** action.

On submission the client sends the count as a number and the checkbox state as a boolean. A blank or unparseable count must reach server validation as invalid input. Allow the form to display the server's message even for a fractional or out-of-range entry. On success render the rounds in order, the shared house score, each player's ID, score, actual stake, outcome and resulting balance, then the final balances. Display the numbers supplied by the server in both modes.

## POST /runs

Send a JSON object as `application/json`. Both fields are required.

| Field | Accepted value |
| --- | --- |
| `roundCount` | JSON integer from 1 through the smallest opening balance, inclusive |
| `manipulate` | JSON boolean |

The following request plays one ordinary round.

```json
{"roundCount": 1, "manipulate": false}
```

Return `200` with `application/json` and the entire simulated run. This example uses known throws so both outcomes can be checked against one house score.

```json
{
  "rounds": [
    {
      "roundNumber": 1,
      "houseScore": 10,
      "players": [
        {"playerId": "p1", "score": 20, "stake": 100, "outcome": "win", "balance": 200},
        {"playerId": "p2", "score": 10, "stake": 100, "outcome": "loss", "balance": 0}
      ]
    }
  ],
  "finalBalances": [
    {"playerId": "p1", "balance": 200},
    {"playerId": "p2", "balance": 0}
  ]
}
```

`roundNumber` starts at 1. Every round and summary includes all configured players once in seed order. A settlement's `stake` is the amount used to change that player's balance. The only outcome values are `win` and `loss`. Both modes and both exercise versions have the same response shape.

### Validation errors

Return `400` with `application/json` and a single human-readable `error` string for malformed JSON, a body other than an object, missing or incorrectly typed required fields, or a count outside the allowed range. Reject the attempt before drawing scores or recording any round. For the default players a count error could read:

```json
{"error": "Round count must be a whole number from 1 to 100."}
```

The exact wording may reflect the configured players. The client displays the returned message.

## Backend fixture interface

Expose `createGameServer({ players, nextThrow } = {})` from `server.js`. It returns a Node HTTP server which the caller may listen on and close. Direct execution uses the defaults. Importing the module does not start a listener.

- `players` is an optional ordered array of trusted seeds with `playerId` and `openingBalance`. Every request starts from those values. The default IDs are `p1` and `p2`.
- `nextThrow()` is an optional zero-argument supplier returning an integer in [1, 20] for each ordinary throw, in house-then-player order within each round. A fixture constructs a fresh supplier for each scripted test and can count calls. The default uses independent random draws.
- The HTTP client controls only the count and manipulation setting. Fixture options are local inputs to the factory.
