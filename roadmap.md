# Roadmap

## Current request — prompt-108 onboarding, learning and media flows
- [x] Kept Class selection in registration and moved School/Madrasa choice to the signed-in onboarding prompt; the saved choice is one-time, and unset education scope receives no School fallback for books, PDFs, Board questions or education certificates.
- [x] Reworked 3D Learning Lab navigation around the learner's scoped published books and verified chapters; chapter-only and chapter/topic paths stay distinct, unsupported topics show an honest empty state, and only the eight existing demos are offered.
- [x] Added strict YouTube-link parsing for Admin song additions and MCQ/CQ format selection when Admin uploads Board PDFs; existing math rendering remains KaTeX-enabled.
- [x] Deployed the changed chat, parallel-chat, solver, voice-assistant and certificate functions. MCP deployment is withheld until Publish.
- [x] Signed-in preview showed the Profile account controls and School/Madrasa gate in 3D Learning Lab; published-site checks opened the banner controls, Skills summary, Song and Reels.
- [x] 46 focused tests passed across 10 files; `oj typecheck -b --noEmit` passed. The reported `src/lib/utils.ts(8,7)` issue is absent (the file has six lines); `src/routes/__root.tsx` is also absent.
- [ ] Publish the updated website to make its UI and MCP changes live. The current published Home carousel is showing active Admin promotion slides ahead of the local feature catalogue; decide whether that ordering should change.
- [ ] Add verified chapter/topic and authorized PDF content when source material is available; none is currently published. Verify speech-synchronized voice activity on a physical microphone-enabled device.

## Current request — prompt-104 publishing, PDF, MCP and founder
- [x] Added MCP & Plugins to the Chat three-line menu and Ask Bar tools; manifest extraction confirms four read-only tools: books, exams, AI Collection and certificates. OAuth server checks found no configuration issue.
- [x] Added Super Admin-only authorized guide/board PDF upload, class-scoped private storage and student PDF open/download actions. Actual Admin upload/readback still needs an authorized Super Admin session; no PDFs are published yet.
- [x] Removed alphabet badges from the 14-page SSC Master AI PDF Guide, added direct icons and working-feature documentation; downloaded and visually checked every page for clipping/overflow.
- [x] Enabled single-dollar Streamdown math, normalized LaTeX delimiters and routed Chat, Test Paper, Book Options, Exam, Model Test and Certificate Exam question content through math-aware renderers; browser shows KaTeX without raw dollar delimiters.
- [x] Added the owner-supplied, Super Admin-editable Safi Shekh Founder Profile under About Us, with concept labels and no fake portrait or invented achievements.
- [x] Checked all 79 Class 6/7/9 books at desktop and all 79 again on mobile: no crashes; every book currently has zero published chapter/topic panels, so the honest empty state remains.
- [x] Request starts immediately; with the five-second first-visit splash excluded, a mocked fast answer appeared in 2.12 seconds with the Thinking state and KaTeX visible. Real provider latency remains variable.
- [x] All 107 test files / 416 tests pass; latest preview build is OK; basic security scan found no issue.
- [x] Fixed the critical class-self-upgrade finding: students set Class and School/Madrasa once, later changes need an audited Super Admin action; a live attempt to change Class 6 → 10 was rejected.
- [ ] Publish the app and verify the new published MCP revision; an external client connection remains a separate user action.
- [ ] Add authentic guide/board PDFs only after the owner supplies or confirms authorized source files; do not copy publisher PDFs from the internet without permission.

## Current request — prompt-101 voice blink and book artwork
- [x] Share a tested real-audio onset signal between the voice smoke and heartbeat: sharp speech rises brighten the inner mist and flash the ECG core/ring; steady levels do not fake a new syllable.
- [x] Signed-in 384×800 preview opened the voice assistant with both orb and heartbeat visible; heartbeat frames changed continuously, with no browser runtime or console errors. The idle orb's continuous movement was already confirmed in prompt-100.
- [x] Check the reported `src/lib/utils.ts(8,7)` issue: the current file has six lines, and the latest preview build is OK.
- [x] Created distinct cover artwork for the confirmed all-books scope; each title keeps its own illustration and localized title overlay.
- [ ] Verify speech-synchronized blinking with real microphone/audio on a physical device.

## Current request — approved Master Plan, prompts 95/98/99/100
- [x] Six generated book-cover artworks mapped by subject through Lovable asset pointers; browser preview shows each cover retaining its localized title, class badge, and distinct layout/pattern.
- [x] Voice Orb gained denser layered mist; mobile preview confirmed the idle orb visibly changed across 90 animation frames, with heartbeat/status layout intact.
- [x] Softer spring timing added to the Chat assistant-logo fly-up; a live send animation was not independently confirmed this turn.
- [x] Global shell, desktop navigation, mobile glass navigation, book cards, and Admin Login received a shared semantic-token visual treatment.
- [x] Gemini fallback, a real Bengali Chat answer, Like/Save → Profile → AI Collection, and a live Question Solver result were verified in the earlier implementation turn.
- [x] Checked the refreshed Admin Login at 1280×1800; the Chat fly-up's actual send transition remains unverified.
- [ ] Authentic Test Paper / Model Test content waits for the owner's source files; no questions will be fabricated.
- [ ] Super Admin bootstrap waits for the owner's approved private email and a confirmed adult account; no static password or underage Admin.
- [ ] Speaking/listening response needs a real device with microphone and audio output.
- [ ] External MCP tools need app Publish and an explicit connector connection.

## Current request — prompt-92 living voice orb
- [x] Clouds inside the voice ball move on their own when idle (two layers in different directions, soft light waves) and faster/brighter with real mic and voice levels (checked in browser: the ball changes on its own).
- [x] Heartbeat line blinks and sends a ring on each spoken sound, following real audio — on the voice screen and the floating bubble (bubble now gets real mic and voice levels too).
- [x] Removed the bottom speaker, repeat, Voice ON/OFF and Premium row; +, input, mic and close kept (checked in browser).
- [ ] Motion with real speech — needs a real phone with microphone and working AI voice (AI credits still finished).

## Current request — prompt-91 AI repair + voice heartbeat
- [x] AI audit: the app's AI service still refuses every request with "Not enough credits" (rechecked 14:15 UTC Dec 14). The workspace only has daily building credits (4.45), which cannot pay for AI answers; code, key and model names are fine.
- [ ] Real AI answers + Like → AI Collection check — wait for the workspace owner to add paid credits (top-up or plan credits).
- [x] Voice assistant screen and floating voice bubble (panel and label under the bubble): status words replaced by a living heartbeat (core pulse, beat rings, flowing wave, particles) that follows microphone and voice levels; checked in the browser.

## Current request — prompt-89 book screens + AI
- [x] Test Paper: all books as logo cards; a book opens its papers as SSC Master AI paper-style pages, AI Summarize below (checked in browser; no published papers yet, so pages show only once Admin publishes one).
- [x] Exam: separate screens বই → অধ্যায় → টপিক → settings (checked in browser).
- [x] 3D Learning Lab: separate screens বই → অধ্যায় → টপিক → 3D model; books without models say so (checked in browser).
- [ ] Real AI answers — AI service still reports credits finished (rechecked 06:35 UTC); only the workspace owner can top up. A new key would not help.

## Current request — prompt-88 answer credits and actions
- [x] Like, Save, Download, Copy, Share and three-dot buttons on every finished AI answer (checked in browser).
- [x] Three-dot menu: AI Answer Credits (cost per answer, balance), Buy credits, Speak, Copy, Share, Download, open AI Collection; menu stays on screen (checked in browser).
- [x] Same buttons and menu on AI Question Solver (marked as not using student credits), Language Learning, Application Writer, Prompt Generator, Test Paper AI analysis and AI lessons; only Chat checked in the browser (others need a real AI answer).
- [ ] Real AI answers — AI service still reports credits finished (rechecked 06:15 UTC); the workspace owner must top up.

## Current request — prompt-87 finish remaining checks
- [x] Open Home → Future Skills Hub signed in and reproduce all 22 cards; fix category grouping that changed the approved order.
- [x] Verified all 22 cards in approved order at 384px and 1280px, search retains order, Web Development opens its real destination, no desktop horizontal overflow; 16 Skill/AI Collection/action tests pass and preview build OK. Test conversation deleted and empty account history confirmed.
- [x] Send one real Bengali question from signed-in Chat: AI reports service credits exhausted; workspace aggregate daily credits do not establish AI runtime funding.
- [ ] Real AI answer, Like → Profile → AI Collection, and voice-synchronized motion — blocked by the AI service credit error; physical microphone/audio also needs a real device.

