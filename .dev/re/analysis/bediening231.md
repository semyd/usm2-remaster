# Scouting en klikcontrole · build 231

De [vergelijking van 33 schermen](../build/ronde231/routes.md) bevat 24 bestaande DOS-referenties voor de werkbalk en negen nieuwe opnamen uit één DOSBox-sessie. De [klikgegevens](../build/ronde231/routes.json) komen uit Chrome. De werkbalk is volledig aangeklikt. Van de 287 beschikbare actienamen kwamen er 179 in de kliklog voor. Een actie kan op meerdere schermen of met andere parameters voorkomen. De 108 overige namen zijn testkandidaten. Begin bij de bank, het tactiekbord en de kalender. Controleer ook de terugweg en de opgeslagen toestand.

## Spelgedrag

- Een klik op het veld opent op verzoek de kleedkamer. DOS opent Team Selection en gaat na Exit naar de kleedkamer. De webversie laat klikken door transparante delen van tribunes heen.
- In Team Selection schakelt een klik op een vaardigheid de vergelijkingsbalken in. De rechtermuisknop blijft beschikbaar voor wisselen.
- De keeperzoekopdracht vond in beide versies Peter Schmeichel. De webversie bewaart maximaal twaalf optredens met wedstrijdgegevens, ook in andere divisies en bekers. De limiet, nauwkeurigheid van de scout en vrijgave van knoppen zijn benaderingen. De DOS-controle eindigt bij de start van de observatie.
- De transferlijst hergebruikt de waardering binnen één verversing. Bij elf scrollstappen ging de mediaan van 65,5 naar 16,1 ms op de webserver. De eerste en laatste reeks van 23 spelers bleef gelijk. De tijd is afhankelijk van de belasting.

## Herhalen

Voer vanuit de projectmap `bash .dev/re/tools/audit_game.sh live` uit. Gebruik `stage` voor de testkopie van build 231. De opdracht gebruikt een geïsoleerde DOSBox en tijdelijke browserprofielen. De uitvoer staat in de gemelde map onder `.dev/re/build/audit-*`. Bewaar ook de bijbehorende setup- en dos-mappen voor de beeldlinks. De controle vereist de lokale Docker-images, dk, Node en Python met Pillow. De beeldverschillen zijn alleen bedoeld om schermen voor inspectie te selecteren.
