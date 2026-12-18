# User profile redesign — preview only

Open `/profile-review.html` with Vite (`npm run dev`) for the interactive design. `/profile-review-mobile.html` embeds the same page at 390 CSS pixels.

All identities, statistics, activity and player ownership in this design are illustrative. No authenticated API requests, database writes or FACEIT requests are made. Changing the top selector switches between a sample linked player and a user without a player page. This is not a real link and never grants access to an existing player's data.

Overview, player page, activity and account settings are separate tabs. Account display name, bio and avatar are editable locally. Player full name, birth date and portrait can be submitted for an in-memory moderation example. The old values remain visible until a sample approval; rejection preserves them. Only age appears on the player card. Images remain browser object URLs and are never uploaded. Reload or Reset clears the example.

The preview supports RU/EN/DE/PT/ES/FR/IT. All displayed dates and times retain the device's timezone and regional preferences through the existing shared formatter.

This branch contains only the preview and its small shared helpers. It does not change production routes, authentication, user profiles, admin UI, hosting settings or database schema. The earlier `feature/faceit-player-accounts` draft remains separate. Real FACEIT identity linking is postponed until the owner completes verification; never infer ownership from a nickname.

## Sporting dashboard variant

The revised overview puts a compact community identity card on the left and ESEA form on the right. It uses its own styling, synthetic match fixtures and computed aggregates. `PlayerFormPreview.jsx` contains 18 sample maps. The chart switches between Rating, K/D and ADR; mouse or keyboard activation of a bar selects the matching score and map statistics. A trailing five-map average is shown over the bars. Summary K/D, K/R, headshot rate and win rate are computed from the same fixtures; ADR is weighted by rounds. The recent-five rating comparison uses the preceding five maps as the baseline. This preview does not fetch a user's FACEIT match history and must not be presented as live ESEA/FACEIT statistics.
