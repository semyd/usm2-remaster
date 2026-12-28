# Kleedkamer en aftrap in build 228

De DOSBox-opnamen staan lokaal onder `../build/ronde228/image0166-raw.png` tot en met `image0184-raw.png`. De coördinaten zijn gemeten op 640 × 480, zonder de webwerkbalk.

| Plek | Punt | Doel |
|---|---|---|
| Bruine tas op de stoel | 287,257 | Scout → Scouts & Reports |
| Linkerblad boven | 228,135 | Team Selection |
| Linkerblad onder | 228,207 | Team Talk |
| Rechterblad | 402,197 | Team Training |
| Lockers | 146,220 | Individual Training |
| Klembord | 88,432 | Training Staff |

De [DOS-wedstrijdbeelden](screens/dosbox_match_catalogue.md) tonen eerst Match Details op een leeg veld. Na OK komen de elftallen op het veld. De vier groene knoppen beginnen op y=388 en y=411. De keuzeknoppen op y=455 wisselen van kleur zonder een dialoog te openen. De posities bij de aftrap zijn afgeleid van de tactische opstelling. De exacte DOS-posities en scheidsrechters zijn nog niet gereconstrueerd. De tv in de kleedkamer verwijst nog naar de bestaande tv-pagina. In DOS staat daar View Opposition.

Voer vanuit de projectmap `sh .dev/re/tools/test_prematch_ui.sh` uit. Het script gebruikt een geïsoleerde carrière bij Altrincham, test de klikpunten, annuleert beide wedstrijdschermen en controleert Setup en Kick Off. De bekertest `sh .dev/re/tools/test_cups_ui.sh` doorloopt Instant. Gebruik het argument `stage` voor de testkopie.
