# Full-screen Voice Assistant — Step 22

## What will change
- Add a blue voice-assistant button to the Ask Bar and a separate, responsive full-screen assistant with a continuously moving blue/white orb and clear idle, listening, thinking, and speaking states.
- Reuse the current authenticated chat flow for text and recognized speech so every user turn keeps existing model access, a single server-side credit deduction, and current chat-history/privacy behavior. Store transcript text only, never microphone recordings.
- Add Bangla/English selection, supported voice gender, speed, volume, automatic speech, real microphone level, speech playback level, interruption/close cleanup, a settings panel, and conversation/history menu.
- Add a Super Admin voice-credit control to the existing AI Configuration page. Preserve the current 10-credit price as the initial setting and enforce its configured value server-side.

## Implementation details
- Keep the feature in the existing React/Vite app; do not migrate frameworks or create a second AI conversation backend.
- Use browser speech recognition for live input and the existing authenticated TTS service with device speech fallback. The chat request remains the source of truth for AI replies, Premium access, message credits, and deduplication.
- Keep transcript persistence in existing owner-scoped chat history; respect Temporary/Incognito privacy and explicitly request microphone access only after a user action.
- Add the voice price to the existing admin AI configuration flow and a server-validated setting used by both standard and parallel chat paths.

## Verification
- Add focused tests for voice settings/history selection and the 10-credit default/charge behavior.
- Run the affected tests, project typecheck, and preview build; inspect phone and desktop layouts.
- Do not claim microphone or live audio success unless an actual audio device and successful provider response are available.