# Build 261 · Commentary and match outcomes

The browser loads 583 plain commentary lines. The Node rules tests usually omit those lines. In build 260 the engine skipped a random draw when the pack was absent. Live also used a different number of generator steps for packs shorter than 256 entries. That changed later match events and could affect later Instant fixtures in the round.

In an Arsenal opening round with seed 19960817, removing commentary changed six of ten Instant scores. In 64 Arsenal versus Liverpool Live matches with seeds 1 through 64, it changed 41 scores. These counts compare each mode against itself.

Instant now consumes the same draw even with an empty pack. Live keeps the draw range of the shipped pack and maps that draw to a line in the available text. With the full pack the 74 match results, including commentary, matched build 260. The [regression test](../tools/test_commentary.cjs) compares the match records excluding text, plus the final Live generator state, with absent, empty, single-line and 256-line packs.

This check covers reproducibility. The DOS frame timing, possession model, tactical weights and finishing probabilities still need comparison.
