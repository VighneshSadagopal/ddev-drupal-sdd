<!-- #ddev-generated -->
---
name: drupal-standards
description: Drupal 11 coding rules for {{SITE_NAME}}. Use when writing, planning or reviewing any PHP, YAML, Twig or config in web/modules/custom or web/themes/custom, or when asked whether code follows Drupal conventions.
---

# Drupal standards

1. Read `docs/drupal-standards.md` in full before writing or reviewing code. It is the single source; do not rely on memory of "typical" Drupal.
2. Check the change against each section: architecture, configuration, render and caching, HTMX, security and privacy, testing, accessibility, and any project-specific rules at the end.
3. Before calling work done, run `composer check` and fix every PHPCS, PHPStan and PHPUnit failure in the code itself.
4. If structure changed, run `drush cex` and include `config/sync` in the commit.

Blocking problems in review: `\Drupal::service()` in a class, a route with no access requirement, a render array with no cache metadata, SQL built from user input, personal data written to logs, or a weakened gate.
