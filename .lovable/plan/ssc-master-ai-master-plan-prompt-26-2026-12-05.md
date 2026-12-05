# SSC Master AI — Master Plan (prompt-26)

Two parts, built in this order: first the Voice Assistant fix (highest priority), then the Community social section.

## What I found in the current app

- The Android app (APK) does not ask for microphone or camera permission at all, so the mic cannot work there.
- Listening uses the browser's built-in speech recognition. It does not exist inside the Android app and in several browsers, so speech never turns into text and the assistant never answers.
- The speaking voice depends on outside voice providers; earlier tests hit their usage limit.
- The six character orbs are animated inside the Three-Line Menu today.
- "SSC COMMUNITY" on Home currently opens a generic AI topic page, not a real Community screen.

## Part A — Voice Assistant (fix first)

1. Real listening everywhere
   - Add microphone permission to the Android app.
   - Record the user's voice, send it to a secure server function that converts speech to text with the Lovable AI speech model (Bangla and English). Browser speech recognition stays only as a faster option where it exists.
   - Automatic end of sentence by silence detection; one mic session at a time; mic fully released on Stop / End.
2. Real answer: recognised text goes through the existing chat (same 10-credit voice session, same history thread). No fake text.
3. Real speaking: server voice per character; if the provider is busy, fall back to the device voice so the assistant always speaks, with a clear error if both fail.
4. Clear states: Listening, Thinking, Speaking, Error — each with its own orb animation (listening = clouds move with mic level, thinking = slow swirl, speaking = pulses with voice, idle = gentle float), smooth smoke/cloud motion as in your reference.
5. Three-Line Menu: six static, clean thumbnails, horizontal scroll, three visible at a time, no animation. Tap one → large animated orb on the main screen, name below, glowing Select button. Select activates that character and it greets with its own voice.
6. Greetings: keep the exact greetings you gave before (saved); the new ones in this brief were marked as examples.
7. Remove the "Select" preparation label, "প্রস্তুতি" and extra instruction blocks from the Voice screen.
8. Keep: fullscreen open, drag down to minimise into a floating orb, tap to reopen, no orb when voice is off, one chat thread per voice conversation with timestamps, dark/light mode.

## Part B — SSC Master AI Community screen

New real Community screen; the Home "SSC COMMUNITY" tile opens it. No other Home tile changes.

Header: "SSC MASTER AI COMMUNITY" — "Connect With SSC Master AI — Follow, Join & Stay Updated."

Cards (glass + white neumorphism, official logo colours, 1 column mobile, 2 tablet, 3 desktop):

1. WhatsApp Channel — Follow → opens the channel link; then "View Channel" to open again. No fake "Following" status.
2. Instagram @ssc_master_ai — Follow (profile), Message (ig.me DM, falls back to profile), Instagram QR Code (popup with your original QR image uncropped, username, scan instruction, Scan QR, Close).
3. Scan QR — asks camera permission, live scanner, opens Instagram if it is an Instagram QR, clear error otherwise, camera stops on close. Camera permission is added to the Android app.
4. TikTok @sscmasterai — Follow and Message (both open the profile; message is used there), Copy Link ("Profile Link Copied Successfully!" with fallback), Save Image (a new high-quality share card in your blue/black design with logo, name, handle, TikTok logo and a real QR generated from the exact TikTok link — saved to the device).
5. Facebook — Follow (profile), Message (m.me, falls back to profile).
6. Admin WhatsApp Support — SSC Master AI Admin, 01826080348, "Message Admin" opens wa.me/8801826080348 with "Hello SSC Master AI Admin, I need assistance." (editable before sending).

## Testing

- Every Community button checked in the preview browser (links, copy, popup, image save, camera-denied path).
- Voice: speech-to-text server function tested with a recorded Bangla/English sample, answer and spoken reply checked end to end; static menu thumbnails, select, minimise/reopen, dark/light checked.
- What cannot be confirmed here: a real phone microphone and real QR scanning with a camera — I will say so clearly; you test on your phone after an updated APK build.

## Technical details

- Android: add RECORD_AUDIO, MODIFY_AUDIO_SETTINGS, CAMERA to AndroidManifest; Capacitor WebView grants getUserMedia once runtime permission is accepted.
- New edge function `voice-transcribe` (authenticated, size-limited audio, AI Gateway transcription model), no audio stored.
- VAD via AnalyserNode RMS on the existing mic stream; MediaRecorder chunks; shared `useVoiceCapture` hook replaces direct SpeechRecognition dependency in ChatPage.
- TTS: keep tts function, add client fallback to speechSynthesis with persona pitch/rate.
- CloudVoiceOrb gets `static` prop for menu thumbnails and `state` driven animation variants.
- New route `/community`, `CommunityPage` + `src/data/communityLinks.ts`; QR image uploaded as CDN asset; QR generation with `qrcode`, scanning with `jsqr` (or BarcodeDetector when available); share card exported via canvas to PNG download / native share in APK.
- External links open with target _blank; note: inside the Lovable editor preview, WhatsApp/Instagram/Facebook may show "blocked" — that is the preview frame, they open normally on the published app and APK.
