#!/usr/bin/env bash
# Set PLAYGROUND_CLI to the absolute path of wp-playground-cli.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d)
trap 'node -e "require(\"fs\").rmSync(process.argv[1],{recursive:true})" "$out"' EXIT
cp portal-out/hugh-games.zip wordpress/{render.php,test-blueprint.json} "$out"
node --input-type=module -e 'import {cases} from "./wordpress/fixtures.js"; console.log(JSON.stringify(cases.map(c=>c.code)))' > "$out/codes.json"
"${PLAYGROUND_CLI:-wp-playground-cli}" run-blueprint --mount "$out:/out" --blueprint "$out/test-blueprint.json" --wp=6.9 --php=8.3
cat "$out/version.txt"; echo
node wordpress/check.cjs "$out"
