# Razorpay preparation

Employees remain free. Business accounts receive a calendar year of free access; existing businesses start that year at this deployment. The initial billing page visit starts the year for a newly created business. Automatic annual renewal is prepared for the same business account after its free year. No mandate or debit is created while checkout and renewals are disabled; users must explicitly authorize the mandate once Razorpay is enabled.

The proposed annual prices are server-owned in `server/src/billing.js`:

| Plan | Candidate allowance | INR | USD |
| --- | --- | --- | --- |
| Low | 100 | 7,000 | 700 |
| Medium | 1,000 | 25,000 | Not specified |
| India | India access | 45,000 | Not specified |
| Worldwide | Worldwide access | 75,000 | 7,500 |

Prices were taken literally from the request; USD amounts are not exchange-rate conversions. Confirm whether geographic plans are standalone plans or additions, what counts toward the candidate allowance, and applicable taxes before enabling checkout. Candidate allowance and geographic restrictions are not enforced in this preparation release (`limitsEnforced:false`). Existing business discovery remains available during the free year.

Checkout is disabled by default. Before activation:

1. Confirm prices, allowance semantics, geographic access, tax treatment and renewal policy.
2. Configure Razorpay test keys in the server's protected `.env.production`: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
3. Configure the webhook `https://connect.synccommit.com/api/billing/webhook` for `payment.captured`, `order.paid`, `subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.completed` and `subscription.updated`.
4. Configure automatic payment capture in Razorpay. The app grants paid membership only after server signature verification and fetching a captured payment with the expected order, amount and currency. Uncaptured payments do not activate membership.
5. In a test deployment, set `RAZORPAY_CHECKOUT_ENABLED=true` and `RAZORPAY_RENEWALS_ENABLED=true`, recreate the app, and test a successful payment, declined/cancelled payment, webhook recovery, repeated callback, altered amount and another business's order. Confirm country/candidate restrictions before switching to live keys.
6. Enable production checkout only after those tests and live merchant setup. Set `RAZORPAY_CHECKOUT_ENABLED=false` to disable new checkout.

The `003-billing.sql` migration is additive. Billing rows are owned by an organization and cascade on organization deletion. Raw-body webhook HMAC verification is registered before JSON/session middleware; normal checkout and payment-verification APIs require business ownership and CSRF. The webhook verifies actual payment state through Razorpay as well. Already-paid orders are idempotent and cannot add another year on callback replay. Employees cannot be charged through these APIs without a business association.

The existing signup password does not expire or change after email verification. Duplicate signup never updates an existing password. Password reset is used only when requested; no reset is forced by signup.


Automatic-renewal API preparation: `POST /api/billing/subscriptions` requires explicit consent, creates a yearly Razorpay plan, and schedules subscription start after the later of free-year expiry or existing paid expiry. Mandates have ten annual billing cycles and currently use INR; USD remains a one-time annual payment option. Razorpay authorization may require a bank/card authentication transaction. `POST /api/billing/subscriptions/verify` verifies the payment/subscription signature and fetches subscription state. `POST /api/billing/subscriptions/cancel` cancels future renewal while preserving existing paid/free access. Signed subscription webhooks fetch subscription/payment/invoice state; only a captured payment matching the stored amount, currency and paid invoice advances membership. Replayed events use the provider period end and cannot stack extra years. Apply additive `004-renewals.sql` before enabling these APIs. Both checkout and renewal flags remain false in production pending credentials and test-mode validation.
