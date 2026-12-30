# Training, club accounts and career slots · Build 255

[Overview](../../../README.md) · [Engine tests](../tools/test_development.cjs) · [Browser tests](../tools/test_slots_ui.cjs)

## Training and scouting

Select a player under **Individual Training** and use **Next Coach** to rotate through the club's coaches. The screen now reads current attributes. Team drill percentages use the squad's skills. A fully empty week rests players. Heavy schedules increase fatigue. Injury prevents training gains. A physio reduces the estimated relapse risk.

**Team → Training Camp** books one camp for the next league round. The cost goes to miscellaneous expenses immediately. Light camps aid recovery, medium camps target teamwork and intense camps trade condition for fitness training. Individual plans resume without being overwritten. A new camp cannot be booked while one is pending.

The DOS development routine at `0x307a8` applies to unmanaged English clubs in weeks 12, 24 and 36. It now includes transferred players and academy graduates, uses current age and excludes departed players. The browser uses league rounds for these weeks. Scouting searches rank developed attributes. Training weights, recovery and scouting accuracy still need paired DOS captures.

## Accounts

Open stands sell tickets by area. Construction removes capacity from the calculation. Season passes sell once at the first home league game and reserve seats without charging twice. School tickets are free admissions. Cup games use cup prices. The charts use recorded home gates.

Weekly accounts now include contracted staff wages, deposit interest and monthly loan repayments on the first league date in each month. Newly signed or renewed staff contracts expire after three years. Old display-only staff terms have no reliable expiry date. An overdraft warning appears when the combined current and deposit balance falls below minus £100,000. Ticket demand, staffing costs and warning frequency are estimates.

## Careers and editor

Slot 1 reads the original localStorage key. Slots 2–8 use IndexedDB. Choose a slot and name in the save window. Delete shows the selected save's club, date and manager. Browser storage errors are reported. Clearing site data removes all slots. DOS save files remain separate.

The player editor accepts character and nationality as descriptive text. They persist with custom teams and careers. No behavioural modifiers have been inferred from these labels.

![Choose a named save slot](../../../docs/screenshots/save-slot.png)

## Verification

The development checks exercise camp charges and duplicate booking prevention, coaching changes, rest, payroll, staff expiry, deposit interest, loan repayment and season tickets. The browser test edits a player, books a camp, saves into slot 2, reloads in HD and deletes that slot while comparing slot 1 with its original contents. The sales test uses seed 1 to exercise a revised offer independently of the changed training schedule.
