# SSC Master AI upgrade plan

## Goal
Implement the uploaded SSC Master AI upgrades in the existing application while preserving working features and stored data. The reported `src/lib/utils.ts(8,7)` diagnostic is not present in the checked file (it currently has six lines); verify with the project typecheck and only change it if a real error is reproduced.

## Work
1. **Daily AI allowance:** Raise the free-account limit from 50 to 100 user-entered grapheme characters per Bangladesh day. Update the server-authoritative credit calculation, displayed usage, error messages, and tests together. Keep Premium access tied to the current payment-verified active plan; do not activate access from a client action.
2. **Separate chat modes:** Keep ordinary chats in normal history. Add distinct Incognito and Temporary flows that do not enter normal history or saved memory, with clear session reset/expiry behavior and no client-side claim of server retention that is not implemented.
3. **AI Command Center and Home media:** Preserve existing catalogue navigation while providing task-specific destinations and honest unavailable states for integrations the project does not have. Upgrade the Home promotion area to support an ordered video playlist, user-controlled sound, loading/error states, and existing browser autoplay restrictions; keep the mobile Home layout intact.
4. **Admin Control Center:** Use the uploaded 15 categories and 204 listed options as the navigation structure, with distinct destinations, search, breadcrumbs, and responsive navigation. Connect only existing server-authorized data/actions; do not fabricate statistics or imply unsupported CRUD works. Preserve server-verified Admin roles, payment review, and audit/security rules.
5. **Desktop and mobile:** Add the requested desktop workspace/sidebar layouts while retaining existing mobile navigation and testing representative phone, tablet, and desktop sizes.
6. **Verification:** Add focused tests for the 100-character limit and mode separation, run relevant existing tests and typecheck, exercise key signed-in flows where available, inspect preview diagnostics, and report any unavailable API/backend capability without claiming it passed.

## Technical details
- Keep credit enforcement, deduplication, Premium entitlements, and Admin authorization on the server.
- If schema or stored-procedure changes are required, use additive migrations with explicit grants, RLS, and owner/admin policies; preserve existing user data.
- Never expose secrets, passwords, OTPs, or facial biometric templates. Any camera liveness challenge remains non-authoritative and must have an accessible alternative.
- Treat the uploaded age confirmation as profile information only, not an authentication factor.
