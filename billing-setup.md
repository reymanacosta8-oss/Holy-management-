# Holy Management — Stripe billing deployment

Test price: `price_1UpZdE7Ta7R2OrTM4WRhTJxw`. Test mode only. Never put secret keys in GitHub or browser code.

## Server deployment checklist
- Deploy authenticated Supabase Edge Function for Checkout session creation. Verify JWT using Auth getUser and verify store owner server-side. Use server-configured price, never client-provided amount. Bind store UUID to customer and subscription metadata. Prevent concurrent or duplicate active subscriptions; persist session creation state and idempotency key.
- Deploy authenticated customer portal function with same ownership check and server-side customer lookup.
- Deploy webhook endpoint with JWT verification disabled only for that endpoint; verify Stripe signature against raw request body using endpoint signing secret. Reject live-mode events in sandbox. Retrieve current subscription from Stripe rather than trusting event ordering. Validate store/customer mapping and configured price. Apply event deduplication and database writes in one transaction; unique invoice ID prevents duplicate payment records. Handle checkout.session.completed, customer.subscription.created/updated/deleted, invoice.paid and invoice.payment_failed. Do not treat checkout redirect as payment confirmation.
- Add service-role-only transactional RPC for event application. For automatic payments, received_by needs a dedicated system actor or nullable column with explicit source validation; do not impersonate an admin. Keep manual payment history separate from Stripe invoices.
- Configure secrets via Supabase dashboard or CLI: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID. No secret values in source control.
- Configure Stripe customer portal and failed payment recovery. Confirm cancellation and grace period policy before enforcement.
- Test signup, renewal, failed payment, cancellation, repeated and out-of-order events, wrong-store access and duplicate checkout. Enforce entitlement server-side only after tests; preserve access to billing and data export. Verify production account and separate production price before switching to live mode.

Current frontend: owner V90 and admin V43. Both display billing status but do not create checkout sessions yet.
