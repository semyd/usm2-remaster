# Build 233 · Friendly fixtures

Open **Office → Fax → Arrange Friendlies**. Choose a club and Home or Away. Check the date below the list and choose Arrange. Save the career to keep the fixture. Match Day opens the next game. Cancelling kick-off leaves it scheduled. After Instant or live play and the interview, Fixtures opens at the result.

Friendlies use a separate calendar. Participants lose fitness, the club receives a news item and home games generate gate receipts. The game leaves official appearance, card and goal totals unchanged. It does not advance payroll, loans or contracts by another week. Each season starts with an empty list. Older saves contain no recoverable bookings.

The first candidate date is a week before league play or three days after the last played or scheduled fixture. Leave three days before the next competitive match. The opponent must have no known league or cup fixture on the date. A second outstanding booking with the same club is blocked.

Scheduling, fitness and attendance are estimates. Attendance depends on capacity, fan morale and ticket price.

- `node .dev/re/tools/test_friendly_rules.cjs .` covers legacy saves, duplicate bookings, club zero, league and cup conflicts, the ledger and rollover.
- `sh .dev/re/tools/test_friendlies.sh` plays an instant home friendly, a live away friendly and the first league match in isolated Chrome storage.