## Current request — prompt-86 Master Plan (approved)
- [x] AI Chat: brain icon and text removed; assistant logo in the centre flies up beside the title on first send (checked in browser).
- [x] Bubble assistant: dark ring removed, mouth moves with the voice; voice ball: smoke removed, glows with voice, stretches when dragged.
- [x] Microphone: a granted permission is read on open so voice starts without asking again.
- [x] Exams saved to the account; "আবার অনুশীলন" from saved questions, missed ones first (checked in browser).
- [x] Student Ranking nameplate (photo, XP, Master Coin) and serial exam list with date/time (checked in browser).
- [x] Desktop side menu on AI Chat, Premium, Profile, Books and every other screen (checked at 1280px).
- [x] Unique logo for every book (33 of 33 distinct for Class 9, checked in browser); Reels screen larger; share image set to the promo picture.
- [x] 22 Master Skills order still matches the approved list (test passes).
- [x] Outside AI assistants (MCP): read-only books, exam results, AI Collection with sign-in approval page — needs Publish to go live.
- [x] Fixed crashes: bubble face and 3D Learning Lab no longer crash in the preview.
- [ ] Real AI answers + Like → AI Collection check — wait for the workspace owner to add AI credits.

## Current request — prompt-85 finish leftover work
- [x] Chat: pick up to 10 photos at once (gallery), remove any one, all sent with the question; checked in the browser with 12 picked → 10 kept.
- [x] Same 10-photo limit in AI Question Solver (checked in the browser) and AI task screens that hand photos to chat.
- [x] Desktop Home checked signed in at 1280px: header with email, sidebar groups, hero, time chips, filters, cards and active Home pill.
- [ ] Real AI answers, then Like → Profile → AI Collection check — wait for the workspace owner to add AI credits.
- [x] Orb "smoke/marks" removal, MCP/plugin and saved exam question bank implemented under prompt-86; external MCP requires publishing.

## Current request — prompt-81 Lovable AI switch + system repair Master Plan
- [x] Rotate the project's Lovable AI key.
- [x] Move Chat, group chat, voice assistant and voice playback from the 15 own OpenAI keys to Lovable AI; remove all 15 OpenAI keys.
- [x] Real test question through Chat and voice: Lovable AI answers "AI credits finished" (402); the student's daily credit is refunded (stays 0 used).
- [ ] Real AI answers wait for a workspace owner/admin to top up AI credits (rechecked 07:55 UTC: still 402). Extra Lovable API keys would not help: one managed key per project, all billed to the same workspace credits.
- [x] Voice typing and Admin AI now say "AI credits finished" instead of a generic error (voice typing checked live: 402 with the credits message).
- [ ] prompt-82 A–Z plan: real-answer check of Like/Save/Download, orb animation, image generation, Grammar/Question engines, MCP/plugins, Admin, Reels/voice phases — after credits return and owner approval.
- [ ] Phase 2 orb repair (no smoke, no black ring, honest state animations) — waits for owner approval of the audit plan.
- [ ] Phase 3–4 Admin sign-in, dashboard, permitted chat-history monitoring with live updates — waits for approval and a real Super Admin account (none exists yet).
- [ ] Phase 5–9 chat history/memory check, module check, security check, full tests.

## Current request — prompt-80 chat without balance, collection filters and log
- [x] Recheck AI keys: all 15 OpenAI keys and workspace AI credits are still empty, so real answers cannot return yet.
- [x] Chat still accepts questions with no balance: the question is shown, saved to the account, and an honest "balance finished" reply appears (checked in the browser).
- [x] AI Collection: filter by time (today / 7 / 30 days), question type and subject; sort newest, oldest or A–Z; shows the asked question.
- [x] Profile → AI Collection log: every add/remove with time and the account that did it.
- [ ] Like/Save on a real AI answer waits for the owner to add AI credit.

## Current request — prompt-79 AI reply + Like/Save/Download collection
- [x] Find why AI stopped replying: all 15 saved OpenAI keys report an empty credit balance, and workspace AI credits are also empty.
- [x] Treat OpenAI "credit balance exhausted" as quota exhaustion so every key is tried and students see an honest message instead of "rate limit".
- [x] Make answer action buttons smaller; Like, Save and Download now store the answer in Profile → AI Collection (owner-only, no duplicates).
- [x] Language Learning and Application Writer Save/Download also store in AI Collection.
- [ ] AI replies resume only after the owner adds credit to an OpenAI key or tops up workspace AI credits.

## Current request — selected security fixes
- [x] Verify the reported `src/lib/utils.ts` issue is not present; the file has no line 8 or number-to-string assignment.
- [x] Replace admin practice-evidence bearer links with a no-store response that rechecks Super Admin access and verifies the file belongs to the current claim.
- [x] Disable revoked-certificate PNG/PDF downloads and file sharing, and recheck current server status before each valid export.
- [x] Run 2 Edge Function tests and 4 client tests; deploy the evidence reader and confirm invalid authorization receives 401.
- [x] Mark only the two selected findings fixed; latest findings results show no active findings.
- [ ] Full Super Admin readback and a real revoked-certificate export attempt remain unavailable because there are no Super Admin roles.

## Current request — prompt-67 master security, AI and voice plan
- [x] Read the uploaded prompt, inspect security/chat/voice/learning paths, and present the Bengali Master Plan; the owner approved implementation.
- [x] Confirm the reported `utils.ts` line-8 type error is absent from the source.
- [x] Require a different Super Admin to approve coin-price decreases and prevent certificate self-restoration; apply migrations and record the approved rules.
- [x] Persist Chat response outcome, show Copy/Share only for complete replies, and restore the draft and attachment after failure.
- [x] Add honest idle/error/pause voice-orb states, repeat/mute controls, a separate Voice ON/OFF switch, and picker artwork cropping.
- [x] Add the dedicated step-by-step Grammar Rules screen and count only currently valid server-issued certificates; XP alone does not count as an award.
- [x] Run 73 focused tests, verify the preview build, and check Grammar, light-mode persona artwork, Chat Command Center and Voice Panel at 384px with no horizontal overflow or runtime errors.
- [x] Verify mocked Temporary Chat response, Copy, and Share clipboard fallback; the disposable test account remained at 100/100 credits with 0 used.
- [x] Basic security checks found no active issues; mark only the two selected findings fixed through the security finding manager. A deep code scan was not run.
- [ ] Implement the separate 100 Education / 100 Skills verified-achievement tracks only after source-backed assessment content and the owner's achievement criteria are available; client-editable progress and XP are not proof.
- [ ] Live AI success, physical microphone/speaker behavior, signup-email delivery, and actual Super Admin approval/readback remain unverified; no AI retry or key rotation was used.
- [ ] Authentic board papers and Skill exams remain blocked because the owner supplied no source files; do not fabricate them.

## Current request — prompt-66 system recovery and upgrade
- [x] Recheck `src/lib/utils.ts`: it has six lines, so the reported line 8/type mismatch is absent; the latest preview build is OK.
- [x] Send one real table-format question through AI Chat; the provider returned `rate_limited`, so no live AI table or prompt card could be rendered; local UI rendering was verified separately.
- [x] Send one real request through Prompt Generator; the provider returned HTTP 429 and the page showed only a generic failure.
- [x] Make Prompt Generator distinguish provider rate limits, keep failures out of successful result actions, and add status-classification tests; do not retry or rotate keys to evade provider limits.
- [x] Prevent duplicate automatic Prompt Generator requests across remounts; one simulated 429 request was observed after the fix.
- [x] Verify table, Prompt Card, Copy, and Share fallback visually in main Chat and Prompt Generator with local-only test responses; these are UI checks, not live model answers.
- [x] Restore one chat charge idempotently when a provider failure returns no user-visible answer; preserve successful chat/voice-session billing and refresh the displayed balance. A post-deploy live Prompt Generator 429 produced one request, and the database marked that request refunded.
- [x] Show Admin model health from actual execution records only; three focused tests pass. Authorized Super Admin visual readback remains unverified.
- [x] Paginate Reels in 50-item batches and restart the real feed only after available pages are exhausted; no duplicate rows are created.
- [x] Replace the former 18-card view with the exact 22 approved Skill categories, distinct shared courses and certificate subjects; 22 cards verified on mobile.
- [x] Add immutable owner-scoped question history with fingerprints, RLS and least-privilege access; a signed-in test saved and read records back, then the test records were removed.
- [x] Add MCQ/CQ/SQ generation controls, topic/difficulty/pattern selection, output validation and per-user near-duplicate filtering; five focused tests pass.
- [x] Add a subject-first Test Paper viewer and AI summary flow that accepts only published, verified source records. The live database has no published question-bank papers, so the empty state was verified and no paper was invented.
- [ ] Choose which verified activities count toward the separate 100 Education and 100 Skills achievements; owner answer is pending, so achievement issuance remains unchanged.
- [ ] Verify published-paper viewing and summarization after Admin content exists; the current question bank is empty.
- [ ] Verify a successful live AI response/summary after provider capacity returns; the last live request returned 429 and no retry/key rotation was used.
- [ ] Verify Admin model-health readback with an authorized Super Admin and physical microphone/speaker behavior on a real device.

