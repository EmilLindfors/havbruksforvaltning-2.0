# Havbruksforvaltning 2.0 – nettside

Statisk, interaktiv presentasjon av notatet «Havbruksforvaltning 2.0: argumentet for en raskere og bedre prosess»:
hvor tiden blir av i norsk havbruksforvaltning, hvordan et bedre system kan virke, de sterkeste innvendingene og
hva som kan prøves nå.

Alt som publiseres ligger i `site/`.
Ingen byggesteg og ingen eksterne kall. Siden virker uten nett.

- `site/index.html` – innhold og struktur
- `site/styles.css` – layout og visualiseringer, med farger fra Designsystemet-tokenene
- `site/app.js` – de interaktive visningene
- `site/vendor/designsystemet/` – CSS fra [Designsystemet](https://designsystemet.no)
  (`@digdir/designsystemet-css` 1.23.0, MIT-lisens): komponenter og standardtema.
- `site/vendor/inter/` – skrifttypen [Inter](https://rsms.me/inter/) (latinsk utsnitt, SIL Open Font License).

Komponentene (`ds-button`, `ds-tag`, `ds-alert`, `ds-table`, `ds-field`/`ds-input`,
`ds-toggle-group`, `ds-details`) brukes direkte i markupen. Lyst/mørkt tema styres med
`data-color-scheme` på `<html>` (`auto`, `light` eller `dark`). For å bytte til et eget
tema: lag det på https://theme.designsystemet.no og erstatt `site/vendor/designsystemet/theme.css`.

Lokalt: `python3 -m http.server 8000 --directory site` og åpne http://localhost:8000.

Publisering: en Cloudflare Worker med statiske filer bygger fra `main` og serverer `site/`
(https://aqio.no). Hver push til `main` publiseres automatisk.
Mappen kan også lastes opp til en hvilken som helst annen statisk vert.

## Tall og antakelser

- **Reelle tall** kommer fra kildene nederst på siden. De viktigste er NTNU Samfunnsforskning (2025) for hele saken
  (vedtak i 2020–2023) og KS (27.06.2025) for etatenes del (2024).
- **Regneeksemplet** (`timeline()` og `gains()` i `site/app.js`) legger snittidene inn i saksgangen i
  tidsfristforskriften § 4: 2 + 12 + 29 + 4 = 47 uker, mot en ramme på 2 + 12 + 4 + 4 = 22. Det forutsetter at etatenes
  tid er målt fra de får høringsmerknadene. KS oppgir ikke dette. De to funksjonene må endres sammen.
- **Resipientmodellen** (`BODIES` og `STOFF`) har oppdiktede fjorder og kapasiteter. Andelen partikler (`part`) er regnet
  fra Wang mfl. (2012). Marginen på 80 % er valgt for eksemplet.
- **Auksjonstallene** kommer fra departementets høringsnotat (2018–2024) og iLaks (2026). At auksjon skal brukes per fjord
  og gjelde utslipp, er et forslag og ikke dagens ordning. Regneeksemplet (1 670, 2 680 tonn og 19 %) følger av `STOFF`
  med 60 % oppsamling og må endres sammen med den.
  Fradraget på høyst halve budet er en valgt sats. I eksemplet er 270 mill. = 1 000 tonn til minsteprisen i 2026, mens
  20 og 100 mill. er oppdiktet.
- Tenkte søknader, fjorder, etatsutkast og høringsinnspill er merket «Eksempel» på siden.
