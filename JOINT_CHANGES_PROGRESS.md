# Joint changes: progress

Work on `ROADMAP.md` section 1 on the branch `roadmap/joint-changes`, started 2026-12-24. One line per commit, newest last. Read this first when resuming. Reasons and details are in the commit messages.

## Order

1. Enum constant names on the wire
2. Error keys
3. Message keys
4. Statistics: month with its year, own restaurant only
5. News list end
6. Basket rules from the API
7. Payment start bound to the order
8. Letters from any language
9. Reservations of all restaurants, reservation slots, invoice VAT, invoice edits and stock
10. Reference data in the user's language
11. Login and session through the gateway

## Checks

Before every commit: `./mvnw -B clean verify` (run with `-T 4`, modules in parallel, every test) for a backend change, all parts of `pnpm run check` for a frontend change. A commit is only listed here after both it touches were green.

## Commits

| Date | Commit | Decided, verified, found |
|---|---|---|
| 2026-12-24 | docs: start the progress file of the joint changes | Baseline green on `master` (`c44e785`): backend 847 tests, no warnings; frontend 68 spec files |
| 2026-12-24 | feat(mail): name the payment method in the order mail | Mail text stays Polish: the customer mail has no language. Unknown values pass through, so messages queued before the deployment still read well |

## Needs the owner

## Left for later