## Current request — prompt-64/65 Bengali master plan
- [x] Read both uploads, present the complete Bengali master plan and receive approval; no promise of waived costs or provider-limit bypass.
- [x] Verify the reported hook issue: current source has named imports, the mobile regression test passes, and current preview build is OK.
- [x] Add exactly 2,000 Useful and 5,000 Advanced real source-derived English–Bengali entries, independent editable licensed JSON, frequency order, bilingual search, alphabet/category filters and incremental display. Full editorial review of every translation is not claimed.
- [x] Add device-first sequential English/Bengali audio controls with loading/playing/error/stop states and authenticated fallback; queue/cancellation tests pass. Physical audio remains unverified.
- [x] Add shared Grammar Words and 34 rule lessons with practice, clues, substitution and Right Form; Home Education and desktop navigation use the same Rules destination. Verified correct Go forms and real practice grading on mobile/desktop.
- [x] Reproduce and fix the voice-preview crash caused by injected DOM tags reaching Three objects. Confirm nonblank canvas and time-separated pixel changes; selection introductions require explicit checkbox consent, silent selection remains available.
- [x] Replace viewer-signed social links with authenticated per-request bytes; enforce blocks on post/story rows. Two test identities verified public/follower/block/hidden access, owner-only edits, direct-link denial and actual image readback through the UI; test records/files cleaned.
- [x] Mark only the two new actually repaired findings fixed (crafted-link freeze and reusable follower media links). Previously selected three findings are absent from current results.
- [x] Run 63 focused learning/voice/chat/Skill tests plus 26 focused mobile/Admin/social regression tests; latest preview build is OK.
- [x] The earlier same-price rule remains: Super Admin purchases use the shared package price. Later approved prompt-67 security rules now require independent review for coin-price decreases.
- [x] The earlier own-certificate-restore approval was superseded by prompt-67: a different Super Admin must review restoration.
- [ ] Live completed AI response and physical microphone/speaker checks — waiting for provider capacity and real device. AI nonresponse repair is explicitly outside this approved scope.
- [ ] Fresh email signup confirmation delivery, actual Super Admin readback and full 18-workspace end-to-end audit — need email receipt/Super Admin session; registry/workspace tests passed but not all real-user paths were exercised.

## Selected security findings — 2026-12-07
- [x] Validate certificate exam topics against the shared catalog and keep them out of server instructions; deploy and test the function.
- [x] Use fixed approved speech-language guidance instead of caller-supplied locale text; deploy and test the function.
- [x] Recheck Home banner schedule on each media request so withdrawn media stops loading immediately; deploy and test the function. No active banner exists for a full media-playback check.
- [x] Return payment evidence only through a fresh Super Admin check, without reusable storage links; deploy and test the function. A Super Admin session was unavailable for image readback.
- [x] Require confirmed email before allowlisted Super Admin bootstrap; owner approved email verification.
- [x] Keep Reels profile cards visible to all signed-in users and editable only by their owner.
- [x] Keep public social media files visible to signed-in users while protecting private stories, drafts and inbox files.

## Approved request — 18 Master Skills & Desktop Experience
- [x] Reconcile the approved Master Plan with the existing registry, shared four-action Skill flow, project persistence, and dedicated Graphics/Video studios.
- [x] Resolve the 18 requested Skills to distinct existing published canonical IDs; reuse the full Vibe Coding, Affiliate Marketing and Online Marketing curricula without duplicating learner progress.
- [x] Add the branded 18-Skill view, category filters, search, full 467-Skill catalogue toggle, owner-scoped progress bars and Continue routing; keep unpublished entries suppressed.
- [x] Add tailored workspace profiles and safe tools for all 18 Skills; reuse Graphics/Video studios, add UI wireframe, motion, SEO, affiliate, sample-sheet and mobile-flow previews, and retain non-executing code and defensive cyber boundaries.
- [x] Add direct matching Skill Certificate exam links and align Home Vibe/Marketing banners and shortcuts with the existing full A–Z courses.
- [x] Verify signed-in project save/readback/export, saved-lesson Continue routing, certificate subject preselection, 18 cards, desktop six-column Home, tablet/mobile grids, search, no horizontal overflow, 22 focused tests, type-check and preview build OK. Real external publishing and arbitrary code execution remain deliberately simulated/unavailable.

## Current request — prompt-47
- [x] Replace React namespace references in the mobile hook with explicit imports; resize and listener cleanup test passes, preview build OK.
- [x] Reduce Home artwork to 2:1 and its description spacing; reduce active timer to 132×36 with draggable time, pause/play and refresh. Signed-in start/countdown/reset verified, no mobile overflow.
- [x] Put Featured A–Z Programs first; signed-in Vibe Coding, Video Editing, Affiliate Marketing and Online Marketing destinations verified.
- [x] Review current security findings; downgrade caller-authored assistant history to explicitly untrusted user context in all four chat paths, constrain voice system language/screen, and remove raw provider error details. Five functions deploy and Deno check passes.
- [x] Secure form saved all 15 OpenAI slots; existing OpenAI voice/TTS use bounded sequential fallback only for invalid credentials or explicit exhausted quota, never policy/rate/network/ambiguous failures. Existing general-chat models unchanged.
- [ ] Live OpenAI answer blocked: authenticated request returned 429 rate_limited; keys being stored does not establish available capacity. Same-project keys share quota.
- [ ] Five quick-scan findings remain: intended signed-in music metadata, Reels profiles/follows and visibility-authorized media. Reels audience decision requested; no privacy rules weakened and no findings dismissed.
- [x] 75 test files / 278 tests pass; signed-in phone timer and four Skill destinations open without runtime errors.
- [x] Banner artwork/description readable at 384×371 and 1600×900, images fully load and automatic progression works; no horizontal overflow.
- [ ] Continue the unfinished Master Plan studio phases listed below; do not mark device/source/provider-dependent phases complete.

## Current request — prompt-46 Home labels and completion
- [x] Recheck the reported hook TS2686: the file imports React and contains none of the quoted injected text; preview build is clean.
- [x] Supersede the text-free artwork preference: bake each feature name into all 15 existing images, retaining matching app descriptions.
- [x] Place a Notification-sized timer icon directly below Notification; clicking opens all four time options. Keep the active draggable timer.
- [x] Move the main-feature heading completely below the mobile header and add its desktop counterpart.
- [x] Reuse the 467-Skill registry and all four A–Z programs; existing lessons and progress remain intact.
- [x] Verify all 15 labeled image/description matches, sequential wraparound helper, real-time automatic progression, and desktop sizing. Notification/timer size and below-header heading checked at 384×636; four mastery destinations opened in a signed-in test account.
- [x] Verify explicit All Model/single-model selection in the signed-in picker; 72 test files / 269 tests pass and preview build OK. Live billed inference remains unverified.
- [ ] Continue remaining unblocked studio/menu modules from the approved plan; this is unfinished implementation, not a source/device blocker.

## Unified Master Plan — prompt-45 and attached briefs
- [x] Read the uploaded Home screenshots, prompts 35/42/43/45, and the full Skills brief; compare against the existing plan archive and roadmap.
- [x] Present the consolidated Master Plan; the user approved it.
- [x] Move Home timer choices below Notification, create a draggable active timer bubble, move data-backed filters to Questions, and set desktop grid breakpoints. Guest preview verified timer dragging, six desktop columns, Question controls, and the Revision shortcut; timer duration and skill-registry tests pass.
- [x] Add all 310 source entries from the two uploaded Skills inventories (canonicalized to 467 registry items) and four featured A–Z curricula (34/36/34/37 modules), without deleting existing learning progress.
- [x] Generate and add 15 text-free Home banner images with separate feature titles, uploaded as optimized WebP assets; desktop/mobile previews verified image loading, slide navigation, Voice Assistant destination, and no horizontal overflow.
- [x] Add explicit All Model/single-model routing while retaining existing server-side Prova and Super Vision access rules; live paid inference verification still needs available model credits.
- [ ] Continue remaining approved phases in order; hold work that needs verified textbook/music sources, Android tools/device, confirmed Super Admin, model credits, or the listed owner decisions.

## Security scan follow-through — deep scan 2026-12-06
- [x] The reported `src/lib/utils.ts` line 8 and `src/hooks/use-mobile.tsx` UMD-global errors are absent: utils is six lines and the hook imports React. Latest build is OK.
- [x] Exam report PDF: question wording, options, explanations, subject, chapter and student name are HTML-escaped before the report node is built. New shared escape helper with four tests.
- [x] Home banner media: signed links now expire in 5 minutes instead of 1 hour, so a withdrawn banner stops opening soon after it is withdrawn.
- [x] Chat and voice-assistant reject a transcript whose last turn is a caller-authored assistant reply; parallel-chat and admin chat already required the user's own message last.
- [x] Reels likes: a signed-in user now sees only their own likes plus likes on published videos; likes on drafts or removed videos are no longer readable by others.
- [ ] Remaining scan items are the app's own design and need the owner's decision: Reels profile cards, follower counts and likes being visible to signed-in users; the music album and singer catalogue being browsable by signed-in users; Reels avatars being readable by signed-in users. The credit package price list finding was dismissed as info-level because the purchase screen needs it.
- [x] Caller-supplied prior assistant turns no longer receive trusted assistant roles in chat, parallel-chat, admin-ai-chat or voice-assistant; retain quoted unverified context without storing Temporary/Incognito history.

