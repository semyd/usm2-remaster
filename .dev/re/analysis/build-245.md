# Build 245 · Original and HD Remaster

Choose **Original** or **HD Remaster** on the launcher. **Menu** lets you resume the current screen in either style. The selection is local to the page and never enters a career save.

Both choices run the existing browser game. The stylesheet changes scenery, toolbar icons, typography, colours and the position of room buttons. The interactive ground, player sprites, simulation, transfer logic and save format stay shared. Some panels still use classic art. The HD rooms use still illustrations in place of the original hover animations.

## Prepare the optional artwork

With the existing asset pack installed, place your local OpenUSM demo at `assets/openusm/OpenUSM Demo.html`. Run the following from the project root using Node.js.

```sh
node .dev/re/tools/prepare_hd.cjs
```

The importer reads the embedded still images without running the demo. It writes five WebP scenes, 24 icons and a stylesheet under `assets/hd/openusm/`. Keep the generated pack with the private assets. If the optional stylesheet is unavailable the HD theme uses the existing HD backgrounds and their original toolbar.

## Regression test

On the NAS, run `sh .dev/re/tools/test_modes.sh` with the full pack installed. The test opens both launcher buttons, loads the same career, switches graphics twice during team selection, plays the fixture with Instant and compares the two saved careers byte for byte. It also checks the mobile launcher and artwork loading.
