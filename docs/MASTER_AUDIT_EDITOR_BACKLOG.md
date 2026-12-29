# SSC Master AI — Master Audit & Editor Backlog

Audit date: 2026-12-28
Base branch: main
Base commit: 9b65aba971bda4cee7caf51e5e6f4e4b0f729493

> This is an evidence-based initial repository audit. A source file existing is not proof that its user-facing feature works. Items marked "not verified" require runtime or test evidence.

## Verified repository facts

- Repository is public and the default branch is `main`.
- The repository already has a protected admin route architecture in `src/App.tsx`, including `/admin`, `/admin/audit`, users, payments, models, banners, certificates, learning content and other admin pages.
- Existing admin access is mediated by `getAdminPathState`, `useAdmin`, and an admin verification step. Extend this architecture; do not create an unprotected parallel admin route.
- Existing CI workflow runs tests, changed-file ESLint, production build, Capacitor sync and Android debug build on pull requests.
- Existing GitHub Preview workflow builds/tests and uploads a preview artifact. Pages configuration and deployment are gated by `vars.ENABLE_GITHUB_PAGES == 'true'`.
- The latest inspected main preview run (52245550314, commit 9b65aba) concluded `success`. This means the workflow succeeded; it does not establish that Pages was deployed because deployment is gated.
- `package.json` defines `test`, `build`, and `lint`. The CI currently runs ESLint only on changed source files, not the full `npm run lint` script.
- The repository contains a root `.env` file. Its contents must be reviewed privately for accidental secrets; do not copy its values into audit output or commits.

## Work tracker

Status meanings:
- **Verified** — supported by repository or workflow evidence.
- **Pending verification** — implementation exists or is expected, but runtime behavior has not been demonstrated.
- **Manual configuration** — requires repository/workspace settings not safely changeable through this workflow.
- **Needs implementation** — a code change is still required after detailed source inspection.

| Area | Task | Status | Priority | Evidence / next action |
|---|---|---|---|---|
| Admin / Frontend | Reuse existing protected admin architecture for a Master Editor view | Pending verification | High | Inspect AdminHomePage, AdminAuditPage, AdminContext and existing data model before adding routes |
| Admin / Frontend | Central task list with search, category, status and priority filters | Needs implementation | High | Define persisted task schema and authorized CRUD operations |
| Admin / Frontend | Task detail editor with description, evidence, suggested fix and verification date | Needs implementation | High | Use server-side authorization and audit trail |
| Admin / Frontend | Project summary counts and progress | Needs implementation | Medium | Derive from persisted tasks; avoid hard-coded completion percentages |
| Security | Verify super-admin role checks and RLS for editor data | Pending verification | Critical | Inspect admin context, policies and server functions; add tests |
| Secrets | Review tracked `.env` for exposed credentials | Pending verification | Critical | Check names/patterns without printing secret values; rotate any exposed credentials |
| CI | Confirm test, lint, production and Android jobs on latest PRs | Pending verification | High | Inspect run jobs and logs for each current run |
| CI | Consider full lint in CI | Pending verification | Medium | First run `npm run lint` and resolve existing debt before making it a required gate |
| CI | Review concurrency cancellation behavior | Pending verification | Medium | Check whether cancellations are intentional; do not remove concurrency blindly |
| GitHub Pages | Set `ENABLE_GITHUB_PAGES=true` and choose GitHub Actions as Pages source | Manual configuration | High | Repository Settings → Secrets and variables → Actions → Variables; Settings → Pages |
| GitHub Pages | Verify an actual deployment URL after enabling Pages | Pending verification | High | A successful artifact build is not a deployment |
| PR hygiene | Review open PRs, merge status and duplicated changes | Pending verification | Medium | Compare PR diffs with main; do not recreate PR #19 duplicate logo changes |
| Branding | Verify blue logo in app, favicon, PWA and Android resources | Pending verification | Medium | Inspect actual references and generated icon assets |
| AI | Verify chat, model selection, history, pinned chats and memory end-to-end | Pending verification | High | Run tests and authenticated runtime checks |
| AI / Vision | Verify image upload, OCR and image understanding | Pending verification | High | Test supported file types, failure handling and privacy |
| Voice | Verify recognition, TTS, interruption, cancellation and mobile permissions | Pending verification | High | Test voice modules and Edge Functions on supported browsers/devices |
| Voice | Keep internal persona ID `surovi` and visible name `Cat` | Verified in prior source review | Medium | Recheck current main implementation and tests |
| Education | Verify class/group, school/Madrasha, question bank, MCQ/CQ/SQ and model tests | Pending verification | High | Validate actual data and access rules |
| Education | Verify PDF reader, chapter notes and source grounding | Pending verification | High | Test internal PDF navigation and AI summary behavior |
| Student | Verify profile, ranking, certificates, premium, payment and coin flows | Pending verification | High | Use test accounts and sandbox-safe payment checks |
| Mobile | Verify responsive layouts and Capacitor Android build | Pending verification | High | CI Android build evidence plus device smoke tests |
| Quality | Verify accessibility, loading, empty and error states | Pending verification | Medium | Add targeted UI tests |

## Implementation guardrails

1. Do not expose task editing to students or guests.
2. Do not trust client-side role checks alone. Enforce authorization on every database mutation and through RLS/server-side checks.
3. Do not store credentials, access tokens or service-role keys in task records.
4. Do not report a feature as complete merely because a route or component exists.
5. Preserve current student data and existing admin workflows.
6. Keep the editor focused on project tasks; do not let it execute arbitrary repository commands or deploy code.
7. Add tests for status transitions, authorization, persistence and filtering.
8. Use migrations that are additive and reversible.

## Next implementation sequence

1. Inspect the current admin pages, admin data model, Supabase policies and audit logging.
2. Design the editor task schema and secure server-side CRUD.
3. Add the Master Editor route within the existing verified admin route tree.
4. Add tests for authorization and task lifecycle.
5. Run full tests, lint, build and Android CI.
6. Open a focused PR and report run results.
7. Complete Pages configuration manually if repository settings are unavailable, then verify deployment.

## Explicit limitations of this audit

This initial pass inspected the repository tree, `src/App.tsx`, `package.json`, both primary workflows and the latest preview run. It did not execute the project locally, inspect every source file, access private repository variables/secrets, run a device test, or verify the live site's authenticated flows. Those are not claimed as complete.