## prompt-35/38 — Previous-request follow-through
- [x] Re-read both uploaded references and the Skill/Desktop brief; current hook imports React and utils has six lines; reported errors are not present in the latest build.
- [x] English Select Class/Roll Number fields; public Privacy Policy and Terms links from registration and Profile; correct outdated profile privacy descriptions.
- [x] Add missing desktop learning/Skill shortcuts, using existing destinations (Online Marketing opens the existing Digital Marketing program, not a new independent curriculum).
- [x] Add the supplied second image to Community with an actual download action; do not treat artwork's unverified claims as new application data.
- [x] Complete the Skills inventory/program additions and move the Home timer and filters as part of the approved Master Plan work; the remaining banner and All Model tasks are tracked above.
- [ ] Configure the uploaded image as social/search metadata once an approved absolute HTTPS image URL is provided; current static metadata remains unchanged.
- [ ] Verify email-confirmed signup/login with an actual confirmed account; consent-link testing does not verify account creation.
- [ ] Audio-only background music requires authorized provider audio playback rights; do not hide official video embeds or scrape copyrighted recordings. Automatic social Follow requires supported platform authorization; current links open the real profiles for the user to follow there.
- [ ] Domain connection awaits a domain name in a future connection request; the user's follow-through instruction is saved.

## prompt-28/29/33 — Master Plan and Image Store
- [x] Read the uploaded briefs and sample the voice reference video; inspect image generation, menu, native dependencies, Reels and class fields. Current reported hook/utils errors are absent; mobile preview opens without runtime errors or an error overlay.
- [x] Master Plan approved unchanged.
- [x] Add private Image Store in AI Chat and Image Create; real generated PNG saved, reloaded, previewed and downloaded. Private generation auto-saved zero rows; manual Save twice produced one row; duplicate generation reused the saved image. Owner receipts, expiry, tamper checks and privacy rules pass tests.
- [x] Add Android MediaStore Gallery saver (Pictures/SSC Master AI), legacy-only storage permission, truthful browser download and save retry controls. Existing native shell retained.
- [ ] Verify Gallery on a rebuilt APK and real phone; sandbox has no Java/Android SDK or physical device. Other-account live isolation test remains unverified (owner-only policies and receipt rejection tested).
- [x] Move Reels sections to its header and restore five main bottom destinations; real test-account profile created and all four section transitions checked, no mobile overflow/runtime errors. Hide visible Class/Roll labels and slightly narrow Home banners.
- [x] Enforce Board eligibility server-side in chat/parallel/solver/voice and published-content reads; live Class 6/7/8 requests return 403, own-class book counts 23/23/22/33/33. Tighten verified-section reads; show verified lesson excerpts and registered published-lesson simulation associations.
- [ ] Complete verified chapter/topic/question imports and per-topic animations; zero published verified sections exist and source text is unavailable. No invented textbook content added.
- [x] Strengthen internal cloud flow; two real Voice-screen frames differ within the orb; preserve persona/privacy/credit policies. Stream buffered lesson JSON generation internally rather than waiting on a buffered AI call. 67 test files/256 tests and six image-receipt tests pass.
- [ ] Measure live Chat/Voice first-answer latency and verify physical mic/speaker; live Chat returned 402 workspace_credits_exhausted. No 1–2 second promise or live audio success claim.

## prompt-27 — Desktop redesign and class-wise education
- [x] Inspect existing registration, Home, navigation, books and question paths; prepare the approval plan.
- [x] Add private Class 6–10/Roll registration and profile editing; restore the missing signup profile trigger and backfill missing profiles without duplicate accounts. Real signup saved Class 7/Roll 17/Batch 2030 with email confirmation pending.
- [x] Import 101 source-verified 2026 NCTB Bangla-medium book entries: 23 for Class 6, 23 for 7, 22 for 8, 33 shared for 9–10. Use owner-class RLS and server-scoped published content queries; add unique subject-cover artwork and book-style Questions with official reading links, not fake chapters/progress.
- [x] Add saved-class AI context to Chat/parallel/Solver/voice; normal Generate and Exam use Chat. Live authenticated AI returned Class 6. Preserve existing models, prices, history and privacy behavior.
- [x] Add desktop header/sidebar, six-column feature order, educational artwork/search, five-destination glass navigation, and preserve the compact mobile Home. Add protected audited Admin chapter/topic creation and content-to-book assignment.
- [x] Verify profile save/readback for all five classes, counts, own-class RLS, cross-class deep-link rejection, invalid Roll and non-admin publish/assignment rejection, desktop/mobile overflow, and 65 test files/244 tests; preview build OK.
- [ ] Complete source-verified chapter/topic/question imports for every book; official eGov downloads timed out and Google direct download returned quota exceeded. No fabricated replacement content was added. School sections/questions remain empty until source text is available.
- [ ] Match the desktop reference screenshot exactly; user said “এটার মতো হবে” but no reference image was attached. Current design follows the written brief.
- [ ] Verify confirmed-email registration completion and Super Admin curriculum publishing end-to-end; signup confirmation email and an authorized Super Admin session are required. Advanced subject/topic/year/board/revision filtering awaits verified linked chapter/question content; the buttons currently open the class book library.

## Credit checkout and voice presentation — uploaded prompt-24
- [x] Remove the credit history section, fit package controls, keep 10–50 coin-only and add money checkout for 100/120/150/200 at ৳20/25/30/35 with protected review.
- [x] Animate theme-visible persona previews, preview on tap and commit selection only with Select; introduce the name only after that explicit tap.
- [x] Remove Select/idle status below the full-screen orb; minimize only by downward gesture, never show a mini assistant in ordinary chat, and preserve one shared voice transcript.
- [x] Remove pre-answer acknowledgement delay; verify all money prices/deduplication, checkout submission, server-verified Admin approval and 100-credit readback, direct approval changes zero rows, both themes and phone/desktop presentation, and a real Bengali answer saved in the shared voice thread. 31 focused tests and preview build pass; the reported root file/text is absent.
- [ ] Verify audible persona introductions and live microphone replies on a microphone-capable device with available TTS capacity; do not promise a fixed 2–3 second model response time.

## Coin-to-credit packages — uploaded prompt-23
- [x] Add 10, 20, 50, 100, 120, 150 and 200-credit packages at 10 coins per credit.
- [x] Redeem through an owner-authenticated, atomic, deduplicated purchase procedure; store purchased credits separately and make them usable for chat and voice after free credits.
- [x] Verify purchase readback, insufficient funds, duplicate protection, pricing tests and voice-screen checks; real chat used 5 purchased credits, voice-session start used 10 once, wallet update changed zero rows and other-owner access returned none.
- [x] Enable Money to Buy for the four owner-priced packages through verified Admin payment review (prompt-24).

## Video-reference Voice Assistant — uploaded prompt-22
- [x] Add living internal cloud motion using the six supplied orb textures, real audio levels, reduced motion and inactive-screen cleanup.
- [x] Match the video's compact black voice screen and keep shared chat/history, settings, attachments and close cleanup intact.
- [x] Show only Thinking while models run and remove model labels below answers; fit the menu credit box.
- [x] Check existing image creation support; keep indeterminate waiting and show 100% only on completed images, because the provider supplies no intermediate percentage.
- [x] Add credit package purchasing at the supplied coin rate; retain server-enforced purchase permissions. Money purchases await the owner's rate.
- [x] Verify mobile/desktop cloud rendering, persona switching, settings, close-to-chat mini orb, tests and root-error absence; the current React/Vite app has no src/routes/__root.tsx.
- [ ] Verify audible playback and physical microphone response; requires a microphone-capable device and available voice provider capacity.

## Orb Voice Assistant refinement — prompt-21
- [x] Replace the six persona artworks with the supplied pink, cyan, blue, gold, orange-pink, and rainbow orbs; crop cleanly and use the exact selected image in the full-screen assistant.
- [x] Add polished, state-aware orb motion and glow without cartoon overlays; respect reduced-motion settings.
- [x] Verify all six selections, persistence, mobile display, focused tests, preview build, and the reported `utils.ts` error.
- [ ] Clarify whether “actual public post” means publishing these images to SSC Reels; await the user's answer and, if yes, the chosen image(s) and caption. No public post has been created.

