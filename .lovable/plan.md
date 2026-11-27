# AI Chat Menu Navigation

## Findings
- The catalogue has 35 groups and 294 nested options, plus four footer shortcuts (298 clickable leaf entries). Only 53 nested options navigate, and they reuse 17 URLs; many other actions prompt, toggle, upload, export, or only show a toast.
- Some current links are misleading: chat-history options open Notes, and `/profile/language` has no implemented view.
- `src/lib/utils.ts` has six lines, so the reported line 8 is not present. `oj typecheck -b --noEmit` passes.

## Implementation
1. Keep the catalogue in `ChatCommandMenu` and derive stable group/item identifiers and route metadata from it, including the four footer shortcuts—no separately maintained option-name list.
2. Give all 35 groups and 298 clickable leaf/shortcut entries unique direct URLs (333 route targets total). Group headings will retain expand/collapse and also offer a separate category-screen action. Selecting an item closes the drawer and navigates; browser history, refresh, back/forward, and the signed-in session remain intact.
3. Reuse existing pages where the matching function already exists, correct misleading destinations (for example, chat history versus Notes), and implement missing views such as Language. For other items, create dedicated route views with option-specific controls and behavior—not title-only placeholders. Use the existing chat AI, upload, export, and settings capabilities. Anything unsupported by a real integration will be clearly marked unavailable rather than faked.
4. Add automated coverage for every generated route and uniqueness, exercise each workflow type, and verify direct access, refresh, history, and mobile/desktop layouts. Produce a test report with the 35/294/4 discovery counts, connected screens, missing integrations, and failures.

## Technical details
- Keep the menu catalogue in `ChatCommandMenu` to preserve the project architecture; derive route IDs from group/item identity so repeated labels do not collide.
- Use task-specific view components composed from shared design-system controls; each destination must have meaningful content and actions beyond its heading.
- Preserve the existing application design system, using the requested white-and-blue direction and semantic color tokens.
