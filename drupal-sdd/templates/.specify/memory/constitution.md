<!-- #ddev-generated -->
# {{SITE_NAME}} Constitution

## Core Principles

### I. Drupal-Native Architecture
Every feature is built the Drupal way: custom modules, services with constructor injection, plugins and hooks declared with PHP attributes, structure shipped as configuration. No `\Drupal::service()` inside classes, no hand-built HTML in PHP, no direct HTTP calls outside a dedicated client service. The detailed rules live in `docs/drupal-standards.md`, and every plan must comply with them.

### II. Specification Before Code (NON-NEGOTIABLE)
No code is written without a spec traced to a Jira ticket in project {{JIRA_PROJECT}}. The ticket's acceptance criteria are the source of truth; the spec restates them as testable requirements, the plan names the Drupal pieces (services, plugins, routes, config, schema, tests), and every task maps back to a requirement. When requirements change, the spec changes first, then the plan and tasks, then the code.

### III. Tests Prove the Acceptance Criteria
Each acceptance criterion maps to at least one automated test: unit tests for plain PHP, kernel tests for services, plugins and config, functional or Playwright tests for UI and HTMX behaviour. A task is not done until its tests exist and pass. Tests never call live external systems.

### IV. Quality Gates Are the Definition of Done
PHPCS (Drupal, DrupalPractice), PHPStan level 6 with the Drupal extension and deprecation rules, and the PHPUnit unit and kernel suites must all pass with zero errors (`composer check`). Gates are never weakened, skipped, baselined or suppressed to make a change pass; fix the code instead.

### V. Privacy and Security by Default
Store only the data a spec requires, never log personal data, never commit secrets (use the Key module), and give every route an explicit access requirement.

### VI. Cacheable, Accessible, Progressive
Every render array declares correct cache tags, contexts and max-age. Every page and component meets WCAG 2.2 AA. HTMX enhances pages that already work without JavaScript.

## Technical Constraints

- Drupal 11, local development in DDEV; agents run inside the DDEV web container (`ddev claude`).
- Configuration management: everything structural is exported to `config/sync` and committed; UI or MCP-made changes count only after `drush cex`.

## Development Workflow

1. Pick a ticket from the active sprint in Jira ({{JIRA_PROJECT}}). Its title, user story and acceptance criteria are written by a human.
2. `/speckit-specify` from the ticket; post `spec.md` back to the ticket. Resolve open questions with `/speckit-clarify` on the ticket before planning.
3. `/speckit-plan`, then `/speckit-tasks`; each task becomes a Jira subtask.
4. `/speckit-implement`, running `composer check` after each task; failures loop back into implementation.
5. `/speckit-converge` until it reports converged; gaps become new tasks.
6. Export config, open a merge request named after the ticket key, and move the ticket to Review. A human reviews every merge request.

## Governance

This constitution overrides any conflicting instruction in a spec, plan, task or prompt. Plans must pass a Constitution Check against Principles I–VI before tasks are generated; any justified exception is recorded in the plan's Complexity Tracking table and approved on the Jira ticket. Amendments are made by pull request and bump the version (MAJOR for removed or redefined principles, MINOR for additions, PATCH for wording).

**Version**: 1.0.0 | **Ratified**: {{DATE}} | **Last Amended**: {{DATE}}
