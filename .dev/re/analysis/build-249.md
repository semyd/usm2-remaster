# Build 249 · HD Remaster music

HD Remaster loops the theme from the supplied OpenUSM demo and switches to the second loop in the chairman’s office. Original uses its existing six room tracks. The Music button controls both modes. The launcher lists all eight recordings for individual playback.

## Local setup

Place the supplied demo in `assets/openusm/OpenUSM Demo.html`. Run the following from the project root.

```sh
node .dev/re/tools/prepare_music.cjs
```

This copies the two embedded recordings into `assets/audio/openusm/` without executing the demo or transcoding its audio. The recordings remain outside Git. If HD playback encounters a missing or invalid file, the game switches to classic music for that session.

## Checks

On the NAS, run `sh .dev/re/tools/test_music_hd.sh` to check playback, room changes, switching modes, muting and previewing both tracks. Run `sh .dev/re/tools/test_menu.sh` to check the full library.
