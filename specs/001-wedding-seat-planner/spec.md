# Feature Specification: Wedding Seat Planner Interview Exercise

**Feature Branch**: `challenge/wedding-seat-planner`

**Created**: 2026-11-26

**Status**: Historical two-table interview design. The current working exercise uses six fixed tables, generated guest affinities, and manual seating. See the [reception hall guide](../../candidates/wedding-seat-planner/README.md).

**Input**: [Wedding seat planner — interviewer and starter-author brief](../../options/wedding-seat-planner.md)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Investigate a seating plan that reverts (Priority: P1)

A candidate receives a runnable wedding seat planner and a coordinator's report that an earlier table size reappeared after a second edit. The candidate must be able to investigate the report, refactor the backend, repair the saved plan, and demonstrate the repair. The interviewer needs a starter that exhibits the reported failure even though ordinary seating works.

**Why this priority**: The exercise depends on a real discrepancy that survives a fresh read. A working single-request demo alone cannot establish that the repair works.

**Independent Test**: An interviewer runs the starter's ordinary seating check, then applies the private acceptance check in the source brief. The ordinary check must pass and the private check must expose the reported failure. The same private check must pass against a successful candidate repair.

**Acceptance Scenarios**:

1. **Given** a newly opened starter, **when** a coordinator presses Organize with valid capacities, **then** the request is acknowledged while planning is still in progress and the coordinator can submit another edit immediately.
2. **Given** two accepted edits, **when** their work overlaps, **then** the interviewer can choose which pending request finishes next and observe the saved result independently of the original page.
3. **Given** a repaired planner, **when** both edits finish in either order, **then** a fresh page shows the exact capacities and guest assignments from the most recently accepted request.
4. **Given** a completed plan, **when** the coordinator submits a later valid edit after planning is idle, **then** its settings and assignments become the saved plan on completion.

### User Story 2 - Seat the wedding party (Priority: P2)

The coordinator edits capacities for the wedding and presses Organize. They read each table's capacity, occupancy, and guest names to check that everyone has a place.

**Why this priority**: Correct ordinary seating gives the candidate a working baseline and demonstrates which behavior the refactor must preserve.

**Independent Test**: Organize the supplied twelve guests once. Compare the seated guest identities with the guest list and compare the displayed occupancy with the number of names at each table.

**Acceptance Scenarios**:

1. **Given** enough seats, including two guests who share a display name, **when** planning finishes, **then** each guest ID appears exactly once, every occupancy is within capacity, and both guests with the shared name are accounted for.
2. **Given** a guest who could join either their named companion or their social group with equal feasibility and no competing preferences, **when** seats are assigned, **then** the guest joins the companion. Under the same conditions with no named companion, the guest joins their group.
3. **Given** a preference that the available seats cannot accommodate, **when** planning finishes, **then** every guest still has a seat within the table limits.
4. **Given** a submitted set of capacities, **when** the coordinator edits the form again without pressing Organize, **then** the completed plan uses the capacities that were submitted.

### User Story 3 - Recover from an invalid edit (Priority: P2)

The coordinator needs to understand why an edit was rejected and be able to return to the last accepted seating arrangement.

**Why this priority**: A rejected edit must protect the coordinator's work, including a valid request already in progress.

**Independent Test**: Start from a known plan. Submit a fractional capacity, a negative capacity, and a set with too few seats in separate attempts. Read the plan after each rejection.

**Acceptance Scenarios**:

1. **Given** a saved plan, **when** a capacity is missing or is not a nonnegative whole number, **then** the coordinator sees which table needs a valid capacity and can reopen the previously saved plan.
2. **Given** valid whole-number capacities, **when** their total is smaller than the guest count, **then** the coordinator sees that there are too few seats and the saved settings and assignments are preserved.
3. **Given** an accepted edit still in progress, **when** a later edit is rejected, **then** the accepted edit can finish and become current.

### User Story 4 - Assess the candidate's handoff (Priority: P3)

An interviewer needs to assess how the candidate organized the seating code independently of whether they demonstrated the defect and repaired it.

**Why this priority**: A correct final arrangement establishes little about whether the next engineer can follow a settings change through to storage.

**Independent Test**: Review the candidate brief alongside a submission. Trace one request using the handoff, then assess the regression evidence separately.

