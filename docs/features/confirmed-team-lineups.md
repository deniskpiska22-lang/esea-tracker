# Confirmed team lineups

The team page confirms starters from actual whole-series `matches.player_stats`
for each of the last five played matches. Both team IDs must match the room;
a complete team needs at least five distinct players with recorded activity.
Zero kills is valid when deaths establish participation. Missing, incomplete or
stale-opponent statistics leave positions TBD. Legacy `team_player_appearances`
rows derived from room registration no longer establish a starting position.

BO3 room awards with only per-map 1:0/0:0 administrative results and no map
scores are excluded from this lineup window, as BO1 1:0 awards already were.
Unknown map data without that evidence is retained as unknown, not assumed to
be a walkover. The shared map statistics and team ranking algorithms are unchanged.

Room import still preserves player identities and team relations, but no longer
records registration as an appearance. Completed player-stat imports remove
contradicted appearances only when the room identities and a full set of actual
participants are confirmed and all player IDs have been saved successfully.
No membership/transfer dates or manual roster controls are changed.

Validation: confirmedMatchPlayers, recentTeamLineup, matchLineups and teamMapStats
unit tests; production build; Orvions' real match payloads reproduce the five
confirmed starters, including 17Miracle- rather than artyfck-.
