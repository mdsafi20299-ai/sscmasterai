# SSC Master AI Learning Upgrade

## What will change
- Give the Always-On assistant an eye-blink/answer-state animation, RGB ring, Bengali voice replies, and a centered, viewport-safe action panel.
- Expand the 3D Learning Lab into the requested subject → chapter → topic flow. Reuse the real Three.js models already present, and provide live AI-led explanations, narration, synchronized subtitles, practice, bookmarks, and completion tracking without claiming missing animations or audio exist.
- Rework Word Mining into Basic, Pro, and Grammar tabs with searchable A–Z vocabulary, Useful/Advanced categories, pronunciation, practice, and the user-specified V0–V5 verb labels and Go example.
- Add admin-managed learning content and save student progress securely; keep Admin writes behind the existing verified Super Admin controls.
- Use original or AI-generated learning text rather than reproducing copyrighted textbook stories/poems. Keep the existing reported `utils.ts` TypeScript issue under verification.

## Implementation approach
1. Preserve existing route and design-system patterns; add/extend curriculum metadata and focused unit tests.
2. Build the dynamic lesson/player interactions and Word Mining libraries using the current chat, voice, and 3D facilities.
3. Connect published content and owner-scoped progress to Lovable Cloud with explicit RLS/grants; add an Admin screen gated by verified Super Admin access.
4. Add the requested assistant motion and centered panel, then verify key flows on phone and desktop and run focused tests.

## Technical details
- Reuse the existing React Three Fiber scenes and AI chat/voice functions; do not imply every lesson has a custom cinematic asset.
- Use server-verified Admin permissions and owner-scoped progress policies; no client-only role checks.
- Treat V0–V5 exactly as the user specified: Go, Go, Went, Gone, Goes, Going.
