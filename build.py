import base64, hashlib, json, pathlib, zipfile
R = pathlib.Path(__file__).parent
fonts = R/'node_modules/@fontsource/noto-naskh-arabic/files'
face = ''.join('@font-face{font-family:"Harf Naskh";font-weight:%d;font-display:block;src:url(data:font/woff2;base64,%s) format("woff2")}\n'
    % (w, base64.b64encode((fonts/f'noto-naskh-arabic-arabic-{w}-normal.woff2').read_bytes()).decode()) for w in (400,))
css = '/* Noto Naskh Arabic font, Copyright The Noto Project Authors, SIL Open Font License 1.1, https://openfontlicense.org */\n' + (R/'src/styles.css').read_text()
# app.js calls route() at the end, so load its dependencies first.
js = '\n'.join((R/'src'/f).read_text() for f in ['content.js','content2.js','exercise-logic.js','cards.js','stats.js','app.js'])

def page(pwa):
    head = '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png">' if pwa else ''
    return f'''<!DOCTYPE html>
<html lang="de"{' data-pwa="1"' if pwa else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Harf – Arabisches Alphabet lernen</title>
<meta name="theme-color" content="#48654a">{head}
<style>
{face}{css}</style>
</head>
<body>
<header><div class="bar-top">
<a class="brand" href="#lernen"><span class="ar" lang="ar" aria-hidden="true">ح</span><span>Harf</span></a>
<nav aria-label="Hauptnavigation"><a href="#lernen">Lernen</a><a href="#training">Training</a><a href="#karten">Karten</a><a href="#fortschritt">Fortschritt</a></nav>
</div></header>
<main id="view"><noscript>Bitte aktiviere JavaScript.</noscript></main>
<script>
{js}</script>
</body>
</html>
'''
D = R/'dist'; P = D/'pwa'; P.mkdir(parents=True, exist_ok=True)
(D/'Harf.html').write_text(page(False))
(P/'index.html').write_text(page(True))
(P/'manifest.webmanifest').write_text(json.dumps({"name":"Harf – Arabisch lernen","short_name":"Harf","lang":"de","start_url":"./","scope":"./","display":"standalone",
  "background_color":"#f4f2eb","theme_color":"#48654a","icons":[{"src":f"icon-{s}.png","sizes":f"{s}x{s}","type":"image/png","purpose":"any maskable"} for s in (192,512)]}, ensure_ascii=False, indent=1))
h = hashlib.sha256(page(True).encode()).hexdigest()[:10]
(P/'sw.js').write_text(f'''const CACHE='harf-{h}';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE)
    .then(cache=>cache.addAll(FILES.map(file=>new Request(file,{{cache:'reload'}}))))
    .then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>key.startsWith('harf-')&&key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{{
  if(event.request.method!=='GET') return;
  event.respondWith(caches.match(event.request,{{ignoreSearch:true}}).then(cached=>{{
    if(cached) return cached;
    return fetch(event.request).catch(()=>{{
      if(event.request.mode==='navigate') return caches.match('./');
      throw new Error('Offline: Ressource nicht im App-Cache vorhanden.');
    }});
  }}));
}});
''')
(R/'README.md').write_text('''# Harf – Arabisch-Lernplattform

Harf ist eine deutschsprachige, lokal gespeicherte Lernplattform für das arabische Alphabet, seine Schreibformen, Harakat und erste Wörter. Das bestehende minimalistische Interface, die vier Lernlevel, Karteikarten, Statistiken sowie Import und Export bleiben erhalten.

## Funktionen

- Vier Lernlevel: Grundformen, Verbindungsformen, Harakat und erste Wörter.
- Freies Training mit direktem Feedback und vier Antwortmöglichkeiten.
- Buchstabenformen werden als arabische Glyphen gezeigt; die Antworten sind Buchstabennamen.
- Karteikarten und Wiederholungssystem mit lokalem Lernfortschritt.
- Statistiken, tägliche Wiederholung und lokale Sicherung/Wiederherstellung.
- PWA mit eingebetteter Schrift, Manifest und Service Worker für Offlinebetrieb.

## Installation und Start

Voraussetzungen zum Entwickeln: Node.js 18+, Python 3.10+.

```sh
npm install
npm test
npm run build
```

Danach:
- `dist/Harf.html` direkt im Browser öffnen. Diese Einzeldatei enthält Anwendung, Schrift und Inhalte und kann ohne Server offline genutzt werden.
- Für die installierbare PWA den gesamten Ordner `dist/pwa/` auf einen statischen Webserver mit HTTPS laden. Einmal online öffnen; anschließend sind Inhalte und Funktionen offline verfügbar. Für lokale Entwicklung kann `localhost` verwendet werden.

Ein Service Worker ist auf normalen `file://`-Adressen nicht verfügbar; deshalb benötigt die installierbare PWA HTTPS oder localhost.

## Projektstruktur

- `src/content.js`: Alphabet, Schreibformen und Level 1–2.
- `src/content2.js`: Harakat, erste Wörter und Level 3–4.
- `src/exercise-logic.js`: getestete, DOM-unabhängige Übungslogik.
- `src/app.js`: UI, Navigation, Übungen und lokale Speicherung.
- `src/cards.js`: Karteikarten, Wiederholungen und Import/Export.
- `src/stats.js`: Statistiken und tägliche Wiederholung.
- `src/styles.css`: Gestaltung.
- `build.py`: erzeugt Einzeldatei und PWA-Ausgabe.
- `tests/`: automatisierte Tests für Lerninhalte und Übungslogik.
- `docs/ARCHITECTURE.md`: Architektur und Datenhaltung.

## Datenschutz und Offlinebetrieb

Es gibt keine Benutzerkonten, Registrierung oder serverseitigen Nutzerprofile. Lernfortschritt und persönliche Daten bleiben lokal im Browser (`localStorage`). Es werden keine KI- oder sonstigen proprietären Anbieter-SDKs benötigt. Der Export/Import verwendet lokale Browserdateien.

## Mitwirken

Fehler und Verbesserungsvorschläge bitte über GitHub Issues melden. Die Vorlagen befinden sich unter `.github/ISSUE_TEMPLATE/`. Hinweise zu Beiträgen stehen in `CONTRIBUTING.md`.

## Lizenz

Der Anwendungscode steht unter MIT-Lizenz (`LICENSE`). Die eingebettete Schrift Noto Naskh Arabic steht unter SIL Open Font License 1.1 (`OFL.txt`).

## Rückwärtskompatibilität

Bestehende Lektions-IDs nicht umbenennen: gespeicherter Fortschritt referenziert diese IDs. Die Speicherbereiche `harf-progress` und `harf-extra` sowie die vorhandenen Import-/Exportformate bleiben erhalten.
''')
