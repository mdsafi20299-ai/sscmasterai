# SSC Master AI

SSC Master AI is a React, TypeScript and Vite application for SSC learning, practice, AI-assisted study and student tools.

## GitHub-first development

GitHub is the source of truth for code changes, reviews, automated checks and preview deployments.

### Run locally

```bash
git clone https://github.com/mdsafi20299-ai/sscmasterai.git
cd sscmasterai
npm ci
npm run dev
```

### Verify changes

```bash
npm test
npm run build
```

Pull requests targeting `main` run the GitHub Actions workflow **SSC Master AI CI**. It installs dependencies, runs the unit tests, lints changed source files and builds the production app.

### Update the GitHub Preview

After the GitHub Pages workflow is available on the default branch:

1. Open the repository's **Actions** tab.
2. Select **Update GitHub Preview**.
3. Click **Run workflow** and confirm the default branch.
4. Wait for the build and deploy jobs to complete.
5. Open the deployed URL shown in the completed **Deploy GitHub Preview** job.

A push to `main` also triggers the preview deployment automatically. The preview is built from the repository's current `main` code; it does not deploy unmerged pull-request changes.

## Deployment notes

- GitHub Pages serves the built frontend as a static site.
- Server-side APIs, database services, authentication providers and secret credentials must remain configured in their respective backend services. Never commit API keys, service-role keys or private credentials.
- The GitHub Pages preview is not a replacement for backend hosting or native Android/iOS builds.
- Keep changes on a feature branch and merge a pull request only after reviewing its checks.
