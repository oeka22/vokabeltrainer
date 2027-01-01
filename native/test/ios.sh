#!/usr/bin/env bash
# Startet die Testversion im iPhone-Simulator, wartet auf den Selbsttest und gibt das Ergebnis aus.
set -euo pipefail
PKG=io.github.oeka22.vokabeltrainer
ID=$(xcrun simctl list devices available -j | python3 -c 'import json,sys
d=[x for k,v in json.load(sys.stdin)["devices"].items() if "iOS" in k for x in v if x["name"].startswith("iPhone")]
print(d[-1]["udid"])')
xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" "$1"
xcrun simctl launch "$ID" "$PKG"
F="$(xcrun simctl get_app_container "$ID" "$PKG" data)/Documents/selftest.json"
for _ in $(seq 100); do [ -f "$F" ] && break; sleep 3; done
sleep 2
xcrun simctl io "$ID" screenshot "$RUNNER_TEMP/ios.png" || true
[ -f "$F" ] || { xcrun simctl spawn "$ID" log show --last 6m --predicate 'process == "App"' | tail -60; echo "::error title=iPhone-Test::Kein Ergebnis"; exit 1; }
echo "::notice title=iPhone-Test::$(cat "$F")"
grep -q '"ok":true' "$F"
