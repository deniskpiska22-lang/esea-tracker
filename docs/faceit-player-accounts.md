# FACEIT player accounts — draft activation guide

This feature is on a separate branch. No production migration or deployment has been performed.

## Behavior

Existing users link FACEIT from their own user profile. Guests can register/sign in with FACEIT on Login/Register. Accounts are matched only by the authenticated FACEIT UUID, never a nickname or email. An existing site account is not silently merged: sign in to that account first, then link it. A FACEIT account and site user each have at most one binding. Unlinking/reassignment is deliberately unavailable in this version.

The badge confirms control of a FACEIT account; it does not claim FACEIT KYC verification, verified legal identity or verified biography. Any FACEIT user can sign in; participation in ESEA is not implied by the badge.

An owner can propose a full name, birth date and uploaded portrait. Only age is exposed publicly. Requests have pending/approved/rejected states and an optional admin note. One pending request per identity, with a one-minute submission throttle. Admin → Player edits compares previous and proposed values. Approval updates a separate editorial table in a transaction; roster/stat sync cannot overwrite it. No self-service roster, stats, rating or FACEIT-ID changes are available.

Photo uploads accept JPG/PNG/WebP ≤5 MB. Files have random immutable paths in a public Supabase bucket; knowing a file URL allows viewing it even while its profile request is pending. Do not upload sensitive/private photos. There is no browser overwrite/delete permission; retention cleanup can be added separately. Review existing storage policies before activation to ensure no older broad policy grants updates/deletion for this bucket.

## FACEIT setup

1. Sign in at https://developers.faceit.com/ → App Studio → select/create the ESEA Tracker app.
2. Create the FACEIT Connect OAuth2 consent screen and OAuth client. This is separate from the Data API key.
3. Set the exact redirect URI: `https://eseatracker.ru/api/faceit-auth?action=callback`.
4. Store `FACEIT_CLIENT_ID` and `FACEIT_CLIENT_SECRET` in Railway web-service variables only, never VITE variables or Git. `FACEIT_SITE_ORIGIN` defaults to `https://eseatracker.ru` and can be set explicitly.
5. The web service also needs its existing Supabase URL and server service-role/secret key. The frontend keeps only its existing publishable key.

FACEIT endpoints and Authorization Code + PKCE support were checked against https://api.faceit.com/auth/v1/openid_configuration and https://docs.faceit.com/getting-started/authentication/oauth2/.

## Activation and verification

- Apply `supabase/migrations/20261218190000_faceit_player_accounts.sql` first in a development Supabase environment. Run `supabase/tests/player_accounts.sql` there. The test rolls back fixtures.
- Check the new public view grants and private-table restrictions, especially birthday/queue visibility. Existing broad storage policies must not allow replacing pending/approved portraits.
- Run a genuine FACEIT sign-in and linking test with the OAuth client. Verify userinfo UUID claims and callback/PKCE exchange with this client; no live provider flow has been tested without credentials.
- Verify new signup, repeat login, linking an existing email/password account, attempting duplicate linking, cancellation, expired callback and two browser tabs. New FACEIT-only users have an internal synthetic email; existing user emails are never taken from FACEIT or merged automatically.
- Verify sending a request, guest/non-owner denial, self-approval denial, admin approval/rejection, notes/history and photo rendering on the public player page. Public profile changes only after approval. Approvals do not assert official team-photo status.
- Run `node --test tests/faceitAuth.test.js tests/playerEdits.test.js tests/webServer.test.js tests/authSession.test.js tests/userTime.test.js`, targeted ESLint, and `npm run build`.
- Only then apply the migration and deploy the reviewed commit to production. Keep the first release monitored for callback failures. Do not log authorization codes, cookies, tokens, userinfo, birthdays or secrets.

`profile-review.html` is a local-only UI fixture with synthetic data; it makes no authenticated database calls or uploads and is not included in the Vite production entry points. The existing email/password registration remains available.
