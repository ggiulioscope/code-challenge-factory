# Feature Specification: Casino Darts Interview Exercise

**Feature Branch**: `challenge/casino-darts`

**Created**: 2026-11-26

**Status**: Draft

**Input**: [Casino darts simulator — interviewer and starter-author brief](../../options/casino-darts.md)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run the exercise and observe the support report (Priority: P1)

A game designer opens the local simulator, chooses a round count, optionally checks **Manipulate**, and presses **Run**. The designer can follow each player's credits from the first throw to the final balance. The interviewer needs a working starter in which the default game succeeds and the reported discrepancy can be observed.

**Why this priority**: The contrast between the working demo and the reported balance gives the candidate a concrete problem to investigate.

**Independent Test**: Open a fresh starter, check **Manipulate**, run the default game, then change the count to three and run it again.

**Acceptance Scenarios**:

1. **Given** two players with 100 credits each, **when** the operator runs ten manipulated rounds, **then** each player loses ten stakes of 10. The screen shows both players at zero after round ten and in the summary.
2. **Given** the same starter, **when** the operator runs three manipulated rounds, **then** both players start again at 100, lose all three rounds, and finish with the one credit described in the support report. The round history accounts for the displayed balance.
3. **Given** a round count outside the allowed range or a count that is not a whole number, **when** the operator presses **Run**, **then** the client displays the simulator's validation error and the attempted run records zero rounds.

### User Story 2 - Repair the wager and account for every credit (Priority: P2)

A candidate uses the support report and the game rules to locate the first incorrect transaction, refactor the backend, and demonstrate the repair through the existing client. Another engineer can follow how a player's stake was determined and how the actual settlement changed the balance.

**Why this priority**: A final total alone cannot show whether the game charged or paid the correct stake.

**Independent Test**: Use known throws and unequal opening balances. Calculate each player's expected stakes from the opening balance, then compare each settlement and the summary with that calculation.

**Acceptance Scenarios**:

1. **Given** 100 opening credits and three rounds in the repaired game, **when** the house wins all three, **then** the player's recorded stakes are 33, 33 and 34. The last loss spends the remaining 34 credits.
2. **Given** players with different opening balances, **when** the house wins every round, **then** each player's own scheduled stakes add up to their opening credits and each final recorded loss brings that player to zero.
3. **Given** an ordinary game with known throws, **when** a player beats, ties or falls below the house score, **then** a higher score earns the scheduled stake and either other result costs that stake. An earlier win leaves the later stake schedule intact, and a final-round win pays the full final stake.
4. **Given** the candidate's regression test, **when** applied to the starter and the repair using identical inputs, **then** it identifies the first incorrect settlement in the starter and passes on the repair. The existing client can run the same games and display the returned scores, stakes and balances.

### User Story 3 - Hand off and assess the challenge (Priority: P3)

An interviewer gives the candidate a runnable starter, passing smoke tests, and a short brief with the business case, support report, rules, and assignment. The interviewer reviews the candidate's design and debugging evidence separately.

**Why this priority**: The interviewer needs to distinguish an understandable design from a correct fix and to assess both consistently across submissions.

**Independent Test**: Inspect the candidate handoff on its own, then use the private acceptance checks and the candidate's explanation to assess a submission.

**Acceptance Scenarios**:

1. **Given** the candidate handoff, **when** the candidate runs the starter and its smoke tests locally, **then** the default game works and the checks for divisible stakes and ordinary score comparisons pass. The private generation notes, diagnosis, and diagnostic fixtures remain in the interviewer's copy.
2. **Given** a submission, **when** the interviewer assesses architecture, **then** they can trace run configuration, stake ownership and settlement using the candidate's model and explanation. **When** they assess debugging, **then** they can check the first incorrect transaction, different opening balances and ordinary wins independently of the architecture assessment.

### Edge Cases

