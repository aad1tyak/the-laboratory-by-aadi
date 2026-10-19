# The Laboratory By Aadi

A quiet, responsive essay home built with React, Vite, and Supabase. Cloudflare Pages can host the static build.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install` and `npm run dev`.
3. The site opens with a calm empty notebook until Supabase is connected.

## Connect Supabase

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/schema.sql`](supabase/schema.sql) to create the public essays table and read-only policy.
3. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the project URL and publishable key (a legacy anon key also works).
4. Add essays in the Supabase Table Editor. Set `status` to `published` to make an essay visible. Use a unique URL-friendly `slug`, a short `excerpt`, plain text `body` with blank lines between paragraphs, and optional `tags`.

The browser key is designed for public reads and is protected by row-level security. Never use a `service_role` or secret key in this site.

## Deploy to Cloudflare Pages

Connect this repository to a Pages project and set the build command to `npm run build` and the output directory to `dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Pages project's environment variables for both production and preview builds, then deploy. The `public/_redirects` file keeps the single-page reader routes working on refresh.

## Reading experience

Readers can search essay text and tags, filter by tag, pick a random essay, and explore tags in the idea map. The Reading menu offers three page colors and adjustable essay text size; those preferences are saved in the browser.
