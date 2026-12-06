# Calendly integration setup

## Calendly Developer Portal

Create a Sandbox OAuth app for nonproduction testing and a separate Production OAuth app for the live site. Calendly accepts HTTPS and localhost HTTP redirect URIs for Sandbox apps, and requires HTTPS for Production. Use the exact redirect URI for the environment under test. A Sandbox OAuth app is not a guarantee that appointments are simulated: use a dedicated test provider, controlled test invitee and separate calendar, never an existing provider or customer. See the [OAuth app setup documentation](https://developer.calendly.com/docs/authentication/creating-an-oauth-app).

Use these settings for production:

- Redirect URI: `https://bubsbookings.com/api/integrations/calendly/callback`
- Webhook URL: `https://bubsbookings.com/api/webhooks/calendly`
- Scopes: `users:read`, `scheduled_events:read`, and `webhooks:write`

The authorization request explicitly asks for these scopes. Existing provider connections created before scoped permissions were enabled must reconnect once so Calendly can grant them. A successful OAuth connection is not proof that appointment import succeeded; verify the separate last-successful-sync value.

Calendly requires PKCE for OAuth. BubsBookings creates and validates PKCE values and OAuth state server-side.

## DigitalOcean secrets

Add these as encrypted runtime-only variables on the web service:

- `CALENDLY_CLIENT_ID`
- `CALENDLY_CLIENT_SECRET`
- `CALENDLY_ENCRYPTION_KEY`, a separate long random secret
- `CALENDLY_WEBHOOK_SIGNING_KEY`

Do not put any of these values in a `NEXT_PUBLIC_` variable. Calendly shows the app credentials on creation: keep them in the environment's encrypted secret store rather than chat, source control or logs. Redeploy only the separately approved environment after saving them; use isolated staging secrets, synthetic data and test accounts before changing production.

## Database

Deployment startup applies `107_calendly_calendar_integration.sql` and `108_calendly_sync_health.sql`. The migrations create encrypted connection metadata, external appointment records, one-time OAuth state, webhook delivery records, and separate import/webhook health fields. They do not alter bookings or payment records.

## Verification

1. Connect a Calendly Sandbox account from Provider Dashboard > Calendar.
2. Confirm upcoming appointments appear with a Calendly label.
3. Use Sync now and confirm the last-successful-sync timestamp changes.
4. With an authorized dedicated Calendly test account, create and cancel a controlled appointment and confirm the signed `invitee.created` and `invitee.canceled` webhooks update the test calendar.
5. Test the Free plan too: since November 3, 2026, scheduling and these appointment webhooks are available on all plans. Free and trial accounts are limited to five API-created invitees per user per day; Free also has a general limit of 50 API requests per user per minute. Respect the remaining quota, and distinguish a scope or role rejection from a plan restriction. Confirm import, manual sync and automatic updates; if webhook setup fails, verify the UI explains manual sync remains available. Sources: [Calendly release note](https://developer.calendly.com/release-notes/2026/11/3), [current rate limits](https://developer.calendly.com/api-docs/overview/rate-limits), and [webhook requirements](https://developer.calendly.com/docs/webhooks/overview).
6. Enable conflict blocking, create a synthetic overlapping request, and confirm BubsBookings rejects the unavailable time.
7. Confirm the ordinary external calendar import never creates a native booking, charge, commission, refund, or payout row.

## Disconnect behavior

Disconnecting revokes the OAuth token when Calendly is reachable, deletes the webhook subscription when possible, and stops future synchronization. Imported appointments remain as historical integration records, but disconnected connections are excluded from the provider calendar and availability checks.
