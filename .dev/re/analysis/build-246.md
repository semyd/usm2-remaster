# Build 246 · Animated HD rooms

Hover over room objects or use keyboard focus in HD Remaster. The filing drawers slide out, the fax feeds paper, the phone rings and the tactics board traces a pass. Moving away retracts raised objects. Original mode retains the DOS animation sheets.

The optional OpenUSM pack from [build 245](build-245.md) supplies the illustrations. The browser clips moving surfaces from those illustrations and draws the additional effects as SVG. The motion layer ignores pointer events and respects the operating system’s reduced motion setting. The existing controls still determine sounds and gameplay.

Run `sh .dev/re/tools/test_hover.sh` on the NAS to check all four rooms with a newspaper available, plus rapid pointer changes, mode switching, reduced motion and a tactics board click. Run `sh .dev/re/tools/test_modes.sh` to compare careers after a match.
