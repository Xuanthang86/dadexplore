# Cloudflare deployment

## Build configuration

In Cloudflare Workers Builds, use:

- Root directory: `/`
- Build command: `bun run build`
- Deploy command: `bun run deploy`

Do not use `npx wrangler deploy` directly: it bypasses the deployment preflight and D1 migration step.

## Required resources

Create or confirm these resources:

- Cloudflare D1 database: `dad-explore-db`
- ImageKit.io account for media storage (replaces Cloudflare R2)

Copy the D1 database ID from the D1 database details page. Do not put API tokens, ImageKit private keys, or passwords in Git.

## Build variables & Secrets

Add this non-secret build variable in Workers Builds:

- `CLOUDFLARE_D1_DATABASE_ID`: the actual UUID of the existing `dad-explore-db` database.

Add this Worker secret via CLI (or Cloudflare Workers Settings → Variables and Secrets):

- `IMAGEKIT_PRIVATE_KEY`: private key from ImageKit Dashboard → Developer Options (`npx wrangler secret put IMAGEKIT_PRIVATE_KEY`).
- Optional vars: `IMAGEKIT_URL_ENDPOINT` (fallback for legacy `/api/media/*` URLs) and `IMAGEKIT_UPLOAD_FOLDER` (default `/dad-explore` in `wrangler.jsonc`).

The deployment script validates `CLOUDFLARE_D1_DATABASE_ID`, creates a temporary Wrangler config using the real ID, applies pending remote D1 migrations (including `0006_imagekit_media.sql`), deploys the Worker and static assets, then removes the temporary config.

Cloudflare's build environment must also be authenticated for Wrangler deployment. Keep the existing Cloudflare build authentication/token configuration; never commit credentials.

## First deployment checks

After the deployment succeeds, verify:

- `https://dadexplore.com/`
- `https://dadexplore.com/api/public/bootstrap`
- `https://dadexplore.com/robots.txt`
- `https://dadexplore.com/sitemap.xml`

The admin login requires a first `super_admin` account. Create it using `scripts/bootstrap-admin.mjs` and execute the generated SQL against the remote D1 database. Do not use a sample password or commit the generated SQL.
