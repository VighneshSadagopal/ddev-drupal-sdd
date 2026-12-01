<!-- #ddev-generated -->
# AGENTS.md

Instructions for every coding agent working in this repository (Claude Code, Codex, Cursor, Copilot). `CLAUDE.md` is a symlink to this file.

<!-- bmad:context -->
<!-- Verified {{DATE}}. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## {{SITE_NAME}}

Drupal site built spec-first: every change starts from a Jira ticket in project {{JIRA_PROJECT}} and goes through Spec Kit (`specs/`) and the BMad agents (`_bmad/`). Drupal rules live in `docs/drupal-standards.md`; the workflow in `docs/sdd-workflow.md`.

## Policy

- Never write code without a ticket key ({{JIRA_PROJECT}}-n) and a spec in `specs/`; start with `/implement-spec {{JIRA_PROJECT}}-n`.
- Never weaken a quality gate (baseline entries, `phpcs:ignore`, skipped tests); fix the code instead.
- Never store data the spec doesn't require, and never log personal data.
- Never commit secrets; read credentials through the Key module.

## Where things are

- Custom modules: `web/modules/custom`. Custom theme: `web/themes/custom`.
- Config: `config/sync` (export with `drush cex`). Specs, plans, tasks: `specs/<nnn-feature>/`.
- Before writing Drupal code, read `docs/drupal-standards.md`.
- Ticket backlog and acceptance criteria: Jira project {{JIRA_PROJECT}} on {{JIRA_SITE}} (Atlassian MCP).

## Running and verifying

- Agents run inside the DDEV web container (`ddev claude`), so call tools directly: `composer check`, `drush cex`, `drush cr`. From the host, prefix with `ddev` (`ddev check`, `ddev drush cex`).
- `composer check` runs PHPCS, PHPStan, PHPUnit unit and kernel; run it after every task. CI runs the same set on every pull request.

## Conventions that differ from defaults

- Hooks are `#[Hook]` methods in `src/Hook/`, not functions in `.module`.
- Plugins use PHP attributes, not annotations.
- UI or MCP changes to structure count only after `drush cex` and a commit of `config/sync`.

## Known pitfalls

- Agents reach for `\Drupal::service()` inside classes; inject through `create()` instead.
- Render arrays without cache tags look fine locally and go stale in production; add tags, contexts and max-age every time.

<!-- /bmad:context -->

## Spec-driven commands

| Command | What it does |
| --- | --- |
| `/implement-spec {{JIRA_PROJECT}}-n` (or `ddev sdd run {{JIRA_PROJECT}}-n`) | Full loop for one Jira ticket: read ticket → specify → clarify → plan → tasks → implement → check → converge, syncing to Jira |
| `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-converge` | Individual Spec Kit steps |
| `bmad-agent-architect`, `bmad-agent-dev`, `bmad-code-review` | BMad agents with Drupal overrides (`_bmad/custom/`) |
