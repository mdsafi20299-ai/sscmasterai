# Architecture Decisions

- Keep the large AI Chat command catalogue in `ChatCommandMenu`; this prevents the main chat screen from becoming an unmaintainable menu definition.
- Store coin balances and coin-purchased premium access server-side; client storage may cache display only.
- Use Capacitor as the native Android shell; native-only overlay behavior must be implemented as an Android plugin, not Python.
- Keep Home promotion rotation and optional audio isolated in `HomeAdCarousel` so the Home screen stays focused on navigation and categories.
- Keep private account fields in owner-scoped `public.profiles`, created by Auth lifecycle triggers; keep roles in server-validated `public.user_roles` so client state cannot grant privileges.
- Keep the student question solver in its own page and authenticated Edge Function so image handling and AI requests stay out of general chat and client code.
- Derive AI Chat category, option, and shortcut destinations from the `ChatCommandMenu` catalogue so navigation cannot drift; reuse shared UI primitives while keeping each destination's behavior task-specific.
- Keep the chat credit summary separate from the command catalogue so balance presentation stays independent of menu definitions.
- Enforce chat credits, request deduplication, and subscription approval through server-side database procedures; only authenticated server functions may consume credits or activate paid access.
- Serve Admin user and payment data only through procedures that verify the server-stored Super Admin role; never return passwords or password hashes.
- Keep all Skill catalogues and Learn/Create navigation in one shared registry so Home, topic lists, and the Future Skills Hub cannot diverge.
- Keep student videos in private owner-scoped storage with owner-scoped metadata; never expose Reels uploads through public URLs.
