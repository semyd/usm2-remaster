# Verlenging en strafschoppen · build 241

Een beslissend bekerduel dat na 90 minuten gelijk staat gaat in de livewedstrijd door met twee keer vijftien minuten. Bij returns telt de uitslag van de heenwedstrijd mee. De opstelling, wissels, conditie en statistieken blijven doorlopen. Groepsduels, heenwedstrijden en wedstrijden waarvoor een replay mogelijk is stoppen na 90 minuten.

Bij gelijke stand na 120 minuten toont het scorebord de strafschoppen één voor één. Show Result gaat direct naar de uitslag. De serie gebruikt de bestaande trefkans van 75% per poging en gaat zo nodig door tot een beslissing. Deze kans is een aanname van de webversie. De schoten hebben geen eigen veldanimatie.

De regeltest in `test_extratime_rules.cjs` leverde in 64 gesimuleerde returns 49 beslissingen in de verlenging en 15 strafschoppenseries op. De browsertest controleerde een replay met 0–0 na 120 minuten en 4–3 na tien strafschoppen, inclusief de opgeslagen uitslag.

[Verlenging](../build/setup-K3ofI4vE/extra-time.png) · [Strafschoppen](../build/setup-K3ofI4vE/penalties.png) · [Eindstand](../build/setup-K3ofI4vE/result.png)
