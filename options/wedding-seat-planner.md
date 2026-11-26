# Wedding seat planner

Interviewer and starter-author spec. Give the candidate the business case, support report, contract, and assignment. Keep the generation notes and reproduction in this file private.

## Business case and support report

A wedding coordinator has a fixed guest list and a handful of tables. Guests have a social group such as family, college friends, or coworkers. Some also name one guest they would especially like to sit with. The coordinator edits table capacities, presses **Organize**, and sees each table's capacity, occupancy, and guest names. They can change their mind and organize again while a plan is being prepared.

> “I cut the family table from eight seats to six and pressed Organize again. For a moment it showed six people. When I looked back there were eight again. Refreshing the page still showed eight.”

## Contract

- Each accepted Organize request captures the submitted capacities for the whole wedding. The most recently accepted request determines the final plan. Once both requests finish, opening the page again must show that plan.
- With enough seats, assign every guest ID exactly once and respect each table's capacity. Prefer seating a guest with their named companion, then with their social group. A preference may go unmet to keep a plan feasible. Several answers can be equally good.
- A capacity must be a nonnegative whole number. If the submitted tables cannot seat everyone or a capacity is invalid, explain the problem and keep the last accepted settings and plan.

## Candidate assignment and evaluation

Refactor the backend so another engineer can follow how a settings change becomes a saved seating plan. Investigate the report, repair the defect, and add a repeatable regression test. Preserve the existing web client and its HTTP contract. In the handoff, explain what owns the seating state, when a plan becomes current, and how the test exposes the original failure.

Evaluate architecture and debugging independently. For architecture, trace a request from validation through allocation to storage and ask which representation owns each fact. For debugging, look for a test that fails on the starter and verifies the saved plan after overlapping requests finish. Accept different module layouts and seating arrangements that meet the contract.

## Starter generation

- Put the entire runnable prototype in one large plain JavaScript file, `server.js`. Use Node's standard library, in-memory state, and embedded HTML, CSS, and browser JavaScript. Start with `node server.js`. A short candidate brief and passing smoke tests using `node --test` can sit alongside it.
- Seed twelve guests and two tables with capacities eight and six. Give the first eight guests a shared group and the first table as their natural grouping under the starter's stable guest and table order. Include a named companion and at least two guests with the same display name but different IDs. A greedy allocator is sufficient.
- Let the prototype grow around one HTTP handler. Mix fixture loading, affinity scoring, job handling, and response shaping. Include plausible leftovers such as an unused CSV importer, a mock venue lookup, and an older scoring function. Keep a single intentional correctness defect in the live path.
- Embed a working, thin client. POST /organize accepts the capacity snapshot and acknowledges the job before computation finishes. GET /plan exposes job activity and the last published plan with its capacities. The client can submit again while a job is running. It reads one snapshot at a time and renders server values, including an invalid result or a validation error. Reload reads the same server state. All allocation and job ordering belong to the backend.
- Give the asynchronous planning step a controllable completion point. A small variable delay can make overlapping jobs finish in either order during a demo. Tests must be able to release a specific pending job directly. Ship smoke coverage for a single request, including guest uniqueness and capacity.

## Interviewer-only defect and acceptance check

The starter computes each job from a valid snapshot, then unconditionally publishes it on completion. Each result is internally consistent. The corruption happens when an earlier job publishes after a newer one. Keep enough capacity in both snapshots so each passes validation independently.

1. Submit A with capacities 8 and 6. Hold A after it captures the settings.
2. Submit B with capacities 6 and 6. Release B and read GET /plan. Both tables should contain six guests.
3. Release A, wait for idle, and read GET /plan again as a fresh client. The starter now returns the old 8-and-6 settings and eight guests at the first table. The repaired backend must still return B's settings and assignments, with all twelve guest IDs present exactly once.

Also exercise ordinary sequential edits so the repair still accepts later changes. The regression should control completion order without sleeps. A browser-only display fix leaves the final GET incorrect.