## AI Voice Assistant & Home Artwork — uploaded prompt-20
- [x] Make the complete three-line AI Chat menu—including credits, theme, personas and tools—scroll as one surface.
- [x] Feature the selected voice persona as an animated, theme-aware orb with its name and a clear character-selection control.
- [x] Keep the voice-assistant shortcut immediately beside Send; route typed and spoken turns through the existing authenticated chat and history.
- [x] Speak only after a user request; for typed voice-assistant messages, provide the requested spoken acknowledgement before the model answer.
- [x] Create 35 distinct Home images and map each option and search result to its own artwork.
- [x] Preserve the selected model, privacy, history, 10-credit voice sessions and 5-credit chat messages; tests passed and `utils.ts` still has no line 8.
- [x] Verify menu scrolling, Home imagery, selected model/persona, saved voice-chat readback, both themes, and the compact screen.
- [ ] Verify audible TTS and microphone on a physical device; the sandbox TTS request returned HTTP 429.

## Six Named Voice Characters — prompt-19 / Step 22
- [x] Add the six supplied orb images below the AI Chat credit and theme controls, with three visible and horizontal scrolling.
- [x] Expand the selected character with its name and greeting; apply its distinct style and supported voice to chat and the existing full-screen assistant.
- [x] Keep existing sign-in, privacy, history, 10-credit voice sessions and 5-credit chat messages unchanged; test persona rules, voice mapping, and phone/desktop layout.
- [x] Recheck the reported `utils.ts` error; the current file has six lines, so line 8 is absent.
- [ ] Verify audible TTS after the provider quota is restored and on a microphone-capable device; the sandbox request returned HTTP 429.

## SSC Reels Header & Interactions — prompt-17 / prompt-18
- [x] Rework the Reels header: compact, no title, with Back, section controls, and profile access.
- [x] Verify persisted Like/Comment actions and post/profile share links in a signed-in test account; keep post visibility controls intact.
- [x] Restore the seven already verified official tracks to the catalogue and verify the supplied image plus Bairi Piya on a private test post.
- [ ] Publish the image as a real user post and verify a two-person Inbox chat; the user account is not provisioned here, the recipient is unspecified, and public visibility is awaiting confirmation.
- [x] Confirm the current voice price is 10 credits and the request ID/server session logic is idempotent; related unit tests pass.
- [ ] Verify voice billing with a real microphone; this requires a microphone-enabled phone.
- [x] Recheck `src/lib/utils.ts`; it has six lines, so the reported line-8 error is absent.
- [x] Run the focused tests and verify the current preview build is clean.

## Personal AI Memory & App Intelligence — prompt-16
- [x] Recheck the reported TypeScript error; current `src/lib/utils.ts` has 5 lines, so line 8 is absent.
- [x] Add owner-scoped memory controls, explicit safe memory saves, identity recognition, truthful activity labels, and private-chat exclusions; prior-chat recall remains bounded to 30 threads/150 messages.
- [x] Add validated update requests, owner-approved allowlisted personal settings, and Super Admin review for app-wide changes; application requests never auto-edit or deploy code.
- [x] Enforce server-side idempotent billing at 10 credits per voice session and 5 per submitted chat message; Admin controls are in place, but a Super Admin save remains unverified.
- [x] Add the approved creator profile guidance, 10-level Vibe Coding curriculum and non-executing project builder, and unique Home feature icons.
- [x] Preserve private Reels storage and official song attribution; add photo-post composition and publication support without making a real post.
- [ ] Expand the music catalogue toward 150 independently verified official tracks; keep provider video visible and do not invent links.
- [ ] Publish the real photo post and verify its Inbox flow after the user supplies the photo.
- [x] Run 19 focused client tests, 5 Deno profile-memory tests, Deno checks, and preview build; verify signed-in memory save/readback/delete and update-history loading.
- [ ] Verify Reels photo publishing and Inbox with the user's photo, voice audio on a physical device, and credit-price saving with an authorized Super Admin.

## Full-screen Voice Assistant — prompt-11 / Step 22
- [x] Add the Ask Bar voice shortcut, responsive full-screen assistant, animated blue/white orb, and real microphone/audio level meters.
- [x] Connect text and Bangla/English browser speech recognition to authenticated chat; preserve server-side request deduplication, Premium rules, owner-scoped history, privacy modes, and transcript-only storage.
- [x] Add voice language/gender/speed/volume/autoplay controls, recent/history actions, permission feedback, and microphone/audio cleanup on close.
- [x] Add a Super Admin-audited, server-enforced voice-turn price in AI Configuration; default it to the existing 10-credit rate.
- [x] Run 9 focused tests and preview build; verify desktop/mobile layouts, no mobile overflow, and an authenticated AI answer with one 10-credit voice charge.
- [ ] Verify live microphone transcription and audible playback on a physical device; this sandbox had no microphone and cannot prove audio output.
- [ ] Verify changing the price in Admin with an authorized Super Admin account; none was available for that protected action.

## Ranking, Word Mining, Reels & Song — prompt-9
- [x] Student Ranking back as the first Home tile; light-neumorphism page without extra filters.
- [x] Word Mining: Basic, Pro (Useful/Advance), Grammar — word and meaning only.
- [x] SSC Reels: new header, pill section buttons, TikTok-style feed, Friends section, profile like the reference.
- [x] Rename to Song 🤫 with a new logo; Sad Fonk and A-Z lists; Play toggles, Audio keeps playing everywhere.
- [ ] Sad Fonk needs verified official tracks added before it shows songs.

## Always-On AI & Reels — prompt-8
- [x] Apply theme-aware Reels surfaces and a new two-eye Three.js face with cute, angry, sad, happy, surprised, listening and speaking states.
- [x] Keep microphone sessions active until stopped, pause recognition during replies, add Bengali conversation context, and map distinct Male/Female voices without mislabeling an unavailable device voice.
- [x] Verify 14 client tests and 2 voice-policy tests, Bengali question/answer as a test account, phone/desktop rendering, simulated microphone restart/stop, and preview build OK; reported injected text is absent from use-mobile.tsx.
- [ ] Verify audible Bengali Male/Female playback on a real microphone-enabled device: the replacement OpenAI key is accepted but both live audio requests return HTTP 429; provider capacity/quota must be restored first. Physical microphone transcription was not available in the sandbox.

## Remix setup
- [x] Update the OPENAI_API_KEY secret value through the secure form.

## SSC Master AI Learning, Media & Voice Upgrade — prompt-46
- [x] Put one compact, data-backed Student Ranking plate first on Home; remove the duplicate tile and drawer Music entry; keep only verified official embeds.
- [x] Keep SSC Reels ID setup and creator profile placement while preserving private social-media protections.
- [x] Restore the requested Ask Bar controls with RGB off, remove the signup Optional field, and add resumable voice listening plus preview-confirmed screen capture.
- [x] Show participant count, batch filters, self ID/rank, and verified XP; disclose that historical ranks and official national exam scores are unavailable.
- [x] Publish the requested 54 career skills through the shared catalog, keep all four learning modes, persist owner progress, and add a campaign planner workspace.
- [x] Add Super Admin skill/course editing, read-only student progress search, ranking-rule access, and HTTPS lesson-resource links.
- [x] Run focused tests (30 passed), preview build, Edge Function check/deploy, and signed-in mobile/desktop flows; `src/lib/utils.ts` has six lines, so line 8 does not exist.
- [ ] Verify Admin catalog/progress controls end-to-end with a confirmed Super Admin account; none was available for this check.
- [x] Add Shreya Ghoshal’s “Bairi Piya” as a verified official YouTube embed; public fallback and active Music catalog both include it.

## SSC Reels & Song Platform — prompt-45
- [x] Restore the wider Ask Bar and prior model/More control sizing without removing existing tools; phone and desktop measurements showed no horizontal overflow.
- [x] Add separate SSC Reels and Music destinations, place the Reels profile below the Profile nameplate, and preserve the private learning-video workspace.
- [x] Add account-linked Reels profiles, private media, feed interactions, protected inbox flows, profile reporting, and notification handling.
- [ ] Make Reels likes, comments, and sharing work end-to-end; use the newly supplied image for the pending photo-post flow and verify persisted interactions.
- [x] Keep Music on verified official YouTube embeds, add genre search and Reels soundtrack attribution by catalogue ID, and do not copy audio.
- [x] Verify profile creation and image, Reels soundtrack write/readback, official playback, mobile layout, focused tests, and TypeScript; `src/lib/utils.ts` has six lines, not line 8.
- [ ] Verify Admin moderation and catalogue controls end-to-end with a confirmed Super Admin account; none was available for this check.

## AI Chat, Profile Memory & UI Change — prompt-44
- [x] Restore the requested Ask Bar layout with model selection beside (+), microphone, send, 15 slash commands, and user-controlled RGB/3D motion effects.
- [x] Consolidate Theme Studio into UI Change, include chat/layout controls and reset, and keep dark mode default/persistent.
- [x] Add distinct Always-On AI, Chat History, Memory, Temporary Chat, and Incognito Chat experiences with explicit permissions and owner-scoped memory/history.
- [x] Reuse cloud chat history, add automatic subject titles and prior-chat retrieval, and ensure Temporary/Incognito messages never persist or enter memory.
- [x] Recheck the reported TypeScript error; current `src/lib/utils.ts` has six lines, so line 8 is absent.
- [x] Verify 32 focused client tests, 20 Edge tests, deployed chat functions, preview build, and signed-in memory/history/privacy flows on mobile.
- [ ] Add a registration Date field after the user clarifies whether it means birth date or account creation date.

