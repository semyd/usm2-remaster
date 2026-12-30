# Local multiplayer · Build 256

[Overview](../../../README.md) · [Engine tests](../tools/test_local.cjs) · [Browser test](../tools/test_local_ui.cjs)

Choose **Start New Game**, select two to eight players and give each manager a name, a different English club and starting cash. The first manager starts at the ground. Use **Play Match** after preparing your club. Hand over the controls when the next manager's name appears.

![Passing the controls to Morgan at Aston Villa](../../../docs/screenshots/local-turn.png)

## Match days

A single calendar covers all five divisions. Only managers due for the next event take a turn. A midweek match or cup tie can involve just one of the clubs. The last manager due can play live or choose Instant. Other fixtures resolve automatically. When two managers meet, both prepare their teams and share one result. Only the last manager controls live changes. The order rotates around the group.

The browser stores the active manager and the clubs already prepared. Save between turns using the disk icon. Open **Load Old Game** in either graphics mode to continue. Slots contain whole careers, so each manager in a career uses the same slot.

## Accounts and careers

Clubs keep separate staff, lineups, training, accounts, transfers and messages. The player registry, league tables, fixtures and cup draws are shared. Every manager reviews their contract before the next season begins. Taking a new job changes the club for that manager. Retirement hands control to the remaining managers.

## Verification and limits

The engine tests cover a head-to-head fixture, loans, changing jobs, retirement, saving between turns and a complete eight-club season across five divisions. The calendar test keeps the eight managers in their jobs to check that each club completes its schedule. A separate test checks resignation and retirement. The browser test creates two managers in Original, reloads in HD, cancels pre-match setup and plays the match.

This is local play on one device. The turn order and live control rules are browser choices pending comparison with DOS. Direct transfers, loans and friendlies between human clubs are unavailable. DOS career import and export remain open.
