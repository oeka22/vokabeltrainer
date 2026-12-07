# Vokabeltrainer

Einfache Browser-App zum Vokabellernen – läuft auf Handy, Tablet und PC, ohne Installation und ohne Server.

## Funktionen

- **Seite scannen:** Foto einer Buchseite → Vokabeln werden per Texterkennung (Tesseract.js, direkt im Browser) in eine Liste übernommen. Danach kurz prüfen und korrigieren.
- **Text einfügen** oder Vokabeln von Hand eintippen.
- **Listen mit Bezeichnung und Datum** speichern.
- **Übersicht** mit „Noch zu lernen“ und „Gelernt“, Fortschrittsbalken und Status (Neu / In Arbeit / Gelernt).
- **Lernen: Aufdecken** – Deutsch ist sichtbar, mit dem Schieber wird das Fremdwort aufgedeckt, dann „Kann ich“ oder „Noch nicht“.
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

- Nur den Vokabelteil fotografieren, gerade und gut beleuchtet.
- Erwartet wird: links Fremdwort, rechts Deutsch (wie in den meisten Schulbüchern). Wenn's andersrum ist: „⇄ Spalten tauschen“.
- Beim ersten Scan werden die Sprachdaten geladen (einige MB), danach geht's schneller.