## AI Ask Bar & Global Theme — prompt-41
- [x] Keep only (+), the message field, voice input, and send visible; move secondary tools into the categorized (+) menu and expose live controls in the three-line menu without duplicate entries or broken catalogue routes.
- [x] Support removable image, camera, text, and text-based PDF attachments in the existing authenticated chat flow; scanned PDFs need OCR, which is not available here.
- [x] Apply one saved light/dark preference across the app, defaulting to dark unless a user explicitly selected light mode.
- [x] Verify the reported TypeScript error (`src/lib/utils.ts` has six lines, not line 8), 35 focused tests, mobile/desktop layouts, actual PDF text sent to AI, image/PDF removal, menu toggles, and theme persistence; camera capture remains device/browser-dependent.

## Interactive Learning System — prompt-40
- [x] Recheck the reported TypeScript error; `src/lib/utils.ts` has no line 8 and the latest preview build is OK.
- [x] Animate the Always-On assistant’s eyes and reply states, illuminate its RGB ring, center its menu on phone/desktop, and reply to voice questions in Bengali.
- [x] Expand the Learning Lab subject/chapter/topic catalog with AI lessons, practice, bookmarks, completion tracking, and caption progress; only the 8 existing topics have real 3D scenes, and audio was not verified because the sandbox had no local voice and the voice service returned a rate limit.
- [x] Add owner-scoped cloud progress and Super Admin-managed lesson content with explicit database access controls and audit logging.
- [x] Upgrade Word Mining Basic/Pro/Grammar, including Useful/Advanced sorting, search, pronunciation, practice, and the specified V0–V5 verb forms.
- [x] Run 26 focused tests and verify phone/desktop layouts, lesson generation/progress, model navigation, and assistant menu positioning; voice playback remains unverified as noted above, and the Home tile stayed behind the existing trial gate in the sandbox account.

## Chat reply styling — prompt-22
- [x] Remove the assistant response's dark message box while preserving user-message styling.
- [x] Replace the response actions with compact, round icon buttons on one line, including the three-dot menu.
- [x] Recheck the reported `src/lib/utils.ts` TypeScript error and verify the phone-sized chat layout.

## Natural conversational AI replies — prompt-21
- [x] Rebuild shared AI response guidance so everyday messages need no special prompt and answers feel warm, direct, language-matched, and easy to read.
- [x] Mirror Bengali তুমি/আপনি, use a verified name only when available, keep emojis restrained, and avoid generic extra questions in greetings.
- [x] Deploy the updated chat, parallel chat, Admin chat, and voice functions; verify a completed live Bengali greeting, focused tests, mobile layout, and the reported `utils.ts` error.

## AI Chat Credit Box — prompt-20
- [x] Move the existing database-backed credit balance to the top of the three-line menu and keep it visible while menu options scroll.
- [x] Match the reference card with a rounded white surface, the requested rainbow progress spectrum, daily UTC reset text, and the required History/Pinned/Incognito/Temporary order.
- [x] Preserve the current free-credit, Premium, response-header refresh, and menu destination behavior; verify mobile/desktop and recheck the reported TypeScript error.

## Profile Settings and Always-On Bubble AI — prompt-17
- [x] Move the HOME, AI, and PREMIUM category links into Profile Settings in the shared catalogue order.
- [x] Place an Always-On AI shortcut directly below the Profile nameplate and use the new animated Bubble AI artwork in the shortcut, floating bubble, and assistant preview.
- [x] Respect reduced-motion preferences, update the app icon from the same artwork, and verify mobile/desktop navigation, category destinations, and overflow.
- [x] Recheck the reported `src/lib/utils.ts` error; this file has no line 8 and the preview build reports OK.

## Profile Dashboard Redesign — prompt-16
- [x] Replace the four old Profile shortcuts and duplicate feature grid with separate HOME, AI, and PREMIUM category screens.
- [x] Map menu items to existing destinations; keep Profile settings, auth, payment review, coin balances, AI access, and user records intact. Money-to-coin checkout is not available, and credit packages stay hidden until configured.
- [x] Verify mobile/desktop navigation, model filters, MCQ/CQ entry, payment routes, and account-scoped credit history. APK-specific testing was not run.

## SSC Master AI Steps 11–15 — Uploaded brief
- [x] Step 11: Replace the device-based three-day trial with a one-day, one-account server-verified trial; retain reviewed bKash/Nagad payments and show no unconfigured AI-credit packages.
- [ ] Step 11: Configure the ৳249 subscription term after the user specifies its duration; existing offers remain until then, with Admin-reviewed activation and expiry handling preserved.
- [ ] Step 11: Set the requested 100-character cap only after the user decides whether it supplements or replaces the active 10-message/100-credit limit.
- [x] Step 12: Complete owner-scoped profile controls, supported AI personalization settings, and the previously approved Admin registration profile storage without changing role permissions or the existing 18+ rule.
- [x] Step 13: Make Question Bank filters use published content and clearly separate AI-generated practice from verified historical questions; never fabricate board content.
- [x] Step 14: Improve Word Meaning lookup and SSC grammar practice without inventing V1–V6 meanings or claiming unverified dictionary accuracy.
- [x] Step 15: Extend the existing interactive 3D learning controls and disclose simplified models; do not imply unavailable models or uploads exist.
- [x] Re-run the reported TypeScript check, focused tests, and responsive/browser verification; record unsupported or blocked items honestly.

## Admin Registration Profile Storage & TypeScript Recheck
- [x] Save the Admin registration name, SSC batch, phone, and age with the account in its owner-scoped profile; retain the existing 18+ eligibility rule until clarified.
- [x] Recheck the reported `src/lib/utils.ts` error; the file still has no line 8 and `oj typecheck -b --noEmit` passes.

## Natural AI, Adaptive UI & Education Expansion
- [x] Recheck the reported `src/lib/utils.ts` TypeScript error; this workspace has no line 8 and `oj typecheck -b --noEmit` passes.
- [x] Replace forced short-answer/follow-up prompts with natural model-consistent responses; render safe Markdown with the requested chat typography and locally served Inter/Noto Sans Bengali fonts.
- [x] Store new chat threads and private image attachments in owner-scoped cloud history; keep legacy browser chats local until the user explicitly saves them to an account.
- [x] Expand the shared app shell for desktop/tablet, keep phone navigation compact, and add the requested Profile shortcuts plus a searchable feature directory.
- [x] Add Theme Studio with 51 palettes across gradients, nature, characters/animals, and color plates; retain separate header/screen/footer overrides and save theme choices on the device.
- [x] Add Basic vocabulary collection and Pro recall practice in Word Mining, scoped to the signed-in account on that device.
- [x] Add an interactive Three.js Sun–Earth–Moon orbital simulation and change the Home banner to a wide, short layout.
- [x] Scaffold the Capacitor Android project; Java, Android SDK, and a production `dist` build are unavailable here, so no APK was built or signed.
- [ ] Build and verify an Android APK after Java, Android Studio/SDK, and a local production web build are available.
- [x] Add Tanveer Evan's official YouTube videos with an app-root player that preserves playback across SPA navigation; native Android background controls remain separate work.
- [x] Replace the deferred V1–V6 placeholders with the owner-specified V0–V5 mapping and a searchable 200+ verb library.

## Recheck of Uploaded Theme, Music, Word Mining & 3D Brief
- [x] Recheck the reported TypeScript error: current `src/lib/utils.ts` has six lines, no reported line 8, and `oj typecheck -b --noEmit` passes.
- [x] Complete Theme Studio's ten requested categories, favorites, custom palettes, reset/undo, and saved profile preferences while preserving the original palettes.
- [x] Add a persistent YouTube IFrame player using official channel videos only; verify playback, progress/time display, and SPA navigation persistence.
- [x] Expand Word Mining with structured Basic/Pro vocabulary, saved words, pronunciation, AI chat links, self-practice scoring, custom entries, and user-scoped progress; keep V1–V6 editable but undefined.
- [x] Expand the 3D Learning Lab with subject/chapter/topic selection and five interactive models; label scientific simplifications and add a low-graphics mode.
- [x] Run all 90 project tests, focused preference/theme/music/vocabulary/simulation tests, typecheck, and signed-in phone/desktop flows.
- [ ] Add native Android background audio notifications and media controls; the web player only guarantees in-app SPA playback, and APK verification still needs the Android toolchain.

## Uploaded Skill Center, Video Studio, Master Coin & Ranking Brief
- [x] Implement the uploaded Skill Center brief: four modes for every Skill, 46 Video Editing lessons, private practice submissions, Master Coin and profile screens, opt-in XP-based Bangladesh rankings, and Super Admin reward review controls. Browser export was verified; it supports selected source-video segments in browser-supported MP4/WebM only. Captions, stickers, transitions, keyframes, crop/rotate, visual AI analysis, and 1440p/4K export remain unsupported.

