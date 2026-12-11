#!/usr/bin/env bash
# Mirror the working tree to the build VPS (Acton has no Windows build) and run a command there.
# usage: tools/sync.sh [acton args...]   e.g. tools/sync.sh build ; tools/sync.sh test --filter swap
set -e
HOST=root@85.209.129.34
DIR=/opt/teledex
cd "$(dirname "$0")/.."
tar --exclude=.git --exclude=build --exclude=.acton --exclude=gen -cf - . | ssh $HOST "mkdir -p $DIR && cd $DIR && find . -path ./.git -prune -o -path ./.acton -prune -o -path ./build -prune -o -path ./gen -prune -o -type f -print0 | xargs -0 rm -f; tar xf -"
if [ $# -gt 0 ]; then
  ssh $HOST "export PATH=\$HOME/.acton/bin:\$PATH; cd $DIR && acton $*"
fi
