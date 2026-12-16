# Feature rules

- Social media reads use authenticated per-request permission checks and transient object URLs, never reusable viewer-signed links, so blocks apply to subsequent reads.
- Three primitives use createElement without DOM source-tag attributes, because hyphenated preview tags are interpreted as nested Three properties.

- Keep generated-image downloads in the shared helper and private collection access in the image store module; Android Gallery writes use the native MediaStore plugin, while browsers report only download initiation.
- Persist generated images only with owner-bound server-signed receipts and stable request IDs; this separates save retries from billed inference and preserves privacy modes.
- Keep banner wraparound and explicit single/all-model routing in pure helpers so the user-selected sequence and execution choice are testable.- Keep orb/voice motion and restart rules in pure, testable helpers.
- Write React Three Fiber elements as `T.mesh` etc. from `@/components/three/T` (or createElement), never bare lowercase JSX tags, because the preview source tagger's data attributes crash Three.
- Resolve school-book cover art through `bookArtworkId` (title map, then subject fallback) and the pointers in `src/assets/book-covers`, one file per title; keep localized titles in the SVG overlay so artwork never carries text.
- Apply `schoolBookScope` to every learner book-list reader, including MCP, so saved class and School/Madrasa choice cannot drift between surfaces.
- Class 1–9 Test Paper links resolve to `GuideLibrary`'s company → subject flow; Class 10 alone renders board papers, and guide AI help stays independent rather than copied publisher content.
- Normalize LaTeX through `mathMarkdown` before `SafeMarkdown` or `AIMessageRenderer`; every question, option, answer and explanation uses one of those renderers so raw delimiters do not leak.
- A student's class and School/Madrasa are settable once; later changes go only through the audited Super Admin `admin_set_student_scope` procedure, because class gates school and Board content.
- Education PDFs use `pdf_documents` plus private `education-pdfs` storage; Super Admin RPCs require source, authorization and verification, while student reads match saved class and education type before a 60-second signed URL is issued.
- Drive the 3D Learning Lab from the learner's scoped published books and verified chapters; label unlinked models as concept demos and never present them as textbook content.
