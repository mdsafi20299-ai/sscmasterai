# Prompt 24 verification

- Removed credit balance/history section from the package view; 7 coin buttons and 4 money buttons.
- Owner prices: 100 credits ৳20; 120 ৳25; 150 ৳30; 200 ৳35. 10/20/50 are coin-only. Existing coin exchange unchanged.
- Authenticated payment submission read back from owner-scoped records; disposable Super Admin completed the existing camera-unavailable/age/server-role verification and approved a test 100-credit request. Wallet readback showed 100. Temporary role removed.
- Authenticated RPC checks confirmed all four prices and duplicate requests. Non-admin review rejected; direct status update changed zero rows, leaving all four pending requests unchanged.
- Mobile 384×636: menu balance fits at x=12..333; animated artwork visible in both themes. Persona tap previews without selecting; Select commits. Downward drag minimizes; Close removes mini orb. Desktop 1280×1800: visible, rendered cloud canvas.
- Real voice-screen typed question `২+২ কত? শুধু সংখ্যাটি বলো।` returned `৪` in shared Chat, and latest owner-scoped cloud thread had the voice title. No second transcript store.
- 31 focused tests passed; current preview build OK; reported `src/routes/__root.tsx` and injected Window property do not exist.
- Audible TTS/microphone remain unverified; audio was stubbed only for presentation checks. Removed pre-answer TTS delay; model latency cannot be guaranteed at 2–3 seconds.
- Project memory mount was temporarily unavailable, so new money prices could not be saved to persistent memory this turn. This review records the supplied values, not an architecture rule.