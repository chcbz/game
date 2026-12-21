#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ../portal-out
# Fresh archive in a private staging directory, never update a previous ZIP.
stage=$(mktemp -d ../portal-out/wordpress.XXXXXX)
zip -qX "$stage/hugh-games.zip" hugh-games/{hugh-games.php,play.js,readme.txt}
mv "$stage/hugh-games.zip" ../portal-out/
rmdir "$stage"
unzip -t ../portal-out/hugh-games.zip
