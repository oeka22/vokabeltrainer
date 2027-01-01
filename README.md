# Vokabeltrainer

Einfache Browser-App zum Vokabellernen – läuft auf Handy, Tablet und PC, ohne Installation und ohne Server. Für die Bedienung mit einer Hand (Daumen) gebaut.

## Funktionen

- **Seite scannen:** Foto einer Buchseite → zuschneiden (auch drehen) → Texterkennung direkt im Browser (Tesseract.js) → Spalten zuordnen (Fremdsprache / Deutsch / Beides in einer Zeile / Ignorieren) → Vokabeln prüfen und korrigieren.
- **Text einfügen** oder Vokabeln von Hand eintippen.
- **Listen mit Bezeichnung, Datum und Fremdsprache** speichern.
- **Übersicht** mit „Noch zu lernen“ und „Gelernt“, Fortschrittsbalken und Status (Neu / In Arbeit / Gelernt).
- **Listen nachträglich bearbeiten:** Vokabel antippen zum Korrigieren, „Scan hinzufügen“ hängt weitere Seiten an.
- **Lernen: Aufdecken** – Deutsch ist sichtbar, mit dem senkrechten Schieber rechts (nach unten ziehen) wird das Fremdwort aufgedeckt, dann „Kann ich“ oder „Noch nicht“.
- **Lernen: Schreiben** – Fremdwort eintippen; richtig geschrieben = automatisch als gewusst markiert.
- **Backup** als JSON-Datei speichern und laden (z. B. zum Übertragen auf ein anderes Gerät).

## Auf GitHub Pages veröffentlichen

1. Neues Repository auf GitHub anlegen (z. B. `vokabeltrainer`).
2. `index.html` (und diese README) hochladen: *Add file → Upload files*.
3. *Settings → Pages* → bei *Source* „Deploy from a branch“ wählen, Branch `main`, Ordner `/ (root)` → *Save*.
4. Nach ca. einer Minute ist die App unter `https://<dein-name>.github.io/vokabeltrainer/` erreichbar.

Tipp fürs Handy: Seite öffnen → „Zum Home-Bildschirm hinzufügen“. Dann startet sie wie eine App.

## Wo werden die Daten gespeichert?

Im **localStorage** des Browsers – also lokal auf dem jeweiligen Gerät, in genau diesem Browser. Es geht nichts an einen Server.

- Daten bleiben nach dem Schließen erhalten.
- Sie werden **nicht** zwischen Geräten synchronisiert → dafür gibt es Backup speichern/laden.
- Wer die Browserdaten löscht (oder im privaten Modus surft), verliert die Listen → ab und zu ein Backup machen.

## Hinweise zum Scannen

- Buch flach drücken, von genau oben fotografieren, hell und ohne Schatten.
- Beim Zuschneiden nur den Vokabelbereich markieren: Überschriften, Seitenzahlen, Nachbarseite und Notizkästen weglassen.
- Die App schlägt vor, welche Spalte Deutsch und welche die Fremdsprache ist – bei Bedarf im Auswahlfeld umstellen.
- Beim ersten Scan werden die Sprachdaten geladen (einige MB), danach geht's schneller.

## Apps für Google Play und App Store

Der Ordner `native/` verpackt dieselbe `index.html` mit [Capacitor](https://capacitorjs.com) als Android- und iPhone-App. Schrift, Texterkennung und Sprachdaten sind dort eingebaut, die App läuft ohne Internet.

- `index.html` bleibt die einzige Quelle. `native/build.mjs` macht daraus den App-Inhalt.
- **App prüfen** (automatisch bei jedem Pull Request) baut beide Apps und testet sie im Emulator.
- **Store-Version bauen** (von Hand unter *Actions*) erzeugt die signierte Datei für Google Play und lädt die iPhone-App zu App Store Connect hoch.
- Versionsname: `version` in `native/package.json`. Die Build-Nummer zählt automatisch hoch.
- Icon, Banner und Screenshots: `native/store/`, neu erzeugen mit `node native/scripts/grafiken.cjs`.
- Zugangsdaten stehen nur in den GitHub-Secrets, nie im Repository.
