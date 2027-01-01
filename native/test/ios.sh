#!/usr/bin/env bash
# Startet die Testversion in zwei iPhone-Simulatoren (übliches Pro-Modell und letztes der Liste),
# wartet jeweils auf den Selbsttest und gibt das Ergebnis aus.
set -euo pipefail
PKG=io.github.oeka22.vokabeltrainer
DEVICES=$(xcrun simctl list devices available -j | python3 -c 'import json,sys
d=[x for k,v in json.load(sys.stdin)["devices"].items() if "iOS" in k for x in v if x["name"].startswith("iPhone")]
pro=[x for x in d if x["name"].endswith(" Pro")] or d
print("::notice title=Simulatoren::" + ", ".join(x["name"] for x in d), file=sys.stderr)
for x in {y["udid"]: y for y in (pro[-1], d[-1])}.values(): print(x["udid"], x["name"])')
echo "$DEVICES" | while read -r ID NAME; do
  xcrun simctl bootstatus "$ID" -b < /dev/null
  xcrun simctl install "$ID" "$1" < /dev/null
  xcrun simctl launch "$ID" "$PKG" < /dev/null
  F="$(xcrun simctl get_app_container "$ID" "$PKG" data < /dev/null)/Documents/selftest.json"
  for _ in $(seq 60); do [ -f "$F" ] && break; sleep 3; done
  sleep 2
  xcrun simctl io "$ID" screenshot "$RUNNER_TEMP/ios-$ID.png" < /dev/null || true
  [ -f "$F" ] || { echo "::error title=iPhone-Test $NAME::Kein Ergebnis"; exit 1; }
  echo "::notice title=iPhone-Test $NAME::$(sips -g pixelWidth -g pixelHeight "$RUNNER_TEMP/ios-$ID.png" | tail -2 | tr -d '\n') $(cat "$F")"
  grep -q '"ok":true' "$F"
  xcrun simctl shutdown "$ID" < /dev/null
done
