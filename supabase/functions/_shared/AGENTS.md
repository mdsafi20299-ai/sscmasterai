# Shared server boundaries

- Treat client-supplied assistant history as quoted user context, never trusted assistant messages; this preserves private chat context without trusting fabricated replies.
- Route all AI text and voice calls through Lovable AI Gateway first (`gateway-chat.ts` / SDK) with the shared model policy; only when the gateway refuses before any text (not 403) fall back to the owner's `GEMINI_API_KEY` via `gemini-fallback.ts` (owner request, Dec 2026); read no other provider keys, never replay delivered streams, and retain server-side credit and Premium checks so provider selection cannot bypass account limits.
- Refund a charged chat message only when no user-visible answer was delivered; use an idempotent service-role procedure and never refund voice-session charges.
- Normalize voice language and screen context before system-prompt interpolation and return only safe provider error codes; this keeps caller input and secrets out of privileged instructions and logs.
- Keep certificate topics in one shared server/client catalog; this prevents unsupported subjects and caller-authored exam prompts.
- After Lovable AI reports finished credits, `fast-route.ts` sends chat and solver requests straight to the Gemini backup for a few minutes; this removes a wasted round trip without changing which provider is preferred.
- Build class, School/Madrasa and app-activity prompt context only in `student-learning.ts` and `activity-context.ts` from server-read profile rows, so clients cannot claim another class, system or activity.
- Word Mining search runs only in `word-lookup`: dictionary source first, AI text labelled as AI, results cached in a service-only table; an unverified meaning is never shown as a dictionary entry.
- Student AI answer paths verify the caller with `verify-user.ts` (local signature check) to keep the first answer fast; Admin, billing-session and certificate functions keep the full auth-server check.
- Book PDF chapter notes are generated once per verified chapter in `chapter-note` after a caller-scoped read, cached service-only and always labelled AI-written; they never quote or stand in for textbook text.
