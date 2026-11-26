# Wedding seat planner

Run `node server.js` with Node.js 24 and open the local URL it prints. Run `node --test` in this directory for the seating checks. The hall stays saved across page reloads while the server is running.

1. Enter the counts for family, school friends, and work friends. The generator has 480 distinct names. **Generate guests** replaces the list, creates new pair scores, and puts everyone in **Unseated**.
2. **Organize** keeps locked seats and fills the remaining places with the highest-ranked guests, up to 30 seated. Each guest’s rank uses their average affinity with everyone else on the generated list, including unseated guests. Ties follow the original guest-list order. Each unseated guest shows their average. Among the selected guests, Organize fills tables in order and favors arrangements with stronger weakest pairs.
3. Drag a guest or use the destination menu and **Move**. Manually seating a guest locks that chair, marked 🔒. You can also select an automatically seated guest and choose **Lock this seat**. A manual move to another table transfers the lock. Moving someone to **Unseated** releases their lock and returns them to the ranking on the next Organize. To move someone into a full table, free a seat first.
4. Each table with at least two guests automatically highlights its weakest pair. Hover, focus, or tap a guest to see their affinity with each tablemate.
5. **Clear seating** moves everyone to **Unseated** and releases all seat locks. The same guests and affinity scores are ready for another arrangement.

The hall report names the weakest pair at every occupied table with at least two guests. Green starts at 0.70, yellow starts at 0.40, and anything lower is red. An empty table or a lone guest has no pair to rate. Scores are assigned once per generated list. Most members of a group get along better with one another, while some guests have stronger ties to a different group.
