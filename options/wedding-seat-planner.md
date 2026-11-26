# Wedding seat planner

Interviewer and starter-author guide. Share the candidate README and starter. Keep the diagnoses and private checks below with the interviewer.

## Business case and contract

A coordinator seats guests at six tables of five chairs. Organize ranks guests by their average affinity with the whole roster, respects manually locked chairs, and leaves overflow guests unseated. A guest belongs to one table or to the unseated list. Each table with at least two guests reports its weakest pair and their score. Reloading shows the saved hall.

> “I moved three guests to Table 1, then moved the first one back to Unseated. I could still see two people, but the hall report said ‘One guest seated’.”

## Starter and assessment

The starter keeps the Node.js HTTP handlers, in-memory hall, seating rules, reports, and embedded web client in one JavaScript file. The candidate refactors the backend, preserves the client and HTTP contract, fixes the reported defect, and supplies a repeatable regression test. Assess whether another engineer can trace a move through storage and reporting, and whether the test catches the first incorrect result.

## Interviewer-only bugs and repairs

1. **Reported bug — a vacant chair hides a pair.** In `snapshot`, `seats.slice(0, table.guests.length)` treats the guest count as the last occupied chair. After seating A, B, C and removing A, the chairs are `[null, B, C, null, null]`. Slicing to length two drops C, so the report cannot find a pair. Pass `table.guests` to `weakestPair` and keep the chair array for display. Verify that both the move response and a fresh `GET /plan` report B and C, their affinity, and the corresponding color. [Starter source](../candidates/wedding-seat-planner/server.js#L99-L105)
2. **Private bug — locking an automatically seated guest can take a neighbor’s chair.** In the same-table branch of `move`, `target.guests.indexOf(guestId)` returns the guest-list position. That position can differ from the physical chair when another guest has a reservation. Before writing the new lock, look up the occupant in the current layout with `seatSlots(target).indexOf(guestId)`. To check, manually seat A and B, unseat A, then organize. Lock the new occupant of the first chair. Both occupants must keep their chairs and distinct locks after reload. [Starter source](../candidates/wedding-seat-planner/server.js#L110-L118)

Run `node --test interviewer/wedding-seat-planner/acceptance.test.js` from the repository root. The final two cases exercise these defects over HTTP. [Private acceptance tests](../interviewer/wedding-seat-planner/acceptance.test.js#L146-L182)

## Reference snippets

In `snapshot`, use the table membership to calculate the pair. With chairs `[null, B, C, null, null]`, the report compares B with C and the client still receives all five chair positions.

```js
const tables = room.tables.map(table => {
  const weakest = weakestPair(table.guests, room.affinities);
  return { ...table, seats: seatSlots(table), capacity, weakest, level: level(weakest?.score) };
});
```

In `move`, resolve the chair before adding a same-table lock. This preserves a neighbor's existing reservation and also handles a guest already in Unseated.

```js
if (source === target) {
  if (target && !Object.hasOwn(target.locks, guestId)) {
    target.locks[guestId] = seatSlots(target).indexOf(guestId);
  }
  return;
}
```
