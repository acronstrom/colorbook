# Målarbok

Målarbilder för barn, byggd för iPad + Apple Pencil.

## Kom igång

```bash
npm install
npm run dev
```

Öppna adressen under **Network** (t.ex. `https://192.168.0.x:5173`) i Safari på iPaden.
Godkänn det självsignerade certifikatet en gång. Tips: *Dela → Lägg till på hemskärmen* ger helskärm.

## Installera som app (PWA)

Appen är en PWA: den fungerar offline (alla målarbilder cachas) och kan läggas på hemskärmen.

- `npm run dev` kör **utan** service worker – bra för utveckling.
- För att testa offline/installation: `npm run build && npm run preview` (HTTPS, nås från iPaden via Network-adressen).
- **Obs iPad:** Safari registrerar bara service workers på sidor med ett *betrott* certifikat. Det självsignerade
  dev-certifikatet räcker för att måla, men inte för offline-läge. För riktig installation: lägg `dist/` på en
  HTTPS-värd (t.ex. Netlify, Vercel, Cloudflare Pages eller GitHub Pages), öppna i Safari → *Dela → Lägg till på hemskärmen*.
- Nya versioner installeras automatiskt, men bara när barnet är i galleriet och målningen är sparad –
  appen laddas aldrig om mitt i en målning (`src/pwa/usePwaUpdate.ts`).

## Föräldrainställningar

Håll fingret på rubriken **"🎨 Vad vill du göra?"** på startsidan i 2 sekunder. Där finns
förutsägelse av pennan (Av / Lite / Normal / Mycket) och en prestandamätare. Sparas på enheten.
På datorn går det också med `?predict=<ms>` och `?perf` i adressen.

### Importera egna målarböcker

I föräldrainställningarna: **📚 Importera PDF eller bilder**. Varje sida görs om till en
målarbild (gråskala, vita marginaler beskurna) och hamnar under **Måla → 📚 Mina böcker**.
Sidorna sparas bara i enhetens IndexedDB — de laddas aldrig upp och hamnar inte i repot, så
köpta målarböcker kan användas utan att spridas. pdf.js laddas bara när man importerar.

Knappen **🔎 Hitta fler målarbilder** öppnar supercoloring.com i Safari. Där kan man ladda ner
gratis målarbilder för privat bruk och sedan importera dem på samma sätt. Appen hämtar aldrig
bilder därifrån själv.

## Struktur

| Fil | Ansvar |
|---|---|
| `src/engine/regions.ts` | Delar upp linjebilden i slutna ytor (för fyllning och "innanför linjerna") |
| `src/engine/PaintEngine.ts` | Bitmaps, penseldrag (perfect-freehand), fyllning, ångra/gör om, export |
| `src/engine/ownLines.ts` | Fria teckningar: barnets egna konturer, så att man kan färglägga innanför dem (små glipor räknas som stängda) |
| `src/engine/blend.ts` | Blanda-verktyget: smälter ihop färger som riktig målarfärg (gult + blått = grönt) |
| `src/input/attachInput.ts` | Pencil/touch/mus: tryck, coalesced events, handflatsfilter, nyp-zoom, panorering |
| `src/ui/ColoringBoard.tsx` | Konva-scenen: papper → färg → aktivt drag → linjer → hover-förhandsvisning |
| `src/ui/Home.tsx`, `src/sections.ts` | Startsidan: "Fortsätt måla" och de sex valen |
| `src/ui/Gallery.tsx` | Sidan för varje val: målarbilder med motiv, sifferbilder, guider och egna målningar |
| `src/guides.ts`, `src/guidesThings.ts` | Lär dig rita: djur respektive fordon, sagor och annat, som steg |
| `src/letters.ts`, `src/smallGlyphs.ts` | Lär dig skriva: A–Ö, 0–9 och a–ö som streck i skrivordning |
| `src/numberPages.ts` | Måla efter siffror: färgerna och vilka ytor de hör till, per bild |
| `src/numberGame.ts` | Måla efter siffror: placerar siffrorna, fyller vid tryck och ser vad som är klart |
| `src/ui/GuidePanel.tsx` | Lär dig rita: stegen, pennan som visar strecken på pappret (`GuidePaperDemo.tsx`) eller i panelen (`GuideStrokes.tsx`) och uppläsning (`speech.ts`); `GuideFinished.tsx` leder vidare till nästa bokstav eller siffra |
| `src/ui/Toolbar.tsx` | Verktyg, färger, storlekar, hem-knapp, spara |
| `src/ui/NewPaperCard.tsx` | Nytt papper: A4 liggande, A4 stående eller kvadrat (formaten finns i `src/pages.ts`) |
| `src/ui/SidePanel.tsx` | Liggande läge: färger och klistermärken bredvid pappret |
| `src/pwa/usePwaUpdate.ts` | Service worker-registrering och säker uppdatering |
| `src/storage/` | Autosparning med Dexie (IndexedDB): färglagret som PNG + miniatyr per bild |
| `public/pages/*.svg` | Målarbilderna (svarta linjer, `fill="none"`, viewBox 1000×1000) |

## Lägga till en målarbild

1. Lägg en SVG (eller PNG) i `public/pages/` – mörka linjer på vit eller transparent bakgrund, 1000×1000.
   Bilden läses som "bläck": mörkt = linje, vitt = papper. Vita fyllningar fungerar alltså för att
   lägga former framför varandra (se `raket.svg`). Linjerna måste vara slutna för att fyllning ska stanna.
2. Lägg till den i `PAGES` i `src/pages.ts` med en kategori (`CATEGORIES` i samma fil).
