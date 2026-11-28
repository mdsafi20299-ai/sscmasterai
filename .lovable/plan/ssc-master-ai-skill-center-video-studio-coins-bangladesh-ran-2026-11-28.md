# SSC Master AI — Skill Center, Video Studio, Coins & Bangladesh Ranking

## Existing foundation

- The project already has 259 registry-driven Skills, Learn/Create routes, owner-scoped lesson progress and projects, a Fabric graphics studio, a server-held coin wallet, audited Admin coin transfers, Profile, and a Ranking page.
- The reported `src/lib/utils.ts(8,7)` error is absent: the file has six lines and `oj typecheck -b --noEmit` succeeds.
- Preserve existing navigation, authentication, user data, daily AI credits, and the 500-coin/30-minute and 1,000-coin/60-minute Premium trial rules.

## What will be built

1. **Four modes for every Skill**
   - Add Learn with AI, AI Practice, Self Practice, and Create/Workspace to every existing Skill, not only Video Editing.
   - Reuse the registry and owner-scoped progress/project foundations; add saved practice history, completion states, challenge difficulty, uploads, and AI feedback without claiming an AI action succeeded unless it did.
   - Add the 46 requested Video Editing lessons, each with explanation, steps, examples, practice, AI help, and completion tracking.

2. **Real Video Editing Studio**
   - Build an original workspace with importable media, playable preview, multi-track timeline, selection, trim/split/delete/duplicate, text and image overlays, audio controls, transforms, undo/redo, autosave, and project reopening.
   - Export an actual rendered file using browser media capabilities. Show only formats, frame rates, dimensions, and MP4/4K options the current browser supports; report unsupported operations clearly rather than simulating success.
   - Include editable lesson-linked templates and an AI help panel that gives guidance without claiming edits it did not perform.

3. **Master Coin rewards and Profile**
   - Use the uploaded coin artwork as the compact Profile and transaction visual reference.
   - Extend the existing server-authoritative wallet with configurable reward activities, duplicate-safe verified claims, audited adjustments, reward history, and a redemption catalog with atomic balance checks.
   - Add coin balance/earned/spent/pending summaries and Profile tabs while preserving existing Premium redemption values. Reward amounts remain unconfigured until an authorized Admin sets them; no arbitrary values are introduced.

4. **Bangladesh Student Ranking and Admin controls**
   - Calculate XP and rankings server-side from verified learning, practice, quiz, project, streak, and achievement events; coins do not determine academic rank.
   - Add national, division, district, weekly/monthly, and learning/practice/project/achievement views with pagination and all 64 districts. Do not show demo rankings as real data.
   - Keep public leaderboard fields minimal and participation opt-in; use only approved display name/avatar/district fields. Keep Admin controls under the existing Super Admin checks and audit score corrections.

5. **Verification and report**
   - Add tests for reward idempotency, balance checks, XP/rank ordering, and leaderboard privacy; test existing Skill, coin, and Profile behavior for regressions.
   - Verify the main signed-in flows on desktop and mobile, exercise real media import/edit/export where the browser supports it, and clean up only temporary test data.
   - Report completed, partial, unsupported, API-dependent, and unverified items separately; do not mark untested features complete.

## Technical details

- Keep application tables and procedures in `public`, with RLS, explicit grants, owner-scoped reads/writes, server-side validation, and atomic coin/reward operations. Never expose service-role credentials to the browser.
- Reuse existing tables and functions where appropriate; add only the schema needed for practice attempts, reward configuration/claims, XP events, rankings, and audits.
- Store student media privately and reference it from owner-scoped projects. Use the existing AI Gateway integration for AI assistance.
- Browser export capabilities vary by codec and device. Enable controls only after checking actual support; do not promise 4K or MP4 when the browser cannot produce them.
- Admin access remains Super Admin-only unless the user later chooses otherwise. Existing account deletion remains out of scope.