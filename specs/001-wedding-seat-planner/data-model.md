# Wedding seating data model

| Entity | Fields and relationships | Owner and lifetime |
| --- | --- | --- |
| Guest | Unique string ID, display name, group, optional companion guest ID | Fixed fixture. Companion references resolve within the guest list. Shared display names are valid. |
| Table | Stable ID and display label | Fixed fixture in display order. A table's capacity belongs to a particular submission or published plan. |
| Accepted request | Numeric job ID assigned in acceptance order, complete capacity snapshot keyed by table ID | The server validates and copies the submitted values before acknowledging the job. It retains the latest accepted settings independently of publication. |
| Pending job | Accepted request plus its outstanding completion | The server registers the job before responding and removes it only after processing the result. Activity counts every pending job. |
| Published plan | Source job ID, each table's captured capacity, assigned guest IDs, and derived per-table `occupancy` | The server replaces the whole plan on publication. Reads resolve display labels and names from fixtures and derive occupancy from assignment count. |
| Form draft | Editable capacities by table ID | One browser page owns its unsent edits. A successful background read can update the published table display while the coordinator types. |

## Fixture and allocation

Use table IDs `family` and `friends` in that order. Give the twelve guests stable IDs `g01` through `g12`. The first eight belong to one group, with a named companion pair within that group. Put the remaining four in a second group and give two guests from different groups the same display name.

Consider only tables with room. Favor joining a seated named companion or seating an unassigned pair together when space permits. Resolve equally feasible placements by same-group affinity and then fixture order. Skip guests already placed as companions. If a pair cannot fit, place each guest where space remains. The seeded 8/6 capacities produce occupancies of eight and four. With 6/6 all twelve seats are occupied.

## Transitions

1. **Start.** Publish the seeded 8/6 arrangement as job 0 and initialize the latest settings to 8/6. The pending count starts at zero.
2. **Reject.** Check that every known table has one nonnegative whole-number capacity and the total seats all guests. Reject malformed submissions before changing settings, assigning a job ID, or registering work. Preserve existing accepted work.
3. **Accept.** Copy all capacities, record the next job ID and settings, and register pending work. Acknowledge the submission. Further form edits and subsequent requests cannot mutate its copy.
4. **Finish on the starter.** Compute assignments from that job's captured capacities. Replace the published plan in one step, then remove the job from pending work. If an older job finishes last, its internally valid result becomes visible.
5. **Evaluate a repair.** Once the latest accepted result is published, subsequent completions cannot displace it. After all jobs finish, a fresh read must return that result, including the same guest membership per table. Later sequential edits must also take effect. The candidate chooses how to enforce the ordering rule.

## Test control

The CommonJS entry point exports `createPlanner({ waitForRelease, onFinished } = {})`. Each call returns a fresh, unbound Node HTTP server. Tests listen on an ephemeral loopback port and close the server after the case. The CLI calls the same factory with defaults.

| Hook | Timing and meaning |
| --- | --- |
| `waitForRelease(jobId) → Promise<void>` | Call once for each accepted job, after capturing its settings and before sending its acknowledgment. Send HTTP 202 while the promise is pending. The default gate uses a short variable delay. |
| `onFinished(jobId) → void` | Call once after the publication decision and pending-job cleanup, including when a repaired backend discards a superseded result. The default callback does nothing. |

A test owns a deferred promise for each ID. It releases the selected job by resolving its promise, then waits for that ID's completion callback before issuing a fresh HTTP read. Register the completion listener before releasing the job. Rejected submissions invoke neither hook.

If a candidate changes the factory or scheduler, the interviewer adapts the setup inside the private test file to the submission's equivalent controls. Keep the submission order, releases, and HTTP assertions identical. Candidates may choose their own internal module layout.
