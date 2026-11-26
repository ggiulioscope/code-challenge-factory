# Wedding seat planner HTTP contract

The candidate's backend and the embedded page share this contract. The same running server serves one wedding. All JSON exchanges use `application/json`. The browser reads the current plan on load and after submissions. Serve plan reads with `Cache-Control: no-store` so a reload observes server state.

## GET /

Return `200` and the HTML planner. Show an editable capacity for each table, an Organize action, planning activity, and the most recently published tables with capacity, occupancy, and guest names. Keep the action available while work is pending. Serialize plan reads so the browser renders complete responses in read order. Preserve unsent edits and keep a rejected submission's explanation visible until the coordinator changes or resubmits it. Render the plan the server returns, including a stale publication.

## POST /organize

Submit one numeric capacity for each fixed table, keyed by ID. The page must preserve a blank field as missing or invalid when submitting. Zero is a valid capacity.

```json
{"capacities":{"family":8,"friends":6}}
```

A valid submission captures the whole set of capacities. Return `202 Accepted` with a job identifier before computation completes.

```json
{"jobId":1}
```

Return `400` for malformed JSON, malformed request shape, unknown or missing table, invalid capacity, or insufficient total capacity. Validate the submitted keys and numeric values without coercing strings, nulls, or booleans. Return an actionable `error` string. Include `tableId` when an offending table can be identified. The message for insufficient seats states the submitted total and the guest count. Rejection preserves all accepted state. Example error:

```json
{"error":"Enter a nonnegative whole number for Family.","tableId":"family"}
```

## GET /plan

Return `200` with the following fields. The response always describes a complete published plan, including immediately after startup.

| Field | Type | Meaning |
| --- | --- | --- |
| `pendingJobs` | nonnegative integer | Number of accepted jobs still processing. Zero means idle. |
| `plan.jobId` | nonnegative integer | Job whose result is published. Zero identifies the startup plan. |
| `plan.tables` | array | All tables in fixture order, even when empty. |
| `plan.tables[].id`, `.name` | strings | Stable table ID and display label. |
| `plan.tables[].capacity` | nonnegative integer | Submitted capacity used for this result. |
| `plan.tables[].occupancy` | nonnegative integer | Number of guests assigned to this table. |
| `plan.tables[].guests` | array of `{id, name}` | Assigned guests with stable IDs and display names. |

A pending submission may change activity while the previous plan is still visible. Every capacity and assignment in a response comes from the published job. A fresh client reads the same publication. The acceptance rule for the repaired backend is that the most recently accepted request determines the final plan after completion.
