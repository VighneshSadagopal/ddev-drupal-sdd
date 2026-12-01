<!-- #ddev-generated -->
# Spec-driven workflow

How a Jira ticket becomes merged Drupal code on {{SITE_NAME}}. One command runs the whole loop: `/implement-spec {{JIRA_PROJECT}}-n` inside `ddev claude`, or `ddev sdd run {{JIRA_PROJECT}}-n` from the host.

| Step | Tool | Lands in | Synced to Jira |
| --- | --- | --- | --- |
| 1. Ticket ready | Human | Jira: title, user story, acceptance criteria, sprint | — |
| 2. Specify | `/speckit-specify` | `specs/<nnn-feature>/spec.md` | Comment on the ticket |
| 3. Clarify | `/speckit-clarify` | `spec.md` clarifications | Questions as a comment; answers on the ticket |
| 4. Plan | `/speckit-plan` (+ BMad architect for bigger features) | `plan.md`, `data-model.md`, `contracts/` | Plan summary comment |
| 5. Tasks | `/speckit-tasks`, `/speckit-analyze` | `tasks.md` | One subtask per task |
| 6. Implement | `/speckit-implement` (BMad dev agent rules) | Code in `web/modules/custom` | Ticket In Progress; subtasks to Done |
| 7. Gates | `composer check` after every task | — | Results in the final comment |
| 8. Converge | `/speckit-converge` | New tasks if gaps | New subtasks |
| 9. Review | Merge request, human review, `bmad-code-review` | Branch `{{JIRA_PROJECT}}-n-<slug>` | Ticket to Review |

## The layers

- **Runtime:** the `drupal-sdd` DDEV add-on puts Claude Code, Spec Kit and BMad in the web container, with one shared Claude/Atlassian login across projects.
- **Requirements:** Jira project {{JIRA_PROJECT}}. Humans own titles, stories and acceptance criteria.
- **Rules:** `docs/drupal-standards.md`, `.specify/memory/constitution.md`, `AGENTS.md`.
- **Agents:** Spec Kit skills in `.claude/skills/speckit-*`; BMad agents in `.claude/skills/bmad-*`, made Drupal-aware by `_bmad/custom/`.
- **Gates:** PHPCS, PHPStan level 6, PHPUnit — `composer check` locally and in CI.
