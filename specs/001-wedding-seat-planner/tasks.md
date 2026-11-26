# Tasks: Wedding Seat Planner Interview Exercise

Use the [spec](spec.md) for story acceptance, the [plan](plan.md) for packaging, and the [HTTP contract](contracts/http.md) for wire formats. Paths below are relative to the repository root. Tasks marked `[P]` can overlap with the specific work listed under Dependencies. Model references use the entity and field descriptions from [data-model.md](data-model.md).

## Phase 1 — Setup

- [X] T001 Create the Node 24 CommonJS entry point in `candidates/wedding-seat-planner/server.js`. Export the CommonJS `createPlanner` factory with the signature in [Test control](data-model.md#test-control) and start a loopback listener that prints its URL when invoked with `node server.js`. Use the standard library and a single HTTP handler.

## Phase 2 — Shared seating and publication state

- [X] T002 Seed the two tables and twelve guests in `candidates/wedding-seat-planner/server.js` in the order defined by [data-model.md](data-model.md) (`Guest.ID`, `Guest.display name`, `Guest.group`, `Guest.optional companion guest ID`, `Table.ID`, `Table.display label`). Include the duplicate display name across groups and companion pair within the first eight guests.
- [X] T003 Implement reusable seating in `candidates/wedding-seat-planner/server.js` for a supplied fixture and capacity snapshot. Assign by guest identity, consider tables with room, prefer a named companion, then group affinity, then fixture order. Handle pair splitting and guests already seated as companions. Use this allocator for startup and submitted jobs.
- [X] T004 Initialize isolated accepted settings, pending work, and job 0 in `candidates/wedding-seat-planner/server.js`. Implement uncached `GET /plan` from a single publication, including empty tables and derived occupancy. Use [data-model.md](data-model.md) (`Published plan.source job ID`, `Published plan.table's captured capacity`, `Published plan.assigned guest IDs`, `Published plan.occupancy`) and the response fields in [contracts/http.md](contracts/http.md).

**Checkpoint.** A new server returns the 8/6 settings, occupancies of eight and four, twelve distinct guest IDs, and zero pending jobs.

## Phase 3 — US1: Investigate a seating plan that reverts (P1, MVP)

**Goal.** A coordinator can submit overlapping edits. An interviewer can reproduce the persistence failure on demand.

- [X] T005 [P] [US1] Write the candidate smoke test in `candidates/wedding-seat-planner/server.test.js`. Use a fresh server on an ephemeral port, submit 6/6, observe the acknowledgment, await completion, then read the saved plan over HTTP. Check the acknowledged job ID, capacities, exact set of twelve fixture IDs, unique assignments, guest-list lengths, and occupancy limits. Close the server after the test.
- [X] T006 [P] [US1] Write two independent private checks in `interviewer/wedding-seat-planner/acceptance.test.js` with the shared B-first schedule and assertions in [the validation guide](quickstart.md#run-the-private-acceptance-check). Use the acknowledged IDs and [test controls](data-model.md#test-control) to hold A (8/6) and B (6/6), verify both are pending, and release B then A without sleeps. The top-level `starter baseline` case must positively identify A's complete saved result after idle by checking A's ID, capacities 8/6, occupancies 8/4, and the expected memberships with every fixture ID exactly once. The repair case must compare the fresh, idle publication with B's ID, 6/6 capacities, and memberships recorded after B completed. Also cover A-first and sequential edits.
- [X] T007 [P] [US1] Add the business case, coordinator's support report, and local launch and smoke-test commands to `candidates/wedding-seat-planner/README.md`, using the candidate-facing material from [the interviewer brief](../../options/wedding-seat-planner.md).
- [X] T008 [US1] Implement `POST /organize` in `candidates/wedding-seat-planner/server.js`. First validate the entire submission according to [contracts/http.md](contracts/http.md) and the [Reject transition](data-model.md#transitions). Return the specified HTTP 400 error before changing settings, allocating an ID, registering work, or invoking a hook. Only then capture valid capacities, assign the next ID, register the job, call `waitForRelease(jobId)`, and send HTTP 202 while the gate is pending. Supply the default variable delay. Follow [data-model.md](data-model.md) (`Accepted request.numeric job ID`, `Accepted request.complete capacity snapshot keyed by table ID`, `Pending job.accepted request`, `Pending job.outstanding completion`).
- [X] T009 [US1] Wire released jobs to the allocator and publisher in `candidates/wedding-seat-planner/server.js`. In the starter every completion publishes its own complete snapshot, removes that job from pending work and then calls `onFinished(jobId)` per [Test control](data-model.md#test-control). Keep the latest accepted settings independent of the published snapshot.
- [X] T010 [US1] Serve the embedded HTML, CSS, and browser JavaScript at `GET /` in `candidates/wedding-seat-planner/server.js`. Read the plan on load, show activity and the published table details, submit all capacities together, and keep Organize available while busy. Serialize background reads and render the server's publication even when its job ID goes backwards. Keep editable values page-local per [data-model.md](data-model.md) (`Form draft.editable capacities by table ID`).

**Independent test.** The candidate smoke test and the private starter baseline both pass. In the repair suite, only the final B-first comparison fails on the starter. A successful repair passes the full repair suite, including A-first and sequential edits.

## Phase 4 — US2: Seat the wedding party (P2)

**Goal.** The coordinator can account for every guest, including guests who share a name, and keep editing while results arrive.

- [X] T011 [P] [US2] Add private cases in `interviewer/wedding-seat-planner/acceptance.test.js` for companion versus group affinity, group fallback, and a pair that must split. Check the public plan for zero, exact, and surplus capacity. Assert guest identities and capacities while allowing equally suitable arrangements.
- [X] T012 [US2] Complete draft handling in the embedded page in `candidates/wedding-seat-planner/server.js`. Initialize inputs from the published plan on load and keep unsent edits when polling or a submission completes. Render occupancy and every guest name from the same published tables, including both entries when names match.
- [X] T013 [US2] Run the seating and draft scenarios in `specs/001-wedding-seat-planner/quickstart.md`. Submit 6/6, edit a field without submitting again, and check the draft, the displayed result, and a fresh page. Exercise 0/12 and reconcile the two tables against the guest list.

**Independent test.** The twelve fixture IDs appear exactly once in each feasible result. The private preference examples pass. An unsent edit survives a background read and reopening the page shows the published settings.

## Phase 5 — US3: Recover from an invalid edit (P2)

**Goal.** A coordinator receives an actionable error and keeps their last accepted settings, published plan and pending valid work.

- [X] T014 [P] [US3] Add table-driven rejection checks in `interviewer/wedding-seat-planner/acceptance.test.js` for malformed JSON or shape, unknown or missing table, nonnumeric, negative or fractional capacity, and insufficient seats. Check HTTP 400, the actionable explanation, and the offending table or seat totals as applicable. Compare the published plan and activity before and after each rejection.
- [X] T015 [US3] Test rejection during pending work in `interviewer/wedding-seat-planner/acceptance.test.js`. Hold a valid job, submit an invalid edit, and verify the pending count and publication are preserved and the rejected edit invokes neither hook. Release the held job, wait for cleanup, and read its ID, settings, and assignments from a fresh client.
- [X] T016 [US3] Wire rejection feedback into the embedded page in `candidates/wedding-seat-planner/server.js`. Preserve zero and distinguish a blank input from zero on submission. Keep the coordinator's error visible through unrelated plan reads until an edit or resubmission. Exercise both table-specific and total-seat errors.

**Independent test.** Each rejected submission gives the expected explanation and preserves the saved plan. A valid pending job still publishes after an invalid edit.

## Phase 6 — US4: Assess the candidate's handoff (P3)

**Goal.** The candidate receives enough information to investigate the report. The interviewer can evaluate architecture and debugging independently.

- [X] T017 [P] [US4] Complete `candidates/wedding-seat-planner/README.md` with the public seating and ordering contract, backend refactor and repair assignment, requirement to preserve the web client and HTTP contract, and request for a repeatable regression test. Ask the candidate to explain state ownership, when results become current, and how the test exposes the original failure.
- [X] T018 [P] [US4] Add the unused CSV importer, mock venue lookup, and earlier scoring function as plausible refactoring material in `candidates/wedding-seat-planner/server.js`. Keep the runnable prototype centered on one handler and verify these leftovers have no live callers.
- [X] T019 [US4] Review `candidates/wedding-seat-planner/README.md` against the handoff section of `specs/001-wedding-seat-planner/quickstart.md`. Confirm that the architecture review traces validation, allocation, and storage and that the debugging review independently examines a saved-state regression. Confirm the candidate materials omit the diagnosis, private reproduction, and prescribed solution.

**Independent test.** A reviewer can follow the brief to request both kinds of evidence and apply the two evaluation criteria to a submission. The candidate export contains the server, its passing smoke test, and the brief.

## Phase 7 — Final validation

- [X] T020 Run `node --test` from `candidates/wedding-seat-planner/`. Run the two private commands in [quickstart.md](quickstart.md#run-the-private-acceptance-check) against `interviewer/wedding-seat-planner/acceptance.test.js`. Require the starter baseline to pass and the repair suite to fail only on B's final saved state. Evaluate a candidate with the repair suite.
- [X] T021 Walk through the browser steps in `specs/001-wedding-seat-planner/quickstart.md` against the packaged starter. Verify that the three candidate files run together from an isolated directory, including reload, consecutive Organize clicks, validation errors, and pending activity.

## Dependencies and parallel execution

Complete T001 → T002 → T003 → T004 for the shared foundation. US1 delivers the first runnable slice. US2 and US3 both build on US1 and can be validated independently. US4 brief work can start after T007. Final validation follows all four stories.

| Story | Work that can overlap | Join point |
| --- | --- | --- |
| US1 | T005, T006, and T007 use separate files. T005 and T006 use the [factory and hook signatures](data-model.md#test-control) established in T001. | Run both suites after T008–T010. |
| US2 | T011 in the private suite can overlap T012 in the embedded page. | Run T013 after both. |
| US3 | T014 and T015 edit the same private suite in sequence. Either can overlap T016 in the page. Server-side validation is in T008. | Verify rejection during pending work after all three. |
| US4 | T017 in the candidate brief can overlap T018 in the server. | Review the complete handoff in T019. |

Serialize edits to the same file across phases, especially the embedded page and handler in `server.js` and the cases in `acceptance.test.js`.

## Implementation strategy

Use phases 1–3 as the MVP. Its exit condition is a passing candidate smoke test, a passing private starter baseline, and a repeatable failure of the latest-request assertion on a fresh read. Complete US2 and US3 to verify ordinary seating and rejection behavior, then use US4 and final validation to prepare the interview handoff. Repairing the defect and demonstrating the candidate's own regression are the candidate's assignment.