- One round stakes the player's entire opening balance. At the maximum allowed count, the player with the smallest opening balance stakes one credit per round.
- With opening balances of 5 and 8, five rounds are allowed and six are rejected. Missing, nonnumeric, fractional, zero and negative counts produce a validation error before play.
- Scores of 1 and 20 are valid. A tie at either endpoint is a house win.
- Players in the same ordinary round can have different outcomes against the same house throw. Starting a second run restores each player's own opening balance regardless of the previous result.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** The local starter MUST offer two consistently identifiable players with 100 fictional whole credits each, a default count of ten rounds, a **Manipulate** control and a **Run** action. The interviewer MUST be able to supply different opening balances for checks.
- **FR-002** Each run MUST start fresh and accept only a positive whole round count at most equal to the smallest opening balance. An invalid request MUST yield a visible validation error before any round is recorded.
- **FR-003** The game MUST plan each player's automatic stakes once per run. Whole-number division of that player's opening balance by the round count gives the stake for each round before the last. The last stake includes the entire remainder. Outcomes MUST leave the schedule intact.
- **FR-004** Each round MUST have one shared house throw and one throw per player, each scoring 1 through 20 inclusive. Ordinary play MUST use random throws. Manipulated play MUST generate scores that give the house a win against every player. The interviewer MUST be able to repeat ordinary outcomes with known throws.
- **FR-005** Under the game contract, each settlement MUST add the scheduled stake to the previous balance for a higher player score and subtract it for a lower or equal score. Both modes MUST use this rule.
- **FR-006** The simulator MUST supply the ordered round history, including the house score and each player's score, actual stake, outcome and resulting balance, followed by final player balances. The client MUST display the supplied numbers verbatim. Every final balance MUST equal the player's last recorded balance.
- **FR-007** The delivered starter MUST contain the single intentional settlement defect specified in the private brief, reproduce the support report and pass smoke checks for divisible stakes and ordinary score comparisons. FR-005 describes the result required of the candidate's repair. The starter-author constraints and private acceptance checks are recorded in the [interviewer source](../../options/casino-darts.md).
- **FR-008** The candidate assignment MUST require a backend refactor, a repair, a repeatable regression test, and an explanation of what owns each stake and how the history accounts for the final balance. The existing web client and its HTTP contract for loading the game, submitting runs, receiving results and reporting errors MUST be preserved.
- **FR-009** Candidate-facing materials MUST include the business case, support report, contract and assignment. Generation notes and private reproduction checks MUST stay with the interviewer. Architecture and debugging MUST receive independent assessments. File count and visual polish carry no weight.

### Key Entities

- **Player** — A stable participant with an opening balance in whole fictional credits.
- **Run** — One game with a round count, a manipulation setting and a fresh starting balance for each player.
- **Stake schedule** — The amount a particular player is due to wager in each round of one run.
- **Round** — One shared house score and one scored throw per player at the same position in the run.
- **Settlement** — One player's actual wager, outcome and resulting balance in a round. The ordered settlements explain the player's final balance.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** An interviewer can reproduce both observations from the support report in two consecutive starter runs with the same players. Ten manipulated rounds leave zero credits each and three leave one each.
- **SC-002** Across all four private acceptance cases, the repaired game matches every specified stake, round balance and final balance. A reviewer can recompute every player's summary from the opening balance and recorded wins and losses with zero unexplained credits.
- **SC-003** Every invalid round-count case listed under Edge Cases produces a visible error and zero recorded rounds. Both boundary counts produce exactly the requested number of rounds.
- **SC-004** A reviewer can use the submission to identify who owns a stake and trace one wager through settlement. Separately, the reviewer can rerun the candidate's test and identify the first divergent player, round and amount in the starter.

## Assumptions

- This specification is for the interviewer preparing and assessing the exercise. The candidate receives the starter and candidate brief. The linked source governs the exact local packaging, interface and private fixtures used during planning.
- Opening balances supplied for a valid game are positive whole credits. Alternate balances and known throws are interviewer test inputs. The operator chooses only the round count and manipulation setting.
