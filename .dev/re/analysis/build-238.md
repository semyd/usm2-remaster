# Build 238 · Match events and set pieces

DOS observations linked live actions to the statistics counters. In the web version the match log drives shots, saves and misses. Shoot still influences the choice of shooter. Final ratings are capped at 99 for both Instant and Live.

For a penalty, the engine chooses the taker before recording the announcement and outcome. Both events refer to the same player. Team Talk preferences also apply to corners and free kicks. An available player replaces an unavailable taker. Free kicks record the fouled player and the taker separately.

Fast playback waits at minutes 45 and 90 for outstanding animations. A stalled animation times out after twelve clock steps of 650 ms, which can skip frames. Ball paths, movement, the 68% conversion rate for regular penalties and substitute taker selection are estimates.

The [set-piece test](../tools/test_setpieces.cjs) checks the last attack in each half. Repeating the 128 pairs from build 237 produced 64 changed event lists and 39 changed scores. First halves stayed identical. Replacement taker selection consumes additional random draws.
