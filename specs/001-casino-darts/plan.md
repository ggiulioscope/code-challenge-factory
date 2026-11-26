# Implementation Plan: Casino Darts Interview Exercise

**Branch**: `challenge/casino-darts` | **Date**: 2026-11-26 | **Spec**: [Casino Darts](spec.md)

**Spec Kit feature identifier**: `001-casino-darts`

## Summary

Deliver an exportable local interview starter. A designer runs ten manipulated rounds and sees both players finish at zero. Running three rounds from the same opening credits reproduces the support report. A candidate can trace the actual wagers through the backend and demonstrate a repair while preserving the browser and HTTP contract.

| Delivery sequence | Work | Acceptance |
| --- | --- | --- |
| 1. Establish the game and client (FR-001–006) | Build the two routes, embedded form and ordered results. Validate before drawing, compute per-player schedules, settle in round order and return the actual ledger. | Fresh runs, shared house throws, ties, mixed outcomes, count boundaries and visible errors behave as specified. |
| 2. Package the interview baseline (FR-007–009) | Keep routing, run configuration, mutable player records, settlement and response shaping together. Include the private brief's unused leaderboard, tournament and odds helpers outside the live path. Use the specified legacy wager source in settlement. Add passing smoke tests and the candidate README. | Ten manipulated rounds finish at zero. Three finish at one. The candidate can reproduce the report from the README without receiving the private diagnosis. |
| 3. Validate the handoff and evaluate submissions (SC-001–004) | Exercise the starter from the exportable directory. When assessing a candidate, replay the private acceptance cases and review their regression and stake-ownership explanation. | Grade architecture by tracing configuration, wager and settlement. Grade debugging independently by the first divergent transaction and generalization to unequal balances and ordinary wins. File count and presentation carry no weight. |

## Technical Context

| Area | Choice |
| --- | --- |
| Language and platform | Plain JavaScript, Node.js 24 baseline, local browser. Use CommonJS so tests can load the starter directly. |
| Dependencies and startup | Node standard library, including `node:http`. Run `node server.js` from the candidate directory. The command listens on `127.0.0.1:3000`. |
| Storage and lifetime | In-memory state scoped to one request. Stable opening player definitions supply a fresh copy on every valid run. |
| Testing | `node --test` with `node:test`, strict assertions and local HTTP requests. An importable server factory accepts fixture players and ordinary throws. |
| Project type and scale | Local interview exercise with two default players. Their 100-credit openings permit 1–100 rounds. Fixture bounds follow the smallest opening balance. |
| Performance | One response includes all rounds. Work and returned history scale with the number of rounds times the number of players. The spec sets no latency or throughput target. |
| Handoff | The candidate receives the runnable baseline, passing smoke tests and the assignment. The interviewer retains the source option and planning artifacts. |

## Constitution Check

**Before research.** The [constitution](../../.specify/memory/constitution.md) contains template placeholders and no ratified principles. There are no constitutional gates to waive. The active spec and selected author brief supply the feature constraints. The specific plain-JavaScript starter instruction takes precedence over the general TypeScript convention in the repository's interview notes.

**After design.** The data model accounts for the difference between a planned and an actual wager. The contract keeps fixture controls inside the backend. The quickstart covers the starter and the candidate's repair separately. The candidate export contains only the brief, runtime and public smoke tests. The design passes the feature constraints with no open decisions.

## Project Structure

### Documentation (this feature)

| Artifact | Purpose |
| --- | --- |
| [spec.md](spec.md) | User stories, requirements and success criteria |
| [research.md](research.md) | Phase 0 decisions, rationale and alternatives |
| [data-model.md](data-model.md) | Ownership, invariants and settlement transitions |
| [contracts/http.md](contracts/http.md) | Browser, HTTP and backend fixture interfaces |
| [quickstart.md](quickstart.md) | Interviewer validation and handoff procedure |

### Source Code (repository root)

Planned candidate handoff:

```text
candidates/casino-darts/
├── README.md         # Business case, support report, game rules, assignment and run commands
├── server.js         # Complete local server and embedded browser client
└── server.test.js    # Passing smoke tests
```

Only the candidate directory is exported. The interviewer retains the [starter-generation instructions and four acceptance cases](../../options/casino-darts.md). The candidate chooses the structure of the repaired backend.
