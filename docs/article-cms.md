# Browser article editor

The `/admin` Article Studio stores drafts and published article data in Cloudflare D1. Published articles are exported during a Cloudflare Pages build and become static pages at `https://hellomacha.com/{slug}`. No Supabase or MDX editing is needed for new articles. Existing MDX articles remain unchanged and are not imported into the editor.

## One-time Cloudflare setup

1. Apply the schema migrations to the configured remote `hellomacha-content` D1 database:

   ```powershell
   npx wrangler d1 migrations apply hellomacha-content --remote
   ```

2. Create the R2 bucket used for article images:

   ```powershell
   npx wrangler r2 bucket create hellomacha-article-images
   ```

   The `CMS_IMAGES` binding in `wrangler.toml` must point to this bucket in both production and preview environments.
3. Create a Cloudflare Access self-hosted application for the production Pages domain. Protect `/admin*` and `/api/admin/*`; allow only the authorized editor identity. The admin page is noindexed, but that is not an access control.
4. In the Pages production environment, set:
   - `CF_ACCESS_ISSUER`: the Cloudflare Access team issuer URL, such as `https://<team-name>.cloudflareaccess.com`
   - `CF_ACCESS_AUD`: the Access application's audience tag
   - `CMS_ADMIN_EMAIL`: the exact email allowed to manage articles
   - `PAGES_DEPLOY_HOOK_URL`: a secret containing the Pages production deploy-hook URL
   - `CMS_SCHEDULE_TOKEN`: a long random secret used to authorize the scheduled-publishing endpoint
5. Ensure the Pages Functions D1 binding is named `CMS_DB`. The binding and database ID are declared in `wrangler.toml`.
6. For the first deployment only, set the Pages build variable `CMS_ALLOW_EMPTY_EXPORT=true` so the build can proceed before the public export endpoint exists. Remove this variable immediately after the first successful deployment. Later builds fail on API errors so published content is not silently omitted.
7. Confirm `PAGES_DEPLOY_HOOK_URL` is a Cloudflare Pages deploy hook for this project and the `main` branch. The `/api/admin/publish/:id` endpoint reports that a rebuild was requested when the hook returns a successful response; verify a **Deploy Hook** source appears in the Pages deployment log after publishing.
8. In GitHub repository settings, add an Actions secret named `CMS_SCHEDULE_TOKEN` with the same value configured in the Pages production environment. The `Publish scheduled articles` workflow checks for due articles every five minutes. Keep `/api/cron/publish-scheduled` outside Cloudflare Access; it is protected by the bearer token. The workflow can also be run manually from the Actions tab.
9. Set the Pages build command to `npm run build` and the output directory to `out`, so each deploy-hook build exports the latest CMS articles before generating the static site.

The admin API fails closed until Access issuer, audience, and authorized email are configured. Never expose the deploy-hook URL in client code or commit it to the repository. Apply pending D1 migrations before deploying code that uses newly added CMS fields.

## Writing and publishing

Open `/admin` after signing in through Cloudflare Access. The editor supports formatted text, headings, lists, links, tables, and uploaded images. Drafts autosave in D1 and locally in the browser. The settings drawer contains SEO fields, author and reviewer credentials, sources, FAQs, canonical/noindex controls, and image metadata. Table of contents and FAQ structured data are generated for article pages.

### Publish an article to the live site

1. Deploy this Article Studio branch to the production Pages project (normally by merging it into the configured production branch). Apply the D1 migration and create the R2 bucket before that deployment.
2. In Cloudflare Pages, create a **Deploy hook** for the production branch and set its URL as the `PAGES_DEPLOY_HOOK_URL` secret in the Pages production environment. Also complete the Cloudflare Access and environment-variable setup above. Publishing returns an error if the deploy hook is missing or is not a Pages hook.
3. In `/admin`, finish the publish checklist and click **Publish**. The API validates the article, marks it published in D1, then calls the deploy hook. This starts a production build; it does not change the already-built static site instantly.
4. Check the Cloudflare Pages deployment log and wait for the deployment to succeed. The article URL and homepage listing are live after that build completes. If the hook request fails, publishing reports an error; retry **Publish** to start the build again.

Publishing or scheduling requires at least 500 words. Choose a future date and time in IST to schedule an article; the GitHub Actions workflow checks every five minutes, marks due articles as published, and starts a Pages rebuild. Scheduled articles likewise appear after that deployment completes. Schedules can be changed or cancelled while the article remains a draft. Use a unique lowercase, hyphen-separated slug. A slug that conflicts with an existing MDX article, standalone page, or app route causes the build to fail rather than replacing that page.

## Local checks

`npm run build` skips the CMS API fetch outside Cloudflare Pages. To test a deployed export endpoint explicitly, set `CMS_EXPORT_URL` before running the build. Published records are fetched without caching from `/api/public/articles` during Cloudflare Pages builds and included in the homepage, Learn hub, topic pages, sitemap, RSS feed, and static article routes. The homepage also refreshes a lightweight published-article index from `/api/public/articles?index=1` after load, so newly published articles can appear there even if the cached static homepage predates the latest CMS export.