## SSC Master AI Platform Upgrade — Uploaded Brief
- [x] Add distinct Admin registration/login routes and staged verification without weakening server-verified Super Admin permissions; email confirmation and a private allowlist gate role bootstrap, and no password was reused.
- [x] Add temporary, on-device face movement/blink liveness with a camera-unavailable alternative; do not store camera frames or face templates, and never treat liveness as identity proof.
- [ ] Resolve the uploaded age-16 value against the existing 18+ Admin check before changing the age rule; the existing 18+ rule remains active until clarified.
- [ ] Verify the authorized Admin journey end-to-end when a confirmed Super Admin account is available; the role table currently has no Super Admin accounts.
- [x] Make top-level Admin summary metrics open their relevant live management/report pages.
- [x] Keep Admin AI conversation history isolated to the signed-in Admin account and ignore owner-unknown legacy history.
- [x] Route the Analytics shortcut to its live report page instead of looping back to the same category.
- [ ] Complete Admin user management and account security. Search/details, password-reset email, suspend/restore, and append-only audit logging are implemented; staff-role access awaits the user's choice, account deletion awaits the user's data-retention choice, and all-session logout is unavailable through the current Auth admin API.
- [x] Complete server-authoritative coin redemption: 500 coins for 30 minutes and 1,000 coins for 1 hour, with expiry checks; the 500-coin redemption was verified end-to-end.
- [ ] Complete live Admin dashboard and banner/ad scheduling and analytics. Real tables, private media, signed links, unique signed-in event counts, and a responsive 1024×1024 Home banner are implemented; Super Admin UI verification awaits the nominated account becoming registered and confirmed.
- [x] Constrain Admin AI writes to allowlisted learning-content drafts with preview, explicit publish confirmation, server-side Super Admin validation, atomic audit entry, and read-back verification; other privileged changes stay in their dedicated Admin pages.
- [x] Route Profile shortcuts to their existing pages, load saved preferences, and make AI recommendations user-triggered with the daily credit cost shown; active-session revocation remains unavailable.
- [x] Align AI Chat with 10 free messages at 10 credits each (100 credits/day), server-side idempotency, Premium/lifetime access, and Dhaka reset; the real chat flow verified the balance deduction.
- [x] Add seven Admin-configured parallel models with independent results, actual latency/outcome metrics, and optional synthesis; all seven completed in a signed-in test flow, and synthesis was verified.
- [x] Apply safe Markdown and HTTP/HTTPS link handling to AI chat, solver, prompt, and Admin responses.
- [ ] Finish end-to-end Admin verification and responsive review; protected Admin screens cannot be exercised until the nominated Super Admin account is registered and email-confirmed.

- [x] Add the expandable AI Chat command center with all requested categories and sub-options.
- [x] Give every AI Chat category, option, and footer shortcut a unique route with task-specific behavior or an explicit unavailable state; verify all 333 destinations and responsive navigation.
- [ ] Implement the 41 menu actions still marked unavailable; see `AI_CHAT_MENU_TEST_REPORT.md` for the affected groups and test limits.
- [x] Replace the legacy character quota with server-validated daily message credits; retain Admin-reviewed Premium activation, rich Markdown, natural greetings, optional related questions, and a protected Admin user directory.
- [x] Add the ৳320 three-month Premium option with server-validated payment review and 90-day access.
- [x] Upgrade the Ask Bar with compact model, thinking, web, image, file, voice, camera, and More controls.
- [x] Connect menu and Ask Bar actions to existing pages, uploads, chat modes, exports, and settings.
- [x] Verify the AI Chat experience in desktop and mobile-sized layouts.
- [x] Finish Home prompt generation, notifications, ranking/coins, study timer, and four pricing plans.
- [x] Group Home options into Education, Skill, and Other; add rotating promotions, search results, and Aurora auth loading.
- [x] Refine Home categories and options with bolder neomorphic styling and a smaller, audible rotating banner.
- [x] Add a text-and-image question solver that returns Bengali step-by-step answers through the Lovable AI Gateway.
- [x] Harden registration, sign-in, password recovery, and Super Admin access with server-validated roles.
- [x] Store full name, SSC batch, phone, avatar, and preferences in owner-only profiles, synced on signup.
- [x] Extend the Admin app with server-authorized routes, live metrics, and explicit unavailable states; keep camera/age checks non-authoritative.
- [x] Save Profile AI/settings preferences to the signed-in user's profile.
- [x] Verify solver, profile, login, and layout flows on mobile and desktop; confirm non-admin routes stay protected.
- [ ] Complete signup/email confirmation for the nominated first Super Admin account, then verify Admin access and confirmation/reset email delivery.

- [ ] Build remaining Admin modules beyond coin transfers, profile AI/Premium sections, 50 UI plates, and the Android shell.
- [x] Connect all 259 detected Skill entries to Learn/Create with owner-only progress/projects and verify phone/desktop layouts.
- [x] Add six Skill-focused lessons to every registry entry, 30 category-specific course paths, 24 curated core tracks, and per-Skill workspace profiles; keep code execution and financial actions safely simulated.
- [x] Add protected Admin coin transfers, server-held balances, an audit history, and recipient notifications.
- [x] Expand Admin to 20 data-backed categories, including Coin Operations, Banner & Ads, Payment Review, Admin AI, and Analytics.
- [x] Repair Admin sign-in/session routing with server-verified role checks, clear denial messaging, and role state reset on account changes; do not grant access before account confirmation.
- [x] Verify 54 project tests, the preview build, mobile Admin/Skill screens, and the wide desktop workspace; no browser runtime errors were observed.
- [x] Add private SSC Reels uploads (MP4/WebM/QuickTime up to 100 MB), a notes-based mind map, playlist ordering, and metadata analytics.
- [ ] Add video transcription/visual analysis and viewer metrics; current Reels analysis uses manual notes and stored file metadata.

## Skill Creation Ecosystem — phased work
- [x] Phase 0: inspect the Skill registry, learning/create routes, owner-scoped progress/project tables, RLS policies, typecheck, Skill tests, and signed-in Learn/Create flow.
- [x] Phase 1 foundation: shared Learn/Create routes, per-Skill progress, and reusable project save/load are present; specialized studios remain unfinished.
- [x] Phase 2: build a Fabric-based Graphics Design Studio with editable shapes/text/images, layers, private image storage, project save/reopen, and PNG export; verify mobile layout and owner-scoped asset paths.
- [x] Phase 3: build the Video Editing Studio with a multi-track timeline, clip splitting, audio, preview, and browser-supported export; advanced effects and resolutions beyond browser capabilities remain unsupported (see limits above).
- [ ] Phase 4: build the professional Code Studio with project files, editor tools, and safe execution/testing.
- [ ] Phase 5: connect Web and App Development workspaces to the Code Studio foundations.
- [ ] Phase 6: build specialized UI/UX, Game, 3D, and Animation workspaces.
- [ ] Phase 7: build specialized Audio, Photography, Marketing, Content, and Data workspaces.
- [ ] Phase 8: build Freelancing, defensive Cybersecurity, and Robotics workspaces.
- [ ] Phase 9: connect AI assistance, project storage, progress, and Admin management across studios.
- [ ] Phase 10: verify mobile, desktop, performance, accessibility, and security across the ecosystem.

## Profile Nameplate & First Super Admin Setup — prompt-18
- [x] Reduce the Profile nameplate's vertical size while keeping account details readable.
- [x] Collect the Admin registration age and persist it beside name, batch, and phone in the private profile; preserve the existing 18+ rule.
- [x] Add clear first-Super-Admin setup steps without exposing or making the private email allowlist editable from the app.
- [x] Recheck the reported TypeScript error, run focused tests, and verify the registration and Profile views.
- [ ] Complete the first Admin account flow only with a registered, email-confirmed account already present on the private allowlist.

## SSC Master AI Response Style — prompt-19
- [x] Strengthen the shared response instructions for direct answers, natural language, useful formatting, and readable paragraph spacing across conversational modes and model choices.
- [x] Apply one readable Markdown style to the main chat, parallel model answers, and other Markdown-rendered AI replies without changing structured outputs.
- [x] Apply the same readable guidance to the question solver and adapt the spoken assistant while preserving its speech-only output.
- [x] Run focused response-style tests, verify the reported `src/lib/utils.ts` error, and check the five requested question types plus a live simple-answer retest.

