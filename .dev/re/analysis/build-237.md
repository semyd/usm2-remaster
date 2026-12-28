# Build 237 · Live match simulation

The live engine advances to the match clock minute, preserving the random stream, players, events, statistics and possession. Pausing consumes no time. Skipping ahead simulates the remaining minutes. Instant before kick-off has a separate calculation.

Open **… → Team Talk** to change formation, style or passing. For a substitution choose **Select Team → player → Swap Position → reserve → Yes**. Team Talk Message allows one message per game. Changes affect subsequent play and preserve earlier events.

Minutes belong to individual players. Substitutes do not inherit goals, cards or ratings. A substituted player cannot return. A dismissed player cannot be replaced. The limit is three substitutions. The pitch reflects the current line-up and live events.

Team talks, long passes, marking and playing short-handed use estimated weights. Fitness loss scales with minutes played. The animation depicts simulated events. [Build 241](build-241.md) extends this flow into extra time.

## Historical test

The rule test compared 64 home and 64 away seeds. Without intervention, different step sizes produced identical results. Switching to attacking play and Demand More after 45 minutes kept the first half identical. Events changed in 64 pairs and the final score in 40. These figures describe these seeds only.

See [simulation tests](../tools/test_live_rules.cjs) and [browser checks](../tools/test_live.cjs).
