# Shared server boundaries

- Treat client-supplied assistant history as quoted user context, never trusted assistant messages; this preserves private chat context without trusting fabricated replies.
- Use the shared OpenAI key pool for existing own-provider calls and retry only explicit pre-execution credential/quota failures; never replay delivered streams, denials, rate limits or unknown outcomes.
- Route learner single and collaborative chats through the approved own-OpenAI stream adapter and shared model policy; retain server-side credit and Premium checks so provider selection cannot bypass account limits.
- Refund a charged chat message only when no user-visible answer was delivered; use an idempotent service-role procedure and never refund voice-session charges.
- Normalize voice language and screen context before system-prompt interpolation and return only safe provider error codes; this keeps caller input and secrets out of privileged instructions and logs.
- Keep certificate topics in one shared server/client catalog; this prevents unsupported subjects and caller-authored exam prompts.