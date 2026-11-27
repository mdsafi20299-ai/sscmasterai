# Architecture Decisions

- Keep the large AI Chat command catalogue in `ChatCommandMenu`; this prevents the main chat screen from becoming an unmaintainable menu definition.
- Store coin balances and coin-purchased premium access server-side; client storage may cache display only.
- Use Capacitor as the native Android shell; native-only overlay behavior must be implemented as an Android plugin, not Python.
- Keep Home promotion rotation and optional audio isolated in `HomeAdCarousel` so the Home screen stays focused on navigation and categories.
- Keep private account fields in owner-scoped `public.profiles`, created by Auth lifecycle triggers; keep roles in server-validated `public.user_roles` so client state cannot grant privileges.
- Keep the student question solver in its own page and authenticated Edge Function so image handling and AI requests stay out of general chat and client code.
- Derive AI Chat category, option, and shortcut destinations from the `ChatCommandMenu` catalogue so navigation cannot drift; reuse shared UI primitives while keeping each destination's behavior task-specific.