## AI Model Collaboration — prompt-43
- [x] Replace retired model profiles with Prova 2.7/3.7/5.6 and Pro-only Super Vision without changing saved chat history.
- [x] Route profiles to four real, zero-retention model endpoints; run the Prova trio together; synthesize one final answer; include server-verified Super Vision for Pro access; retain one deduplicated message-credit charge.
- [x] Show truthful waiting/processing/analyzing/completed/failed states; preserve image/text/PDF paths and specialized chat modes; keep provider calls and execution metrics server-side.
- [x] Verify 13 focused tests, Deno checks, latest preview build, and signed-in Free chats with text plus image/document input; all Prova models and the coordinator completed with correct extracted details. The earlier PDF text-extraction path remains supported; `src/lib/utils.ts` has 5 lines, so the reported line 8 does not exist.
- [ ] Verify a live Premium collaboration and Super Vision solo answer with an authorized Pro account; only a Free test account was available, so Premium was not simulated.

## SSC Master AI Professional Upgrade — prompt-25
- [x] Six personalities: user-specified greetings shown on the expanded card, distinct voices and tones (Surovi cutest).
- [x] Credit purchase: "AI Credits"/"AI History"/"Credit History" options removed; 10–50 coin-only incl. 30/40; 100–200 coin + money (৳20/25/30/35); Admin-configurable coin prices; equal-height responsive package grid.
- [x] Free access for general features; Super Vision stays Pro.
- [x] AI model images for Prova 2.7/3.7/5.6 and Super Vision.
- [x] Reels: header removed, glass Back button, black glass bottom nav (Reels, Friend, Inbox, Profile).
- [x] Song library: 297-song metadata catalog, Popular first, language/category chips, A–Z, search, Admin add/edit/hide/remove/reorder.
- [ ] Real-device microphone and audible TTS check (sandbox has no microphone; TTS provider quota previously returned 429).

## prompt-26 — Voice fix + Community social hub
- [x] Android app asks for microphone and camera
- [x] Server speech-to-text when browser recognition is missing (AI Chat voice + floating bubble)
- [x] Lovable AI backup voice per character when the external voice quota is used up
- [x] Still menu thumbnails; animated orb only in the opened character; distinct state motions
- [x] Community screen: WhatsApp, Instagram (QR + scanner), TikTok (copy link, save card), Facebook, Admin WhatsApp
- [ ] Real phone test of microphone, speaker and camera scanning (needs a rebuilt APK on a device)

## Certificate & PDF system — prompt-48
- [x] Home categories Education, Certificate, Skill, Other; Certificate → Certificate / PDF; Certificate Center → Educational / Skill with own icons.
- [x] 40 Hard MCQ, 30-minute exam with timer, navigation, confirm and auto-submit; server-side grading (pass 15, A+…D/Fail), retake, result screen.
- [x] Certificate form (profile prefill), owner's template with details, Certificate ID and QR; Download PNG/PDF, Copy, Share, Verify; public verification page.
- [x] My Certificates in Student Ranking; Admin Certificate Management (list, stats, disable/restore with audit history).
- [x] PDF guide on the owner's letterhead: cover, contents, sections A–G; Preview, Download, Share.
- [ ] Live AI question generation: blocked — the workspace AI balance returned "payment required"; top up, then run one real exam.
- [ ] Admin-editable question bank, template upload, exam duration/pass-mark settings (rules are fixed in code for now).

## Profile balances & large brief — prompt-49
- [x] Animated 3D Master Coin card (owner's coin art) and AI Chat Credits card under the Profile name plate, showing real balances with count-up and coin-collect effects.
- [ ] Enterprise A–Z security upgrade (22 sections) — waiting on the owner's choice of what to do next.
- [ ] Advanced desktop & mobile device integration — waiting on the owner's choice.
- [ ] ChatGPT-style response rendering upgrade — waiting on the owner's choice.
- [ ] Unique question generation system — waiting on the owner's choice.

## Consolidated Master Plan — prompt-57
- [ ] Implement the approved combined coin/profile, security, desktop/mobile, AI response, voice, question-generation, PDF and ranking plan.
- [x] Run the initial security scan: five error-level access findings were found across music metadata, Reels records and social-media files; the requested deep scan is running.

## Selected Security Findings — 2026-12-07
- [x] Limit learner music metadata to singers/albums linked to active songs; current catalog has no hidden entries.
- [x] Limit Reels follower records to the signed-in user's own incoming or outgoing relationships; current screens query only these.
- [ ] Close Super Admin self-promotion by requiring verified email; waiting for approval to disable automatic email confirmation, which changes signup.
- [ ] Restrict Reels profile and avatar access consistently with social visibility; waiting for the owner's choice because two of four profiles have no published posts or active stories.
- [x] Leave the four active findings outside this requested selection untouched.

## Chat response and voice presentation — prompt-61
- [x] Verify the reported mobile-hook error: current file imports named React hooks; mobile regression test and preview build pass, so the quoted UMD error is not reproducible.
- [x] Diagnose the original chat failure: a signed-in real question returned payment_required from workspace AI. Expose safe, accurate provider failures and preserve partial answers.
- [x] Connect both learner chat routes to the approved 15-key OpenAI pool, switching only on explicit credential/quota exhaustion. Verified the owner's model listing includes GPT-4.1 mini, GPT-4.1, o3 and GPT-5.2; retain credit/Premium checks and disclose that live web search is not connected on this own-key route.
- [ ] Receive a real completed answer — blocked by OpenAI rate_limited on all three collaborators in the signed-in check. Do not bypass rate limits with key rotation or automatically replay inference; retry only after provider limits recover.
- [x] Cleanly crop voice artwork and open character selection above the chat menu with theme-aware backgrounds, an enlarged orb and glowing Select button. Preserve no-unsolicited-speech; explicit voice testing remains available.
- [x] Pass 40 focused tests and signed-in mobile dark/light plus desktop light selection checks; no automatic TTS or voice-session charge. Verify payment-error presentation with a stub and own-provider rate-limit presentation through the real chat.
- [ ] Verify physical microphone/speaker audio — requires a real device; sandbox verification covers rendering and controls only.

## Current request — prompt-62 full upgrade (owner chose full upgrade)
- [x] Finish the three pending security findings (email verification, Reels profiles, social media files).
- [x] AI answers: auto choose table / prompt box (topic header, copy + share) / plain text.
- [x] Word Meaning: exactly 2k Useful and 5k Advanced source-derived words, Bangla meanings and bilingual audio controls; complete editorial/audio review remains unverified.
- [x] Grammar: verb forms with audio, shared Rules curriculum, With Clues, Substitution and Right Form; mobile/desktop practice and Home navigation verified.

- [x] prompt-101 answer "সব ৩৩টি বই": 43 per-title cover illustrations (all Class 6–10 titles) in `src/assets/book-covers`; verified 33 distinct covers on Class 10 `/all-books`.
- [x] prompt-102 answer "শুধু বোর্ডের বইয়ের নাম বসাও": official NCTB 2026 lists added for School Class 1–5 and Madrasa Class 1–10; 14 new covers, shared class/board scope (including MCP), 17 focused tests, and browser checks for Class 1 School/Madrasa and Class 8 Madrasa.

## Current request — prompt-103 guide selection
- [x] Class 1–9 Test Paper entry now opens a company → subject guide picker (Made Easy, Panjeree, Lecture, Anupam); Class 10 retains the verified board Test Paper.
- [x] Selected guide subjects open independent AI study help, not copied publisher text; Home and Profile labels follow the saved class.
- [x] 410 tests passed; browser checks covered Class 9, Class 10 and mobile Class 1.

## Current request — prompt-105 banners, Reels, Song, Skills
- [x] 15 new 3D-style Home banners (latest upgrades, AI Voice Assistant with persona photo first), edge-to-edge on phones, 3D flip + slow camera-push motion.
- [x] SSC Reels feed fills the whole screen, small top buttons, bottom nav hidden; after the last Reel the same Reels return shuffled.
- [x] Song shows only in-app playable official songs (28 verified official videos added); player is a small top card and keeps playing across screens.
- [x] 22 Master Skills shown numbered one after another.

## Current request — prompt-113 final upgrade
- [x] The picked Prova model answers in chat, voice, Question Solver, Prompt Generator, Skill practice and profile AI; the choice survives reopening the app.
- [x] Detailed, question-understanding answers; five persona speaking styles.
- [x] Orb clouds and heartbeat keep moving on every phone, also with "reduce animations" on (browser-measured).
- [x] Book covers: clean illustration with title and class only.
- [x] Home carousel: feature banners first, then active Admin promotions.
- [x] Word Mining: search any English/Bangla word (dictionary + labelled AI), recent searches, Save/Pin.
- [x] 3D Lab: header (class • system • subject • chapter • topic) and Control Panel (2D/3D/4D, Voice Speed, Sound Volume, Narration, Captions).
- [ ] Chapters and topics for all 139 books — waits on verified official chapter lists; none are invented.
- [ ] Made Easy / Panjeree / board PDFs — waits on the publishers' written permission and the files from the owner.
- [ ] Admin board-PDF upload end-to-end check — waits on a Super Admin sign-in and a real permitted PDF.
- [ ] Physical microphone voice test — needs a real phone; the sandbox has no microphone.
- [ ] Class-specific animations beyond the 8 existing models (Class 1–5, Madrasa subjects) — not built yet.
