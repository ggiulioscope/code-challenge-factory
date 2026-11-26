# Implementation Plan: Wedding Seat Planner Interview Exercise

**Branch**: `challenge/wedding-seat-planner` | **Date**: 2026-11-26 | **Spec**: [Wedding seat planner](spec.md)

## Summary

Build an exportable interview starter in which a coordinator can edit table capacities, submit overlapping Organize requests, and reload a saved seating plan. Each request computes a feasible plan from its own snapshot. The starter deliberately allows an older completion to replace a newer publication. The candidate investigates the support report, refactors the backend, repairs the ordering defect, and demonstrates the repair. The private acceptance check evaluates the observable result and permits different candidate designs.

## Technical Context

| Area | Plan |
| --- | --- |
| Language and runtime | Plain JavaScript on Node.js 24. One CommonJS entry point embeds the HTML, CSS, and browser JavaScript. |
| Dependencies and storage | Node standard library and browser-native APIs. One in-memory wedding per running server instance. |
| Testing | Built-in Node test runner, strict assertions, loopback HTTP on an ephemeral port, and an in-process gate that lets tests release a specific job. |
| Platform and project type | Local web application for an interview, runnable from the exported candidate directory. |
| Performance and scope | Twelve seeded guests, two tables, and enough concurrent work to demonstrate overlapping edits. A valid submission must be acknowledged while its computation is held. |
| Source constraints | Keep fixture loading, affinity scoring, job handling, and response shaping around one HTTP handler in the starter. Include the unused CSV importer, mock venue lookup, and previous scoring function as refactoring material. Keep them outside the live path. |

## Constitution Check

**Before research.** The repository constitution contains template placeholders and has no ratified principles. The feature spec and its linked author brief govern the exercise. The explicit plain JavaScript requirement resolves the difference from the older repository-wide notes on TypeScript procurement exercises.

**After design.** Pass. The design keeps allocation and publication on the backend, preserves the three public HTTP routes, isolates the single intended starter failure, and keeps the controlled reproduction outside the candidate export. There are no open governance exceptions. [Research decisions](research.md) · [HTTP contract](contracts/http.md) · [Validation guide](quickstart.md)

## Project Structure

### Documentation (this feature)

```text
specs/001-wedding-seat-planner/
├── spec.md
├── checklists/requirements.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/http.md
└── quickstart.md
```

### Source Code (repository root)

Planned implementation files:

```text
candidates/wedding-seat-planner/
├── README.md          # Business case, report, public contract, assignment, run commands
├── server.js          # Runnable prototype and embedded page
└── server.test.js     # Passing single-request smoke coverage

interviewer/wedding-seat-planner/
└── acceptance.test.js # Private controlled checks against a local starter or submission
```

Only the three candidate files travel with the exercise. The feature documents, private acceptance test, and original interviewer notes stay in the authoring repository. [Interviewer source](../../options/wedding-seat-planner.md)

## Implementation sequence

1. **Establish the ordinary seating flow (FR-001, FR-002, FR-005).** Seed stable guest and table IDs. Allocate the starting 8/6 plan at startup. Serve the embedded page and read the initial snapshot. Add a passing HTTP smoke test that checks all twelve fixture IDs, occupancy, and capacity.
2. **Support edits and overlapping work (FR-003, FR-004, FR-006, FR-007).** Validate a whole submission before accepting any part of it. Register its captured capacities and completion gate, acknowledge it, then allocate and publish on completion. In the starter each completion publishes its own result, even if a newer job already finished. The page submits independently of its serialized reads and displays the server's validation errors and published values.
3. **Package the exercise and validate the assessment (FR-008 through FR-010).** Write the candidate brief and keep its assignment open to different refactors. Privately verify ordinary edits, invalid input, preferences, and controlled overlap orders. Run the starter-only check to confirm that the older job restores its complete 8/6 plan. Run the separate repair check to verify that a fresh read retains the newer job’s 6/6 plan and table memberships. Both checks use the same [test controls](data-model.md#test-control) and completion order. Evaluate candidate architecture by tracing validation, allocation, and storage. Evaluate debugging independently using the saved result and the candidate's regression evidence.

Phase 0 decisions are in [research.md](research.md). Phase 1 defines [state and ownership](data-model.md), the [HTTP contract](contracts/http.md), and the [validation procedure](quickstart.md).
