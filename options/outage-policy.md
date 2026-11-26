# Keep purchasing during a budget outage

## Candidate brief

A central budget team enforces a hard departmental spending cap. Two branches share that cap. During an outage lasting up to two hours, operations wants each branch to keep approving some purchases. Finance requires that total approved spend always stay within the cap.

### Starter supplied by the interviewer

A local simulation with two branches, a fixed budget of 100 units, and a switch that disconnects them from the central ledger. The cap and branch membership stay fixed during the exercise. All code and data are fictional and run locally.

### What to submit in 60 minutes

Define what approved means during disconnection. Decide how much each branch can promise, who sets that limit, and what happens when one branch exhausts it. Demonstrate one failure scenario in a test or executable model. Explain how Finance reconciles after reconnection. Open a PR with the small working change and a short design note covering your decision, a credible alternative, and the condition that would make you reconsider. Budget roughly 10 minutes to read, 25 to design, 20 to demonstrate the decision, and 5 to finish the PR.

### Out of scope

Skip network simulation beyond the supplied switch, distributed consensus, production storage, and dashboards. A pending request counts as pending until funds are committed.

## Interviewer only

### Plausible designs and tradeoffs

Preallocating spending rights allows final offline approvals but can strand funds at a quiet branch. Centrally authorizing specific planned purchases before disconnection uses capacity more selectively but leaves unplanned purchases waiting. Simply queueing every request protects the cap but requires explicitly renegotiating the offline approval objective.

### What to look for

Give both branches a request for 60 against the same 100. Ask which promise each branch can make without contacting the other. Reward a defensible guarantee and an honest account of the business cost.

## Reference snippets

Finance partitions the 100 units once while connected. Each branch takes only its own allowance offline. This single-process exercise models each committed purchase with a stable ID, so a lost reply can be retried at the same branch.

```ts
function offlineBranch(allowance: number) {
  const committed = new Map<string, number>();
  return function approve(id: string, amount: number): "approved" | "pending" {
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Invalid amount");
    const previous = committed.get(id);
    if (previous !== undefined) {
      if (previous !== amount) throw new Error("Conflicting purchase");
      return "approved";
    }
    if (amount > allowance) return "pending";
    allowance -= amount;
    committed.set(id, amount);
    return "approved";
  };
}

const east = offlineBranch(60);
const west = offlineBranch(40);
assert.equal(east("E1", 60), "approved");
assert.equal(west("W1", 60), "pending");
assert.equal(east("E1", 60), "approved");
```

The assertions use Node's `node:assert/strict`. On reconnection Finance imports committed purchases once per branch and ID, charging them against the already reserved allowance. The unused 40 can be reallocated after West returns its spending rights.

A different policy reserves funds for specific purchases before disconnection. Finance issues branch-specific reservations against the shared cap. The branch can consume each matching reservation once. Replays return the original approval. An unplanned purchase waits even when another reservation at that branch has spare capacity.

```ts
type Reservation = { amount: number; consumed: boolean };
function approvePlanned(reserved: Map<string, Reservation>, id: string, amount: number) {
  const entry = reserved.get(id);
  if (!entry) return "pending";
  if (amount !== entry.amount) throw new Error("Purchase differs from reservation");
  if (!entry.consumed) entry.consumed = true;
  return "approved";
}
```
