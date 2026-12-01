<!-- #ddev-generated -->
# Drupal standards for {{SITE_NAME}}

The single source of the Drupal rules every agent and every human follows on this project. The Spec Kit constitution, the BMad agent overrides and `AGENTS.md` all point here instead of repeating them. Add project-specific rules at the end.

## Architecture

- Put custom code in modules under `web/modules/custom`; share common services through one base module rather than copying code.
- Inject dependencies through the constructor (`ContainerInjectionInterface` or `ContainerFactoryPluginInterface` plus `create()`); never call `\Drupal::service()` or `\Drupal::` helpers inside a class. Procedural `.module` / `.install` code is the only exception.
- Define services in `<module>.services.yml` with explicit arguments; type-hint interfaces, not concrete classes.
- Implement hooks as OOP `#[Hook]` methods in `src/Hook/` classes, not `function mymodule_hook()` in `.module`, unless a hook is not yet supported as an attribute.
- Use PHP attributes for plugins (`#[Block]`, `#[FieldFormatter]` …), not annotations.
- Talk to each external system through one dedicated client service; nothing else calls Guzzle directly.
- Keep business rules in plain PHP services or value objects so they can be unit-tested without a Drupal bootstrap.

## Configuration

- Ship structure (content types, fields, vocabularies, views, roles, workflows) as config in `config/sync`, exported with `drush cex`; never rely on manual UI changes.
- Every custom config object has a schema in `config/schema/<module>.schema.yml`.
- Module default config goes in `config/install`; optional integrations in `config/optional`.
- Changes made through the UI or an MCP tool are not done until `drush cex` has run and the YAML is committed.

## Render and caching

- Every render array carries correct cacheability: cache tags for the entities it shows, contexts for what varies it, and `max-age` for time-based data.
- Use `CacheableMetadata` / `addCacheableDependency()` rather than `max-age` 0; never disable caching to make a test pass.
- Data from external APIs is cached with an explicit max-age.
- Markup lives in Twig templates or single-directory components (SDC) in `web/themes/custom`; PHP never builds HTML strings.

## HTMX

- HTMX responses are Drupal routes that return a render array for the fragment only; they carry the same cacheability as the full page.
- Every HTMX-driven feature works without JavaScript (plain links or form submits as the fallback).
- Announce swapped content through an ARIA live region; keep focus where the user left it.

## Security and privacy

- Escape output by default (Twig autoescape); never concatenate user input into SQL — use the entity query or database API with placeholders.
- Every route declares `_permission`, `_access` or a custom access check; no route is open by omission.
- Read credentials from the Key module; never commit secrets or put them in config.
- Store only the personal data the spec requires; never write personal data to logs.

## Testing

- Each acceptance criterion maps to at least one test: unit for plain PHP, kernel for services/plugins/config, functional or Playwright for UI and HTMX behaviour.
- Kernel tests list every module they need in `$modules`; tests use mocks for external APIs, never live systems.
- Name tests after the behaviour they check.

## Quality gates (all must pass before a merge request)

- `composer phpcs` — Drupal and DrupalPractice, zero errors and warnings.
- `composer phpstan` — level 6 with phpstan-drupal and deprecation rules, zero errors; no new baseline entries.
- `composer test:unit` and `composer test:kernel` — green.
- `composer check` runs all four (`ddev check` from the host).

## Accessibility and front end

- WCAG 2.2 AA: real `<button>`/`<a>`, labelled form fields, visible focus, 4.5:1 text contrast, keyboard-only flows.
- Use design tokens as CSS custom properties; no hard-coded colours in components.

## Project-specific rules

<!-- Add rules that only apply to {{SITE_NAME}} here (privacy constraints, external systems, editorial workflow). -->
