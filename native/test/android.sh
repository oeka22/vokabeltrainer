#!/usr/bin/env bash
# Installiert die Testversion im Emulator, wartet auf den Selbsttest und gibt das Ergebnis aus.
set -euo pipefail
PKG=io.github.oeka22.vokabeltrainer
adb root; adb wait-for-device
adb install -r "$1"
adb shell am start -W -n "$PKG/.MainActivity"
F=/data/data/$PKG/files/selftest.json
for _ in $(seq 100); do adb shell "test -f $F" && break; sleep 3; done
sleep 2
adb exec-out screencap -p > "$RUNNER_TEMP/android.png" || true
adb shell "cat $F" > "$RUNNER_TEMP/android.json" || { adb logcat -d | grep -iE "capacitor|chromium|AndroidRuntime" | tail -60; echo "::error title=Android-Test::Kein Ergebnis"; exit 1; }
echo "::notice title=Farbe Statusleiste::$(convert "$RUNNER_TEMP/android.png" -format '%wx%h oben=%[pixel:p{540,6}] unten=%[pixel:p{540,2395}]' info: 2>&1 || true)"
echo "::notice title=Android-Test::$(cat "$RUNNER_TEMP/android.json")"
grep -q '"ok":true' "$RUNNER_TEMP/android.json"
# Zweiter Start: Zurück-Taste darf die App nur in den Hintergrund legen, nicht abstürzen lassen
adb shell input keyevent BACK; sleep 2
adb shell pidof "$PKG"
