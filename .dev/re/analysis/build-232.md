# Build 232 · Navigation coverage and bank transfers

On 26 December 2026 Chrome exercised the 108 action names still open after build 231. The expected destinations came from the web interface. The combined report includes the earlier baseline, 33 image pairs and the new click sequence.

- All 108 actions reached the expected screen or dialogue. Actions staying on the same screen may need further checks of their effects.
- Eight additional actions covered pasting a tactic, two club files, three Team Talk selectors and two return buttons for ticket prices and friendlies.
- The combined trace covered 295 of 295 observed action names in 1,583 events, including repeated navigation and Escape. This count excludes undiscovered controls and does not establish DOS equivalence or coverage of every argument.
- The bank desk responds outside the financial summary. The bottom of the summary remains clickable. Both balances reflected a £10,000 transfer after saving and deserialising.
- Both club names on the result screen opened their manager profiles. The checks also saved a tactic and deleted a temporary career.

See the [route expectations](../tools/routes232.json) and [browser test](../tools/test_extra.cjs).
