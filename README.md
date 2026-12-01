# ddev-drupal-sdd

A DDEV add-on that turns any Drupal project into a **spec-driven development (SDD)** workspace: Claude Code, GitHub Spec Kit and the BMad Method run inside the DDEV web container, wired to Jira through the Atlassian Rovo MCP server, with Drupal-aware rules and a one-command ticket-to-code loop.

Built for the DrupalAsia Connect India 2027 session *Blueprint Before Code: Spec-Driven Development in Drupal*.

## What you get

| Piece | What it does |
| --- | --- |
| `ddev claude` | Claude Code inside the web container, at the project root, with `drush`, `composer` and `specify` on the PATH |
| `ddev sdd init` | Installs Spec Kit + BMad into the project and writes the Drupal SDD files (below) |
| `ddev sdd run KAN-12` | Runs `/implement-spec KAN-12` headlessly: ticket → spec → plan → tasks → implement → gates → converge, synced to Jira |
| `ddev sdd mcp` | Adds the Atlassian Rovo MCP server for Claude Code (OAuth or API token) |
| `ddev sdd doctor` | Versions, sign-in state, MCP servers, missing project files |
| `ddev check` | Quality gates: PHPCS (Drupal, DrupalPractice), PHPStan level 6, PHPUnit unit + kernel |

Files `ddev sdd init` writes into your project (existing files are kept unless you pass `--force`):

- `AGENTS.md` (+ `CLAUDE.md` symlink) — rules for every coding agent, in BMad's managed `bmad:context` block
- `docs/drupal-standards.md` — the single source of Drupal rules (DI, `#[Hook]`, cache metadata, access, testing)
- `.specify/memory/constitution.md` — Spec Kit constitution for Drupal
- `_bmad/custom/*.toml` — makes BMad's architect, dev and code-review agents Drupal-aware
- `.claude/commands/implement-spec.md` — the `/implement-spec <KEY-n>` command
- `.claude/skills/drupal-standards/` and `.claude/settings.json` (allow-list for gates, drush, git; denies `git push`)
- With `--with-gates`: `phpstan.neon`, `phpcs.xml.dist`, `phpunit.xml.dist`, `.github/workflows/ci.yml`, the dev packages and `composer check`

Pinned versions (edit `.ddev/web-build/Dockerfile.drupal-sdd` to change): Claude Code 2.1.333, BMad 6.12.4, Spec Kit 1.4.5.

## Install

```bash
ddev add-on get VighneshSadagopal/ddev-drupal-sdd
ddev restart
```

## First-time setup (once per machine)

Your Claude and Atlassian logins live in the Docker volume `ddev-claude-config`, shared by every DDEV project, so you sign in once.

```bash
ddev claude            # sign in to Claude, then /exit
ddev sdd mcp           # add the Atlassian MCP; then in 'ddev claude' run /mcp → atlassian → authenticate
```

If the OAuth browser callback can't reach the container, use an Atlassian API token instead (your Atlassian admin must allow API-token auth for the MCP server):

```bash
export ATLASSIAN_EMAIL=you@example.com ATLASSIAN_API_TOKEN=...   # on the host
ddev restart && ddev sdd mcp --token
```

Non-interactive Claude auth also works: export `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` on the host before `ddev restart`.

## Per project

```bash
ddev sdd init --jira-site acme.atlassian.net --jira-project KAN --name "CityCare Hospital" --with-gates
git add -A && git commit -m "Add spec-driven development devkit"
ddev sdd run KAN-12              # whole loop
ddev sdd run KAN-12 --plan-only  # stop after tasks/subtasks, review, then run again
```

Logs of headless runs go to `_bmad-output/sdd-runs/`. `ddev sdd run` uses Claude Code's `acceptEdits` permission mode plus the allow-list in `.claude/settings.json`; set `SDD_PERMISSION_MODE` on the host to change it. The agent never pushes: a human reviews and merges.

## Remove

```bash
ddev add-on remove drupal-sdd
docker volume rm ddev-claude-config   # only if no other project uses it
```

## Roadmap

- A Drupal admin UI (module) that lists sprint tickets from Jira and starts `ddev sdd run` jobs, streaming spec, tasks and gate results.
- BMad 7 / Toolsmith support.

## License

Apache-2.0
