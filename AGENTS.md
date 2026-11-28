# Architecture Decisions

- Keep the large AI Chat command catalogue in `ChatCommandMenu`; this prevents the main chat screen from becoming an unmaintainable menu definition.
- Store coin balances and coin-purchased premium access server-side; client storage may cache display only.
- Use Capacitor as the native Android shell; native-only overlay behavior must be implemented as an Android plugin, not Python.
- Serve Home promotion media through a dedicated function that signs only currently active, scheduled banner files; keep direct storage reads Super Admin-only to prevent access to drafts.
- Keep private account fields in owner-scoped `public.profiles`, created by Auth lifecycle triggers; keep roles in server-validated `public.user_roles` so client state cannot grant privileges.
- Keep the student question solver in its own page and authenticated Edge Function so image handling and AI requests stay out of general chat and client code.
- Derive AI Chat category, option, and shortcut destinations from the `ChatCommandMenu` catalogue so navigation cannot drift; reuse shared UI primitives while keeping each destination's behavior task-specific.
- Keep the chat credit summary separate from the command catalogue so balance presentation stays independent of menu definitions.
- Enforce chat credits, request deduplication, and subscription approval through server-side database procedures; authenticated chat functions may consume credits, and model metrics store only model IDs, outcomes, and latency—not prompts or responses.
- Gate every `/admin` route and sensitive action with server-verified Super Admin checks; append account/security changes to the audit history, and never trust client-only state or return passwords or password hashes.
- Keep the shared Skill registry authoritative for per-Skill curriculum and workspace profiles so Home, topic lists, lessons, and tools cannot diverge.
- Keep Learn, AI Practice, Self Practice, and Create action definitions in the shared Skill registry so all Skills expose the same four modes.
- Keep student videos in private owner-scoped storage with owner-scoped metadata; never expose Reels uploads through public URLs.
- Keep the Graphics Skill editor in a dedicated Fabric workspace and store imported images in a private user-prefixed bucket; this isolates canvas behavior and protects student assets.
- Keep the Video Editing studio separate from the generic Skill Create form and store its media in private owner-prefixed storage; this keeps editor behavior specialized without exposing student files.
- Store cross-device chats in owner-scoped tables and attachments in private owner-prefixed storage; issue short-lived signed URLs only on demand and never cache them, preventing cross-account access and token persistence.
- Use `AppLayout` as the shared responsive shell so mobile keeps compact navigation while desktop pages can use wider content.
- Keep Theme Studio colors in global semantic tokens, Word Mining in its own user-scoped workflow, and interactive Three.js lessons in dedicated pages so they do not alter Skill curricula or AI Chat behavior.
