# Reproduce the spend report Finance actually signed

## Candidate brief

Finance closes a month and signs the supplier spend report. Purchasing can later correct invoices dated in that month. Finance needs both the originally signed total and a corrected total. Teams currently query the same mutable invoice rows.

### Starter supplied by the interviewer

A tiny local reporting function and fixtures containing an invoice for 100, a month close, and a subsequent correction to 80. All code and data are fictional and run locally.

### What to submit in 60 minutes

Decide what close freezes and who can publish a correction. Change one reporting path so a reviewer can obtain both 100 as signed and 80 as corrected. Add a test using the fixture. Describe how you would introduce the design for months that closed before historical data was retained. Open a PR with the small working change and a short design note covering your decision, a credible alternative, and the condition that would make you reconsider. Budget roughly 10 minutes to read, 25 to design, 20 to demonstrate the decision, and 5 to finish the PR.

### Out of scope

Skip accounting integrations, a general event platform, tax rules, and a reporting UI. The example has one supplier and currency.

## Interviewer only

### Plausible designs and tradeoffs

A frozen report snapshot is straightforward to retrieve and captures exactly what was shown, but may omit detail needed for later analysis. Immutable invoice revisions with a close cutoff support richer reconstruction, but replay must also account for changes to reporting logic.

### What to look for

Ask whether rerunning last year's report after a rounding-rule change still reproduces the signed number. Look for clarity on stored evidence and on historical periods whose original totals cannot be reconstructed.

## Reference snippets

The snapshot approach stores the amount Finance saw in integer minor units. The primary key permits one signed snapshot per month in this single-supplier, single-currency fixture. Only Finance's close operation inserts snapshots, while Purchasing corrects the invoice rows.

```sql
CREATE TABLE signed_spend (
  month TEXT PRIMARY KEY,
  total_minor INTEGER NOT NULL
);

-- Finance closes the month. A second close for the same month fails.
INSERT INTO signed_spend (month, total_minor)
SELECT :month, COALESCE(SUM(amount_minor), 0)
FROM invoices WHERE invoice_month = :month;

-- Read both totals after Purchasing corrects an invoice.
SELECT signed.total_minor AS signed_minor,
       (SELECT COALESCE(SUM(amount_minor), 0)
        FROM invoices WHERE invoice_month = signed.month) AS corrected_minor
FROM signed_spend AS signed WHERE signed.month = :month;
```

With a single invoice corrected from 100 to 80 minor units after close, the query returns `(100, 80)`. A month without a retained snapshot returns no signed row. A historical import needs evidence of the signed amount.

With immutable revisions, Finance can instead record a close sequence and a report-rule version. This query is the original single-currency sum rule. A correction appends a full replacement revision with a later sequence. Bind the close sequence for the signed view or the latest sequence for the corrected view.

```sql
WITH ranked AS (
  SELECT invoice_month, amount_minor,
         ROW_NUMBER() OVER (PARTITION BY invoice_id ORDER BY revision_seq DESC) AS position
  FROM invoice_revisions WHERE revision_seq <= :as_of
)
SELECT COALESCE(SUM(amount_minor), 0) FROM ranked
WHERE position = 1 AND invoice_month = :month;
```
