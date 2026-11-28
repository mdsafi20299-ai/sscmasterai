# Plan: Complete the SSC Master AI Platform

Upgrade the existing project using the uploaded brief, preserving existing accounts, records, and working screens. Deliver the work in small, verifiable phases rather than one large change.

## Current baseline
- The reported `src/lib/utils.ts(8,7)` error is not present: the file has six lines, and `oj typecheck -b --noEmit` succeeds. No change to this helper is needed.
- Existing foundations include server-verified Super Admin access, owner-scoped profiles, coin transfers, payment review, profile preferences, chat history, and server-enforced AI usage. Keep and extend these rather than duplicating them.
- Existing AI usage is not yet aligned with the uploaded brief's 10 free messages × 10 credits. The brief's 100-credit daily allowance supersedes the older character-limit behavior.
- Build only real database-backed actions. Never expose passwords, private API keys, or trust client-side role/balance state; show provider integrations as disconnected until genuinely configured.

## Phases
1. **User security and Admin permissions** — Audit and complete the user directory and detail view, secure account-support workflows, role-based Admin permissions, and immutable action history. Keep password reset provider-led; never reveal an existing password.
2. **Coins, payments, and Premium** — Extend existing server-side operations with audited coin history, confirmed redemptions (500 coins = 30 minutes; 1,000 = 1 hour), automatic trial expiry, and payment status/history. A screenshot alone never verifies a payment.
3. **Admin operations and banners** — Make the dashboard and 20 Admin categories useful through real data and working authorized actions. Add dynamic banner publishing/scheduling and media controls where the existing storage supports them; metrics must be real, not placeholders.
4. **Admin AI and Profile** — Turn Admin AI into a constrained assistant for allowlisted searches and actions, with previews and confirmation before financial or destructive changes. Connect Profile shortcuts to existing screens and persisted preferences without duplicating features.
5. **Daily AI credits** — Replace the old daily character quota with 10 free messages at 10 credits each (100 credits/day), charged atomically on the server, protected from duplicate retries, and integrated with Premium limits and upgrade navigation.
6. **Parallel AI and safe response rendering** — Add configurable model slots and true concurrent backend requests with independent results, clear connection status, optional synthesis, and a single transparent default charge per user message. Render responses with safe Markdown, code/math formatting, and HTTP/HTTPS-only links.
7. **Verification** — Test real signed-in flows, role boundaries, billing/idempotency, privacy, provider failure handling, mobile/desktop layouts, and all relevant project tests. Report any provider setup or external capability that remains unavailable.

## Technical details
- Use existing Lovable Cloud functions and database procedures for privileged actions; use additive schema changes with grants, RLS, and role checks when required.
- Never grant access based on browser state. Never run unrestricted AI-generated SQL or present an unconfigured model as connected.
- Preserve existing pricing and integrations unless the brief explicitly changes them. Do not claim a phase complete until its real flow is verified.