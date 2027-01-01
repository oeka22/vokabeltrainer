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
adb exec-out screencap > "$RUNNER_TEMP/android.raw" || true
# Farbe ganz oben (Statusleiste) und ganz unten (Gestenleiste); das Rohbild endet mit Breite × Höhe × RGBA
python3 - "$RUNNER_TEMP/android.raw" <<'PY' || true
import struct, sys
d = open(sys.argv[1], 'rb').read(); w, h = struct.unpack('<II', d[:8]); px = d[len(d) - w * h * 4:]
at = lambda x, y: '#%02x%02x%02x' % tuple(px[(y * w + x) * 4:][:3])
print(f'::notice title=Farben::{w}x{h} oben {at(w // 2, 8)} unten {at(8, h - 8)}')
PY
rm -f "$RUNNER_TEMP/android.raw"
echo "::notice title=Android-Test::$(cat "$RUNNER_TEMP/android.json")"
grep -q '"ok":true' "$RUNNER_TEMP/android.json"
# Zweiter Start: Zurück-Taste darf die App nur in den Hintergrund legen, nicht abstürzen lassen
adb shell input keyevent BACK; sleep 2
adb shell pidof "$PKG"
