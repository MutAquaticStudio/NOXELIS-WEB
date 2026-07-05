#!/bin/sh
# Dev-server launcher for Claude preview: nvm's node isn't on the
# default PATH of spawned processes, so resolve it explicitly.
export PATH="/Users/nox/.nvm/versions/node/v24.18.0/bin:$PATH"
cd "$(dirname "$0")/.." || exit 1
exec npm run dev
