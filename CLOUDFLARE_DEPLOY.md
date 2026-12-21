# Cloudflare deployment

## Build configuration

In Cloudflare Workers Builds, use:

- Root directory: `/`
- Build command: `bun run build`
- Deploy command: `bun run deploy`

Do not use `npx wrangler deploy` directly: it bypasses the deployment preflight and D1 migration step.

## Required Cloudflare resources

Create or confirm these resources in the same Cloudflare account:

- D1 database: `dad-explore-db`
- R2 bucket: `dad-explore-media`

Copy the D1 database ID from the D1 database details page. Do not put API tokens or passwords in Git.

## Build variables

Add this non-secret build variable in Workers Builds:

- `CLOUDFLARE_D1_DATABASE_ID`: the actual UUID of the existing `dad-explore-db` database.

The deployment script validates this value, creates a temporary Wrangler config using the real ID, applies pending remote D1 migrations, deploys the Worker and static assets, then removes the temporary config.

Cloudflare's build environment must also be authenticated for Wrangler deployment. Keep the existing Cloudflare build authentication/token configuration; never commit credentials.

## First deployment checks

After the deployment succeeds, verify:

- `https://dadexplore.com/`
- `https://dadexplore.com/api/public/bootstrap`
- `https://dadexplore.com/robots.txt`
- `https://dadexplore.com/sitemap.xml`

The admin login requires a first `super_admin` account. Create it using `scripts/bootstrap-admin.mjs` and execute the generated SQL against the remote D1 database. Do not use a sample password or commit the generated SQL.
