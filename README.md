# The Laboratory By Aadi

A quiet, responsive essay home built with React, Vite, and Supabase. Cloudflare Pages can host the static build.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install` and `npm run dev`.
3. The local notebook includes a clearly marked sample post and illustration for preview. Demo content is only included during local development and is not part of production builds.

## Connect Supabase

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/schema.sql`](supabase/schema.sql) to create the public essays table, image fields, public image bucket, and read-only policy. It is safe to run again on an existing table.
3. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the project URL and publishable key (a legacy anon key also works).
4. Deploy the site to Cloudflare Pages and set these server-side secrets under **Settings → Variables and Secrets** for the Pages project: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `EDITOR_TOKEN`. Use the same Supabase project as the `VITE_` settings. Generate a private token with `openssl rand -hex 32`, save it as `EDITOR_TOKEN`, and open `https://your-site.pages.dev/studio/#<that-token>` to publish. Keep the token private. It is read from the URL fragment, so the browser does not send it as part of the page request.
5. In the editor, add a title, optional subtitle, writing, and optionally one JPG, PNG, or WebP image. The publish date, reading time, and card excerpt are generated automatically.

The browser key is designed for public reads and is protected by row-level security. Never put the `service_role` key in a `VITE_` variable or browser code. The Cloudflare Pages Function uses it on the server to save posts and upload images.

## Deploy to Cloudflare Pages

Connect this repository to a Pages project and set the build command to `npm run build` and the output directory to `dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Pages project's environment variables for both production and preview builds, then deploy. The `public/_redirects` file keeps the single-page reader routes working on refresh.

## Reading experience

The writing page presents published essays in a simple list. The Reading menu offers three page colors and adjustable essay text size; those preferences are saved in the browser. The publisher is available at `/studio/` and accepts posts through a private URL token.
