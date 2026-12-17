# Roadmap

## prompt-114 — remaining-work Master Plan
- [x] Wrote the consolidated plan in `.lovable/plan.md`; kept source/device/permission blockers explicit.
- [x] Added counting (Class 1–5) and equal-fraction (Class 3–10) concept models to scoped Mathematics books; these are independent demos, not official chapters.
- [x] Added Super Admin batch section preview and draft import through the existing protected procedure: validate 1–100 rows and HTTPS sources, match parents, skip duplicates, never auto-publish, and report partial failures.
- [x] Browser fixtures exercised School counting, Madrasa fractions, numerator bounds, pause, 2D labels and mobile overflow; no page errors. No actual school data or Admin access was changed.
- [x] Batch preview/save tests exercise protected RPC arguments and failure paths; quoted root/utils errors are absent from this project.
- [ ] Full remaining textbook chapters/topics — acquire and visually verify official sources online; not waiting on uploads. Commercial guide/board PDF rehosting still requires rights.
- [ ] Real Super Admin upload/import/readback — needs an authorized session and permitted content; only mocked calls were tested.
- [ ] Physical microphone, speaker, heartbeat synchronization and native Gallery — need a real phone.
- [ ] Madrasa-specific curriculum animations — need verified topic sources; new math demos work for either education system.
- [ ] Published UI/MCP revision and external client — publishing and the user’s external connection remain unverified.

## prompt-115 — official online textbook verification
- [x] Matched all 240 existing book titles against 18 official 2026 School/Madrasa listing pages; 238 have actual download links, 2 listed minority-language books have no links on the source page.
- [x] Added book-specific official/backup links and checked date; primary School links and six Madrasa science/math links also saved server-side.
- [x] Visually verified 21 Bengali textbook TOCs (School primary math 1–5, science 3–5, secondary math 6–8/science 6–10; Madrasa math/science 6–8) and published 249 chapters with printed-page references.
- [x] Added 26 verified topic headings: Class 6 math first chapter (4), Class 2 math (22). No textbook bodies or illustrations rehosted.
- [x] Real Class 6 test student opened official links, published chapters/topics, and science chapters in Lab; mobile had no overflow/page errors.
- [ ] All other books and deeper topics — not fully verified yet. Some direct downloads return quota/timeout and some viewers are processing; retain honest empty states and official links, never substitute guessed curriculum.
- [ ] Commercial guide/full textbook rehosting — rights remain unverified; internet access is not republication permission.

## Earlier work
Earlier completed implementation and verification remain in Git history. Historical credit/provider failures are not treated as current blockers without a fresh check. No fabricated chapters, publisher PDFs, admin credentials or device-test claims are added.

## prompt-116 — MCP directory, voice motion, book PDF, faster first answer
- [x] MCP & Plugins: header, search bar, category and A–Z filters, curated AI/website/MCP list, live Official MCP Registry list.
- [x] Voice orb cloud bank rewritten after the owner's recording; heartbeat redrawn as a PQRST monitor with a lub-dub heart.
- [x] Chat: sign-in check verified locally and context read in parallel; answer text shown the moment it arrives.
- [x] Book PDF: SSC Master AI letterhead pages with the verified chapter index.
- [x] Book PDF: owner chose "index + AI notes" — one AI-written note page per verified chapter after the index, generated once server-side, shared and labelled AI-written. Checked on Class 6 Mathematics (10 pages, download works). One note had a number-reading mistake; prompt tightened and that note removed for regeneration.
- [x] Default is one model (not All Model) for students who never chose; measured first visible text 1.56 s with the test student (was 2.6–3.8 s). Not guaranteed under one second: it depends on network and the AI service.
- [ ] Books without verified chapters have no PDF yet (honest empty state) — follows the remaining chapter verification.
- [ ] Real-phone check of the new orb/heartbeat and a real (non-test) account's answer time — not possible from here.
