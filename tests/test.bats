#!/usr/bin/env bats

# Run locally from the add-on root:
#   bats ./tests/test.bats --filter-tags '!release'

setup() {
  set -eu -o pipefail
  export GITHUB_REPO=VighneshSadagopal/ddev-drupal-sdd
  export DIR="$(cd "$(dirname "$BATS_TEST_FILENAME")/.." >/dev/null 2>&1 && pwd)"
  export PROJNAME="test-drupal-sdd"
  export TESTDIR="$(mktemp -d)"
  export DDEV_NONINTERACTIVE=true
  export DDEV_NO_INSTRUMENTATION=true
  ddev delete -Oy "${PROJNAME}" >/dev/null 2>&1 || true
  cd "${TESTDIR}"
  ddev config --project-name="${PROJNAME}" --project-type=drupal11 --docroot=web --php-version=8.3
  ddev start -y >/dev/null
}

health_checks() {
  ddev exec claude --version
  ddev exec specify --help >/dev/null
  ddev exec npm ls -g bmad-method --depth=0
  ddev exec 'test -w "$CLAUDE_CONFIG_DIR"'
  ddev sdd --help
  ddev sdd doctor
  ddev sdd ui | grep -q ':9887/?token='
  [ "$(ddev exec curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3456/)" = "401" ]

  git init -q
  ddev sdd init --jira-site example.atlassian.net --jira-project KAN --name "Test Site"
  [ -f AGENTS.md ]
  [ -L CLAUDE.md ]
  [ -f .claude/commands/implement-spec.md ]
  [ -f _bmad/custom/bmad-agent-dev.toml ]
  grep -q "Test Site Constitution" .specify/memory/constitution.md
  grep -q "example.atlassian.net" .claude/commands/implement-spec.md
  ! grep -rq "ddev-generated" AGENTS.md docs .claude/commands .specify/memory _bmad/custom
  run ddev sdd run kan-1
  [ "$status" -ne 0 ]
}

teardown() {
  set -eu -o pipefail
  cd "${TESTDIR}" || exit 1
  ddev delete -Oy "${PROJNAME}" >/dev/null 2>&1
  [ "${TESTDIR}" != "" ] && rm -rf "${TESTDIR}"
}

@test "install from directory" {
  set -eu -o pipefail
  echo "# ddev add-on get ${DIR} with project ${PROJNAME} in $(pwd)" >&3
  ddev add-on get "${DIR}"
  ddev restart -y >/dev/null
  health_checks
}

# bats test_tags=release
@test "install from release" {
  set -eu -o pipefail
  echo "# ddev add-on get ${GITHUB_REPO} with project ${PROJNAME} in $(pwd)" >&3
  ddev add-on get "${GITHUB_REPO}"
  ddev restart -y >/dev/null
  health_checks
}
