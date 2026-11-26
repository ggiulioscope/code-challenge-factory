# Wedding seat planner

A wedding coordinator has six tables with five chairs each and can have more guests than seats. They use the planner to choose whom to seat, keep specific guests in chairs they picked by hand, and spot pairs who may be uncomfortable sitting together. Each pair has an affinity score from 0 to 1. The score is the same in both directions, and higher values mean the two guests get along better.

## Report from the coordinator

> “I generated three family guests and moved them one at a time to Table 1. Then I moved the first person I’d seated back to Unseated. I could still see two people at the table, and hovering over one showed their score with the other. But the hall report said ‘One guest seated’. Refreshing the page showed the same thing.”

With two people at the table, the coordinator expects the report to name both guests, show their shared score, and color the table according to that score.

## Your assignment

1. **Refactor the backend.** Make it easy for another engineer to trace a seating change from the HTTP request through the saved hall to the report. Choose a structure that makes ownership of seating state and seating rules clear. Preserve the browser UI, the HTTP contract, and the planner behavior described below.
2. **Fix the reported bug.** Reproduce the coordinator’s sequence and correct the backend so the report agrees with the seating after the move and after a reload. Add a repeatable regression test that fails on the starter and passes with your fix.

In your handoff, briefly explain where seating state lives after your refactor, what caused the incorrect report, and how to run your regression test.

## Submission and design choices

Write the Node.js backend in TypeScript and submit your solution as a pull request (PR). You’re welcome to use any backend framework and add a database if the design calls for one.

Organize the refactor so another engineer can follow it. A monorepo is an option. You’re encouraged to improve the unit tests, add integration or end-to-end tests, document the app, or extend it with features that fit the existing contract. Choose what helps your solution.

## Run locally

Use Node.js 24. From this directory, run `node server.js` and open the local URL it prints. Run `node --test` for the existing checks. The server keeps the hall in memory across page reloads. Restarting the server starts a fresh hall.

## How the planner works

1. Enter the counts for family, school friends, and work friends. The generator has 480 distinct names. **Generate guests** replaces the list, creates new pair scores, and puts everyone in **Unseated**.
2. **Organize** keeps locked seats and fills the remaining places with the highest-ranked guests, up to 30 seated. Each guest’s rank uses their average affinity with everyone else on the generated list, including unseated guests. Ties follow the original guest-list order. Each unseated guest shows their average. Among the selected guests, Organize fills tables in order and favors arrangements with stronger weakest pairs.
3. Drag a guest or use the destination menu and **Move**. Manually seating a guest locks that chair, marked 🔒. You can also select an automatically seated guest and choose **Lock this seat**. A manual move to another table transfers the lock. Moving someone to **Unseated** releases their lock and returns them to the ranking on the next Organize. To move someone into a full table, free a seat first.
4. Each table with at least two guests automatically highlights its weakest pair. Hover, focus, or tap a guest to see their affinity with each tablemate.
5. **Clear seating** moves everyone to **Unseated** and releases all seat locks. The same guests and affinity scores are ready for another arrangement.

The hall report names the weakest pair at every occupied table with at least two guests. Green starts at 0.70, yellow starts at 0.40, and anything lower is red. An empty table or a lone guest has no pair to rate. Scores are assigned once per generated list. Most members of a group get along better with one another, while some guests have stronger ties to a different group.
