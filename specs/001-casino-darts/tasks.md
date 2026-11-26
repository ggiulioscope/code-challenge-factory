# Tasks: Casino Darts Interview Exercise

Build the exportable starter in `candidates/casino-darts/` from the [plan](plan.md) and [specification](spec.md). The starter must reproduce the support report. The candidate owns the subsequent repair and regression test. The interviewer uses the [private acceptance cases](../../options/casino-darts.md#interviewer-only-defect-and-acceptance-check) to assess that submission.

Task paths are relative to the repository root. Model citations use the record and field descriptions in the [data model](data-model.md). Wire names and response formats are defined in the [HTTP contract](contracts/http.md). A **[P]** task can run alongside the work identified under Parallel execution once its prerequisites are complete.

## Phase 1 — Setup

- [X] T001 Create the exportable exercise directory and its CommonJS runtime entry point at `candidates/casino-darts/server.js`. Use plain JavaScript and the Node 24 standard library so the starter runs directly without an install or build step.

## Phase 2 — Shared foundation

- [X] T002 Implement the importable `createGameServer({ players, nextThrow } = {})` factory in `candidates/casino-darts/server.js`. Accept trusted seed and throw overrides only at this boundary, supply the default seeds, and start a listener at 127.0.0.1:3000 only on direct execution. Apply [data-model.md](data-model.md) fields `Player seed.Unique stable ID` and `Player seed.positive whole opening balance` to the seed definitions.

## Phase 3 — US1: Run the starter and observe the report (P1, MVP)

**Goal.** The operator can submit a game, follow both players through the ledger and reproduce both observations in the report.

**Independent test.** In the same browser session, run ten manipulated rounds, then three. Each player finishes at zero, then one. Submit an invalid count and confirm the client displays the server's error. The next valid game starts fresh.

- [X] T003 [P] [US1] Write public HTTP smoke tests in `candidates/casino-darts/server.test.js` using the factory on an ephemeral port with cleanup. Check that GET / serves the game, ten manipulated rounds settle ten losses of 10 per player, and scripted ordinary throws with divisible stakes exercise higher, lower and tied scores against the shared house throw. Assert the returned transactions and summaries. Run the tests against the unfinished routes to confirm the assertions detect missing behavior.
- [X] T004 [US1] Implement JSON parsing and request validation for POST /runs in `candidates/casino-darts/server.js`. Use the 400 error envelope for every invalid body or field listed in [contracts/http.md](contracts/http.md) before consuming scores or creating history. Resolve limits and types from [data-model.md](data-model.md) fields `Run configuration.Round count`, `Run configuration.manipulation flag` and `Run configuration.ordered player seeds`.
- [X] T005 [US1] Initialize fresh player state and compute each wager schedule once per accepted request in `candidates/casino-darts/server.js`. Use [data-model.md](data-model.md) fields `Player in a run.Player ID`, `Player in a run.opening balance`, `Player in a run.current balance`, `Player in a run.base stake` and `Player in a run.ordered stake schedule` for ownership, initial values and the final-round remainder.
- [X] T006 [US1] Implement throws, score comparison and settlement in `candidates/casino-darts/server.js`. Use the model's ordinary draw order, default randomness and manipulated score rule. Seed the single specified defect by settling from the cached base stake in both modes. Snapshot what actually moved. Follow [data-model.md](data-model.md) fields `Round.One-based round number`, `Round.shared house score`, `Round.one settlement per player`, `Player settlement.Player ID`, `Player settlement.player score`, `Player settlement.actual stake`, `Player settlement.outcome` and `Player settlement.balance after settlement`.
- [X] T007 [US1] Return the completed POST /runs ledger and summaries in `candidates/casino-darts/server.js` using the exact keys, status, media type and ordering in [contracts/http.md](contracts/http.md). Derive each summary from [data-model.md](data-model.md) fields `Final balance.Player ID` and `Final balance.last recorded balance`.
- [X] T008 [US1] Implement GET / and its embedded HTML, CSS and browser script in `candidates/casino-darts/server.js`. Start with ten rounds and Manipulate unchecked. Submit the form, including invalid counts, display the server's error, and render each returned score, stake, outcome and balance followed by the summaries. Run the public smoke tests and the browser check above.

## Phase 4 — US2: Make the repair independently testable (P2)

**Goal.** A candidate can investigate the real settlement path and prove a repair through the same public interface. The implementer prepares the assignment and verifies the starter provides that evidence.

**Independent test.** Run the private scripted ordinary and unequal-balance cases through the factory. Identify the first divergent player, round and stake, then reconstruct the summary from actual transactions. On a later candidate submission, the same inputs must produce the scheduled final stakes and balances in the private matrix.

- [X] T009 [P] [US2] Write the candidate assignment in `candidates/casino-darts/README.md`. Ask for a backend refactor, a repair, and an explanation of stake ownership and balance history. Include this instruction: “Run the same regression test with identical inputs against the starter and your repair. On the starter, its first failing assertion should identify the player, round, expected stake and actual stake. On the repair, the test should pass.” Require preservation of the browser and HTTP contract. Give the candidate the game rules without disclosing the diagnosis.
- [X] T010 [US2] Exercise `candidates/casino-darts/server.js` privately using the fixture commands in [quickstart.md](quickstart.md) and all four cases in `options/casino-darts.md`. For a player starting with 100 credits over three manipulated rounds, inspect the schedule in the running starter immediately after planning and verify it contains `[33, 33, 34]`. Follow that player's third settlement and verify it charges the cached stake of 33, leaving one credit. Across the four cases, compare expected and actual stakes by player and round, including an earlier win and a final ordinary win. Reconcile each summary with its ledger and use the matrix's repaired values for later grading.

## Phase 5 — US3: Hand off and assess the challenge (P3)

**Goal.** An interviewer can give a candidate a self-contained exercise and evaluate architecture and debugging independently.

**Independent test.** Open a local copy of the three candidate files. Follow its README to start the server and run the passing smoke suite. From the private materials, identify the evidence required for each of the two assessments.

- [X] T011 [P] [US3] Complete `candidates/casino-darts/README.md` with the business case, original support quote, prerequisites, local URL, start command and test command. Review the candidate-facing brief as a whole against the public portions of `options/casino-darts.md`.
- [X] T012 [P] [US3] Add the unused leaderboard formatter, mock tournament loader and abandoned odds helper specified by the author brief to `candidates/casino-darts/server.js`. Keep them outside the live flow and keep the runnable prototype in the single file.
- [X] T013 [US3] Inspect the handoff against `specs/001-casino-darts/quickstart.md`. Check that candidate files contain the assignment and passing smoke coverage and that grading fixtures and diagnosis stay private. Verify the reviewer can assess configuration-to-settlement ownership and independently assess the regression's first divergence and generality using `options/casino-darts.md`.

## Phase 6 — Final validation

- [X] T014 Run the boundary and validation scenarios in `specs/001-casino-darts/quickstart.md` against the completed starter. Check one round, the smallest opening balance as the limit, one past that limit, invalid bodies and types, endpoint ties, and consecutive requests. Verify rejection consumes zero throws and produces no partial results.
- [X] T015 Make a fresh local handoff copy of `candidates/casino-darts/README.md`, `candidates/casino-darts/server.js` and `candidates/casino-darts/server.test.js`. From that copy run `node --test` and `node server.js`, then reproduce the two reported browser outcomes. This is the final check that the exercise runs independently of the interviewer workspace.

## Dependencies and execution order

T001 → T002 establishes the factory. US1 runtime tasks proceed T004 → T005 → T006 → T007 → T008. T008 also needs T003 for its smoke-suite check. T010 needs the completed POST /runs behavior from T007. T011 extends T009. Run T012 after the US1 runtime edits finish, and T013 after the candidate materials and private fixture checks are complete. Finish with T014 and T015.

## Parallel execution

| Story | Independent work |
| --- | --- |
| US1 | After T002, T003 writes public tests while T004 implements validation in the runtime. |
| US2 | T009 writes the assignment while T010 exercises the private fixtures once POST /runs is ready. |
| US3 | After T008 and T009, T011 completes the brief while T012 adds the requested unused helpers in the runtime. |

## Implementation strategy

Deliver the browser starter through T008 as the MVP. Use the private fixtures to verify that the starter gives a candidate enough evidence to diagnose the discrepancy. Complete the handoff and replay the exercise from its isolated copy before making it available for interviews.
