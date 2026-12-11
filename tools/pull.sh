#!/usr/bin/env bash
# Pull files changed on the VPS (fmt/--fix/wrappers) back into the local tree
set -e
cd "$(dirname "$0")/.."
ssh root@85.209.129.34 "cd /opt/teledex && tar cf - contracts tests scripts wrappers Acton.toml 2>/dev/null" | tar xf -
