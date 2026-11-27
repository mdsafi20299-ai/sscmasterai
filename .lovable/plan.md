# SSC Master AI: Question Solver and Secure Admin

The current `src/lib/utils.ts` has only six lines, so the reported line-8 type error is not present in this checkout. The Home refinements from the uploaded instructions are already implemented and verified on a mobile viewport.

## Work to build

1. **Question solver:** Add a student-facing page that accepts typed questions or a selected image, then returns a clear Bengali, step-by-step solution. Keep image handling temporary, validate file type and size, and show retry/error states without losing the question.
2. **Registration and login:** Preserve the existing registration fields, route successful registration to Login or email-confirmation guidance, and use the registered email as the authentication credential. Remove public name-and-batch email lookup, which currently lets anonymous callers request an account email. Add a public password-recovery page and keep passwords only in the authentication provider.
3. **Super Admin security:** Remove hard-coded identity checks and client-storage authorization. Gate every Admin route and operation with the protected `user_roles` table and server-side checks. The current database has no `super_admin` role rows, so provision the initial role only for an existing, verified account; never grant it from a browser form or uploaded password.
4. **Camera and age flow:** If retained, make camera interaction local and temporary, stop tracks immediately, save or transmit no images, and provide an alternative. Camera movement, blinking, and age confirmation must never grant Admin privileges; the server role remains authoritative.
5. **Admin dashboard:** Route the authorized account to `/admin/dashboard`, expand the existing catalogue toward the requested modules, and make each shown metric/action use existing real data or a clearly unavailable state. Do not invent counts or use browser storage as a source of authority.
6. **Verification:** Validate unauthorized access, password recovery, account flows, the question solver with text and image, Admin route protection, existing Home flows, and mobile/desktop layouts. Do not claim real account sign-in until a verified session is available.

## Technical details

- Use `@lovable.dev/ai-gateway` from a server-side Edge Function for the solver. Install and verify the SDK, discover an eligible workspace model, generate its types, and follow the model's typed request contract before the first inference. Never expose private keys in browser code.
- Store profile fields only after the pending profile-data answer. If approved, use a `public.profiles` table with owner-scoped RLS; keep administrator roles in `public.user_roles`.
- Apply schema changes through Lovable Database migrations, with grants before RLS policies. Regenerate database types after migrations.
- Use real account credentials only in the user's own browser; do not reuse or store the private values included in the upload.

## Waiting on

- The profile-data question is open; profile schema changes depend on that answer.
- Initial Admin access depends on the designated account existing and being verified. The current database has no Super Admin role row, so the Admin flow cannot be truthfully tested before that account is provisioned.