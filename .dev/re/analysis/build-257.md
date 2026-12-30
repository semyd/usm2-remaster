# Ticket prices and DOS ticket settings · Build 257

[Overview](../../../README.md) · [Engine tests](../tools/test_tickets.cjs) · [Browser test](../tools/test_tickets_ui.cjs)

![Highbury after changing ticket prices in Original](../../../docs/screenshots/tickets-original.png)

## Using the ticket desk

Open **Ticket Prices** on the toolbar. Closed areas have dimmed controls. Use the arrows beside **All Areas** to filter attendance and income by stand type. They leave the prices unchanged. In a new Arsenal game the filters cycle through All Areas, Covered Seating and Boxes. Select **DOS .SVE** in the footer to open the browser ticket summary and file controls.

| Area | League and cup step | Season step |
| --- | ---: | ---: |
| Terraces and seating | £1 | £10 |
| Boxes | £10 | £100 |
| Free school tickets | 100 places shared across competitions | — |

New Arsenal careers start with 37,700 places at Highbury and 1,000 free school tickets. Other clubs retain the previous default of ten free places. Existing ground layouts and saved prices are preserved. The new defaults for season passes use the prices in the Arsenal captures. Box capacity at other grounds, sales demand and maximum prices are estimates. Earlier browser saves have total gate figures only. Their area charts start with the first home fixture after the update.

## Exchange ticket settings

The summary accepts a local English v1.07 single-manager DOS save. The browser reads the selected file on this device.

- **Import prices** replaces the current club's fifteen prices and its free school allocation. Save the browser career to keep the changes.
- **Save to DOS copy** asks for an existing DOS save and downloads a separate file ending in `-tickets.SVE`. It changes only the ticket fields. The original slot number and save name stay in the header. Keep the original file as a backup.

This transfers settings between clubs. It cannot convert an entire career, continue the fixture calendar in another game or create a DOS career from scratch. The file controls are a browser extension. The original game leaves the graph and pitch clicks inactive in the Arsenal test.

## Evidence

The [save inspector](../tools/inspect_savegame.py) identified five groups of three little-endian 32-bit prices at offsets 63, 483, 903, 1323 and 1743 relative to manager record 648056. The school count sits at offset 2355. The browser test follows the seven price and allocation clicks and reloads in HD.

The engine test checks all sixteen values against the captured Arsenal saves in slots 2 through 8 when those private files are present. Applying the final allocation to slot 7 matches slot 8 byte for byte after accounting for its header. The public test also uses a synthetic buffer to check file validation, round trips and preservation of the input.


## DOSBox check

A fresh offline DOSBox session loaded a copy of slot 2 with the ticket settings from slot 8 applied by the browser engine. The original Ticket Prices screen showed all sixteen expected values including £850 for a box season ticket and 1,100 free school places. The right arrow cycled through capacities of 37,000, 700 and 37,700 without changing prices. The browser test repeats these clicks, checks each graph scale and verifies the price fields are unchanged.