**Acceptance Scenarios**:

1. **Given** the candidate materials, **when** a candidate opens the brief, **then** they find the business case, support report, seating contract, and assignment. Generation notes, diagnosis, and the private reproduction procedure remain with the interviewer.
2. **Given** a submission, **when** the interviewer assesses architecture, **then** they can trace validation, allocation, and storage and identify the owner of each seating fact and the point at which a plan becomes current.
3. **Given** a proposed repair, **when** the interviewer assesses debugging, **then** the candidate's repeatable test fails on the starter, passes on the repair, and checks the saved plan after overlapping work finishes. The handoff explains how the test exposes the original failure.

### Edge Cases

- A table may have zero seats. It stays empty if the other tables can seat everyone.
- When total capacity equals the guest count, every table must be full. Surplus seats may remain empty.
- Guests with identical names may have different groups and companions. Assignments and companion references use guest identity.
- A coordinator may reload during planning. Table capacities, occupancies, and guest names must describe one published plan, even while new work is pending.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** — Supply a locally runnable starter, a short candidate brief, and passing single-request smoke coverage. Use the starter packaging, launch and test commands, and authoring constraints in the source brief.
- **FR-002** — Seed twelve guests and two tables with capacities eight and six. In starter order, the first eight guests share a group and naturally fill the first table. Include a named companion and at least two guests with the same display name and distinct IDs.
- **FR-003** — Organize must capture the submitted capacities for all tables together, acknowledge accepted work before it finishes, and allow another submission while work is pending.
- **FR-004** — Reject invalid capacities or insufficient total seating with an explanation. Preserve the most recently accepted settings, pending valid work, and last published plan on rejection.
- **FR-005** — For every feasible request, assign each guest ID once within capacity. Prefer named companions first and social groups second. Accept equally suitable arrangements.
- **FR-006** — Expose planning activity and the last published plan. The page must show the reported capacity, occupancy, and names together, including a stale result if the starter publishes one. Reopening the page must read the saved state.
- **FR-007** — Ship the single intentional live defect described in the private source. The interviewer must be able to control individual completions directly in a repeatable check without timing sleeps.
- **FR-008** — The candidate assignment must require a backend refactor and repair that preserves the supplied web client and its request and response contract. Allocation and publication order belong to the backend. In the repaired behavior, the most recently accepted request determines the final saved plan.
- **FR-009** — Require a regression test and a handoff explaining state ownership, publication, and the evidence for the defect. Assess architecture and debugging independently, allowing different module layouts and valid seating arrangements.
- **FR-010** — Limit the candidate handoff to the starter, its smoke coverage, and the candidate brief. Retain the authoring notes and private acceptance procedure in the interviewer workspace.

### Key Entities

- **Guest** — A person on the fixed list, identified by ID, with a display name, social group, and optional named companion.
- **Table** — A seating location with an editable capacity. Its occupancy is the number of guests assigned to it in a particular plan.
- **Organize request** — One accepted submission with a capacity for every table, a place in acceptance order, and planning work that can finish independently of other requests.
- **Published plan** — The saved capacities and guest assignments from one completed request, available to a coordinator opening the planner.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** — On a single valid starter submission, all twelve distinct guest IDs appear exactly once, zero tables exceed capacity, and the coordinator can account for every guest using the displayed table lists and counts.
- **SC-002** — The private overlapping-request check exposes the support report on the starter. On the repair, both possible completion orders and an ordinary pair of sequential edits end with the latest accepted settings and assignments on a fresh read.
- **SC-003** — Each invalid-edit scenario produces a reason the coordinator can act on, with zero rejected edits becoming current or displacing accepted work.
- **SC-004** — From the handoff and submission, a reviewer can identify the owner of the seating state, trace one edit to its publication, and explain why the regression fails on the starter. Each of these three questions has an independently verifiable answer.

## Assumptions

- The exercise covers one wedding with a fixed guest list and fixed table identities. The coordinator edits capacities.
- A fresh read means reopening the page or using another client while the same planner is running. The source brief defines the starter's storage lifetime.
- The linked interviewer brief governs starter construction and the private acceptance procedure. The candidate's deliverable is the repaired behavior described above.
