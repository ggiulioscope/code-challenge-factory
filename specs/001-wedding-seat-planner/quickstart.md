# Validate the wedding seat planner exercise

This procedure describes the original two-table starter. Use the [reception hall guide](../../candidates/wedding-seat-planner/README.md) for the current six-table version. Run its HTTP acceptance checks from the repository root with `node --test interviewer/wedding-seat-planner/acceptance.test.js`.

This interviewer guide applies once the planned starter and private acceptance checks have been implemented. Use Node.js 24 and a browser. Run the following commands from the repository root.

## Start the candidate exercise

```sh
cd candidates/wedding-seat-planner
node --test
node server.js
```

The smoke test should pass on the distributed starter. The server prints its local URL (default `http://127.0.0.1:3000`). Open it and check for two tables with capacities eight and six, occupancies eight and four, and twelve guests in total. Two guests share a display name. The smoke test must verify the set of all twelve IDs across tables, the occupancy counts, and capacity limits. [Model](data-model.md)

## Check the coordinator's workflow

1. Set both capacities to six and press **Organize**. The form accepts a second submission while work is pending. Once idle, both tables should hold six guests. Reload and compare the assignments.
2. Submit eight and six after the previous plan has finished. Expect eight guests at the first table and four at the second on the seeded starter. Submit zero and twelve. The empty table should remain visible and all guests should fit at the other table.
3. From a known plan, try a negative capacity, a fraction, a missing capacity, and a total of eleven seats. Check the explanation and read the saved plan after each attempt. Where browser input controls restrict an entry, submit that case directly to the backend. The server must preserve the accepted settings and publication. [HTTP contract](contracts/http.md)
4. Submit a valid edit and type a different capacity before its plan appears. Verify that the unsent edit remains in the form and the published table display uses the submitted capacity. Reopening the planner should show the saved result.

For a direct validation check while the server is running:

```sh
curl -i -H 'Content-Type: application/json' --data '{"capacities":{"family":5,"friends":6}}' http://127.0.0.1:3000/organize
curl -s http://127.0.0.1:3000/plan
```

Expect HTTP 400 explaining that eleven seats cannot accommodate twelve guests, followed by the same complete published plan as before the rejection.

## Run the private acceptance check

Run these commands from the repository root. The private file contains a top-level test named `starter baseline` and the repair acceptance cases. Each case starts its own server.

```sh
node --test --test-name-pattern='^starter baseline$' interviewer/wedding-seat-planner/acceptance.test.js
node --test --test-skip-pattern='^starter baseline$' interviewer/wedding-seat-planner/acceptance.test.js
```

Both checks use the same schedule. Submit A (8/6), hold it, submit B (6/6), then release B. Read B's job ID, capacities, and six guests at each table. Verify that all twelve fixture IDs appear once and record the membership of each table. Release A, wait for its completion notification, then read `GET /plan` from a fresh client and assert `pendingJobs` is zero. [Test controls](data-model.md#test-control) · [Private procedure](../../options/wedding-seat-planner.md)

| Run | Expected result |
| --- | --- |
| First command, original starter | Pass. The final publication has A's acknowledged job ID, capacities 8/6, occupancies 8/4, and all twelve fixture IDs exactly once. Check the guest lists against the stable starter membership (first eight at Family, last four at Friends) and derive both counts from those lists. |
| Second command, original starter | Only the B-first repair expectation fails. The fresh read should have retained B's job ID, 6/6 capacities, and recorded table memberships. |
| Second command, candidate repair | Every case passes. Compare B's final guest memberships with those recorded from this submission when B completed. Equal-quality arrangements are valid. |

When a submission changes its internal entry point or scheduler, adapt the private harness as described in the [test-control interface](data-model.md#test-control). Use the same HTTP requests and expectations.

Repeat with the older job released first, then with the two submissions performed sequentially. In both runs the latest accepted job must supply the final capacities and assignments. Also hold a valid job, submit an invalid edit, release the valid job, and confirm that it becomes current. Use release and completion notifications for synchronization.

Check preference priority with a small fixture that offers a free seat beside a named companion at one table and a free seat beside the guest's group at the other. With both choices feasible and no competing preferences, the guest should join the companion. Remove the companion preference and verify that the guest joins the group. Also give a named pair only single seats at separate tables to confirm that feasibility takes precedence.

## Review the handoff

Inspect the candidate export for the runnable server, passing smoke tests, and short brief. The brief gives the business case, support report, contract, and assignment. Keep private checks, diagnosis, and authoring documents in the interviewer workspace.

For architecture, use the candidate's handoff to trace a settings change through validation, seating, and storage, identifying who owns each fact and when the plan becomes current. For debugging, run the candidate's regression against the starter and the submission and inspect its final saved-state assertion. Record the two evaluations independently.
