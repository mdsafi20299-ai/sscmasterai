# SSC Master AI

SSC Master AI is a React, TypeScript and Vite application for SSC learning, practice, AI-assisted study and student tools.

## Development with GitHub and Lovable

This repository supports a **GitHub + Lovable** workflow. GitHub stores the source code, branches, pull requests and automated checks. Lovable remains available as a visual editor and AI-assisted development environment for the connected project.

- **Open the Lovable project:** [SSC Master AI on Lovable](https://lovable.dev/projects/0618daf8-4f26-4c89-be41-ea978ba5e3b3)
- **Open the GitHub repository:** [mdsafi20299-ai/sscmasterai](https://github.com/mdsafi20299-ai/sscmasterai)

### Keep both environments in sync

1. Connect the Lovable project to this GitHub repository using Lovable's GitHub integration.
2. Use Lovable to visually edit and preview the app when that workflow is useful. Changes made in the connected Lovable project can be committed and synchronized to its linked GitHub repository.
3. Use GitHub branches and pull requests for code review and controlled changes. Changes pushed or merged to the connected default branch can sync back to Lovable according to the project's GitHub connection and sync settings.
4. Avoid making conflicting edits to the same files in both environments at the same time. Check the latest commit and sync status before switching editors.

GitHub remains the review and CI record for changes made on feature branches. Lovable's in-editor preview is separate from GitHub Actions and may require its own project/backend configuration.

## 100-game learning zone

The `/fun-games` experience exposes every entry in `src/data/funGamesCatalog.ts` (currently 113 catalog games), class-aware educational game modes, score history and challenge play. Every catalog entry has a generated universe profile in `src/data/gameWorldProfiles.ts`, including its own city/zone identity, hero and companion, role, ability, mission brief, equipment, collectibles, hazards, stage names, camera, visual direction, soundscape and palette. The game detail screen displays that identity and its mission/stage brief. Every profile now uses title-specific world/city, hero, companion, ability and stage labels, plus a deterministic per-game palette. The play screen also provides interactive signature mini-game loops for word, math, memory, collection, puzzle, creative, reaction, typing, geography and movement categories; runner, flight and non-graphic duel retain their dedicated arcade controls. This is an expanding web-game foundation, not a claim that every catalog entry has a bespoke 3D mesh, hand-authored map, original soundtrack or independent physics simulation. Those asset-heavy tracks require separate production and review. Vitest coverage checks profile uniqueness, catalog coverage and answerable challenges.

## Run locally

Install Node.js, then run:

```bash
git clone https://github.com/mdsafi20299-ai/sscmasterai.git
cd sscmasterai
npm ci
npm run dev
```

## Verify changes

```bash
npm test
npm run build
```

Pull requests targeting `main` run the GitHub Actions workflow **SSC Master AI CI**. It installs dependencies, runs unit tests, lints changed source files and builds the production app.

## Update the GitHub Preview

After the **Update GitHub Preview** workflow is present on the repository's default branch and GitHub Pages is enabled:

1. Open the repository's **Actions** tab.
2. Select **Update GitHub Preview**.
3. Click **Run workflow** and confirm the default branch.
4. Wait for both build and deploy jobs to complete.
5. Open the deployed URL shown in the completed **Deploy GitHub Preview** job.

A push to `main` also triggers the preview deployment automatically. This preview is built from the repository's current `main` branch; it does not deploy unmerged pull-request changes.

## Deployment notes

- GitHub Pages hosts the static frontend only.
- Supabase, authentication, server-side functions, database services and other APIs must remain configured in their respective services.
- Keep API keys, Supabase service-role keys and other private credentials out of GitHub commits. Use the appropriate backend secrets/configuration.
- GitHub Pages does not replace backend hosting or native Android/iOS builds.
- Review pull-request checks and migration requirements before merging changes into `main`.
