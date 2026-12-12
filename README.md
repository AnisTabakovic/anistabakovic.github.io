# Anis Tabakovic Portfolio

Statische Portfolio-Seite für GitHub Pages.

## Lokal anschauen

Du kannst die Seite direkt im Browser öffnen:

```text
index.html
```

Oder mit dem lokalen Vite-Server starten:

```bash
npm install
npm run dev
```

Die Seite bleibt trotzdem statisch und braucht keinen Build-Schritt für GitHub Pages.

## Veröffentlichen

1. Änderungen committen und auf `main` pushen.
2. In GitHub unter `Settings` > `Pages` sicherstellen:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/ (root)`
3. Die Datei `CNAME` enthält bereits:

```text
anistabakovic.ch
```

Damit wird GitHub Pages deine Domain verwenden, sobald die DNS Records beim Domain-Anbieter auf GitHub Pages zeigen.
