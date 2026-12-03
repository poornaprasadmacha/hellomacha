# Browser article editor

The `/admin` Article Studio stores drafts and published article data in Cloudflare D1. Published articles are exported during a Cloudflare Pages build and become static pages at `https://hellomacha.com/{slug}`. No Supabase or MDX editing is needed for new articles. Existing MDX articles remain unchanged and are not imported into the editor.

## One-time Cloudflare setup

1. The schema migration has been applied to the configured remote `hellomacha-content` D1 database. For another environment, apply it with:

   ```powershell
   npx wrangler d1 migrations apply hellomacha-content --remote
   ```

2. Create a Cloudflare Access self-hosted application for the production Pages domain. Protect `/admin*` and `/api/admin/*`; allow only the authorized editor identity.
3. In the Pages production environment, set:
   - `CF_ACCESS_ISSUER`: the Cloudflare Access team issuer URL, such as `https://<team-name>.cloudflareaccess.com`
   - `CF_ACCESS_AUD`: the Access application's audience tag
   - `CMS_ADMIN_EMAIL`: the exact email allowed to manage articles
   - `PAGES_DEPLOY_HOOK_URL`: a secret containing the Pages production deploy-hook URL
4. Ensure the Pages Functions D1 binding is named `CMS_DB`. The binding and database ID are declared in `wrangler.toml`.
5. For the first deployment only, set the Pages build variable `CMS_ALLOW_EMPTY_EXPORT=true` so the build can proceed before the public export endpoint exists. Remove this variable immediately after the first successful deployment. Later builds fail on API errors so published content is not silently omitted.
6. Confirm `PAGES_DEPLOY_HOOK_URL` is a Cloudflare Pages deploy hook for this project and the `main` branch. The `/api/admin/publish/:id` endpoint reports that a rebuild was requested when the hook returns a successful response; verify a **Deploy Hook** source appears in the Pages deployment log after publishing.

The admin API fails closed until Access issuer, audience, and authorized email are configured. Never expose the deploy-hook URL in client code or commit it to the repository.

## Writing and publishing

Open `/admin` after signing in through Cloudflare Access. The editor supports formatted text, headings, lists, links, and images. Drafts are saved in D1. The SEO panel includes page title, meta description, focus keyword, summary, category, tags, featured image, author, and a search-result preview.

Publishing requires at least 500 words. The Pages deploy hook then starts a rebuild; the new static article appears when that deployment completes. Use a unique lowercase, hyphen-separated slug. A slug that conflicts with an existing MDX article, standalone page, or app route causes the build to fail rather than replacing that page.

## Local checks

`npm run build` skips the CMS API fetch outside Cloudflare Pages. To test a deployed export endpoint explicitly, set `CMS_EXPORT_URL` before running the build. Published records are fetched without caching from `/api/public/articles` during Cloudflare Pages builds and included in the homepage, Learn hub, topic pages, sitemap, RSS feed, and static article routes.
