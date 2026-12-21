# Hidden Gems

A responsive Delhi NCR discovery site built with React, Vite, CSS and Leaflet.

## Run locally

Use Node.js 24.

```sh
pnpm install
pnpm dev
```

Open the local address printed by Vite. To build, test and preview the production site locally, run

```sh
pnpm build
pnpm test
pnpm preview
```

If the package runner cannot start in the local project mirror, the same scripts can be run with `node --run build` and `node --run test` after dependencies are installed.

The development and preview servers store community submissions and reviews in `data/community.json`. This file is created on first submission. Back it up if you want to retain local data. Favourites are saved in each visitor’s browser.

## Publish on Vercel

1. Put this project folder in a Git repository and push it to GitHub, GitLab or Bitbucket. Include `public`, `src`, `server`, `api`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `vercel.json` and `index.html`. The ignored `node_modules`, `dist`, `data` and `sources` folders do not need to be uploaded. If this folder has no Git repository yet, create an empty repository on your Git provider, open a terminal here and run

   ```sh
   git init
   git add .
   git commit -m "Prepare Hidden Gems for deployment"
   git branch -M main
   git remote add origin YOUR_REPOSITORY_URL
   git push -u origin main
   ```

   Replace `YOUR_REPOSITORY_URL` with the URL of the empty repository.
2. In Vercel, choose **Add New → Project** and import the repository. Select the folder containing `package.json` as the project root. Vercel should detect Vite and pnpm. The build command is `npm run build` and the output folder is `dist`.
3. Create an Upstash Redis database, for example through Vercel Marketplace. In the project’s environment variables, set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to the database’s REST endpoint and token. Apply them to Production and to Preview if you use preview deployments. Keep these values in Vercel’s environment settings.
4. Deploy. If you added the variables after deploying, redeploy so the functions receive them.
5. Open the deployment and check café search, filters, the map, wishlist and community form. Submit a test entry and reload to confirm it persists. Use a separate database for previews if you want to keep test entries out of production.

The root `api` directory supplies Vercel Functions for shared submissions, images and reviews. Vercel’s local filesystem is not used for persistent storage. Without the Redis variables, community requests report that storage is unavailable. The rest of the site and browser wishlist still work.

Before a public launch, confirm permission to redistribute the listing photos and decide how to handle community moderation. The current site publishes submissions and reviews immediately and has no moderation interface. Large collections may need pagination and dedicated image storage.

## Content and external services

- The café collection contains 32 District-listed outlets across Delhi NCR. The source links are in the details view. Per-person prices are half the listed cost for two. Ratings and hours are snapshots, and missing hours are marked unconfirmed. Vibe tags are editorial suggestions. Map pins show approximate neighbourhood locations.
- Cover photos are sourced from the linked District listings. Original URLs are in `public/cafe-photos/credits.json`. Some chain photos may show a different branch. Confirm usage rights before public redistribution.
- Other curated places are fictional samples with illustrative photos. Community submissions are unverified.
- The map requests OpenStreetMap tiles and shows an illustrative fallback if tiles cannot load. Google Fonts has local system fallbacks.

## Checks

The test suite covers café data, local photo formats, production asset copies when `dist` exists, local persistence and the Vercel storage adapter with a simulated Redis service. Live Vercel and Upstash connectivity must be checked after configuring your own deployment.
