#!/usr/bin/env bash
#ddev-generated
# The shared Claude config volume starts root-owned; give it to the web user.
if [ -d /mnt/claude-config ] && [ ! -w /mnt/claude-config ]; then
  sudo chown -R "$(id -u):$(id -g)" /mnt/claude-config 2>/dev/null || true
fi
