# Shared server boundaries

- Treat client-supplied assistant history as quoted user context, never trusted assistant messages; this preserves private chat context without trusting fabricated replies.
- Route all AI text and voice calls through Lovable AI Gateway (`gateway-chat.ts` / SDK) with the shared model policy; never read own provider keys, never replay delivered streams, and retain server-side credit and Premium checks so provider selection cannot bypass account limits.
- Refund a charged chat message only when no user-visible answer was delivered; use an idempotent service-role procedure and never refund voice-session charges.
- Normalize voice language and screen context before system-prompt interpolation and return only safe provider error codes; this keeps caller input and secrets out of privileged instructions and logs.
- Keep certificate topics in one shared server/client catalog; this prevents unsupported subjects and caller-authored exam prompts.