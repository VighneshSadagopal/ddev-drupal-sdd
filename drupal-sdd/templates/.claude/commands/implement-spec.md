<!-- #ddev-generated -->
---
description: Build one Jira ticket end to end with spec-driven development (ticket → spec → plan → tasks → implement → gates → converge), syncing everything back to Jira.
argument-hint: {{JIRA_PROJECT}}-<n>
---

Implement Jira ticket **$ARGUMENTS** in this Drupal project using spec-driven development.

Read `AGENTS.md`, `docs/drupal-standards.md` and `.specify/memory/constitution.md` first. Jira site: `{{JIRA_SITE}}`, project {{JIRA_PROJECT}}. Use the Atlassian MCP for every Jira step. You run inside the DDEV web container: call `composer`, `drush` and `vendor/bin/*` directly (no `ddev` prefix).

1. **Read the ticket.** Fetch $ARGUMENTS with its summary, description, acceptance criteria, labels, sprint, parent epic and links. Stop and say so if it has no acceptance criteria.
2. **Specify.** Run `/speckit-specify` with the ticket's user story and acceptance criteria verbatim, plus "Jira: $ARGUMENTS". Name the feature after the ticket (e.g. `kan-30-slot-picker`).
3. **Clarify.** If the spec has `[NEEDS CLARIFICATION]` items, run `/speckit-clarify`, post the questions as one comment on $ARGUMENTS, and stop until they are answered there. Do not guess.
4. **Post the spec.** Add a comment to $ARGUMENTS headed "Spec (SDD pipeline)" with the spec's requirements and success criteria, and the path to `spec.md`.
5. **Plan.** Run `/speckit-plan`. The plan must name the Drupal pieces (module, services, plugins, routes, config and schema, cache metadata, tests) and pass the Constitution Check. Comment the plan summary on the ticket.
6. **Tasks.** Run `/speckit-tasks`, then `/speckit-analyze`; fix any inconsistency at its source. Create one Jira subtask under $ARGUMENTS per task, titled with the task ID (T001 …) and description.
7. **Implement.** Move $ARGUMENTS to In Progress. Run `/speckit-implement` task by task. After each task run `composer check`; on failure fix and re-run before moving on. Transition each subtask to Done as its task completes.
8. **Converge.** Run `/speckit-converge`; implement any tasks it appends (creating their subtasks) until it reports converged.
9. **Finish.** If structure changed, run `drush cex`. Commit on a branch `$ARGUMENTS-<slug>` with messages starting `$ARGUMENTS:`. Comment a summary on the ticket (what was built, tests added, gate results) and move it to Review. A human reviews and merges.

If the arguments say to stop after a step (for example "stop after step 6"), stop there and report.

Never weaken a gate, skip a test, or write code before steps 2–6 are done.
