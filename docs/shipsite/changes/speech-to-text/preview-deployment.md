# Speech to Text preview deployment

## Purpose

The `Preview static site` workflow publishes the static multi-page site to GitHub Pages under one deterministic repository base path. The same base path is used by the homepage, nested pages, shared assets, sitemap, robots file, and deployment record, so the site's existing relative links remain valid in the preview.

## Preview URL

For `yufe99/speech-to-text`, the stable project preview URL is:

```text
https://yufe99.github.io/speech-to-text/
```

The workflow derives this URL from `GITHUB_REPOSITORY_OWNER` and the repository name. The `github-pages` environment records this exact base URL together with the source SHA.

## Publication scope

The workflow copies these repository paths into the deployment artifact:

- `index.html`
- `pages/**`
- `assets/speech-to-text/**`
- `sitemap.xml`
- `robots.txt`

It also adds `preview-deployment.json`, containing the preview URL and source SHA. Before publishing, the workflow verifies that every required file exists and that local `href` and `src` values resolve within the repository.

For the preview only, the workflow rewrites the sitemap locations to the actual published file paths and updates `robots.txt` to point to the preview sitemap. The production source files are not modified.

## Verification record

After deployment, the workflow requests the following resources over HTTP:

- Homepage
- Five core pages
- Five scenario pages
- Shared CSS and JavaScript
- `sitemap.xml`
- `robots.txt`
- `preview-deployment.json`

It also checks that every published page route occurs in the preview sitemap and that `robots.txt` references that sitemap. Results are written to `preview-verification-${GITHUB_SHA}.txt` and uploaded as the `preview-verification-${GITHUB_SHA}` workflow artifact. The same URL, source SHA, deployment URL, and verification result are included in the workflow summary.

## Repository requirements

GitHub Actions must be enabled, and the repository must permit GitHub Pages deployments with `pages: write` and `id-token: write` permissions. The workflow requests Pages enablement and publishes through the supported GitHub Pages actions.
