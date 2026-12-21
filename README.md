# For Rosemary

[View the dedication](https://deeek.org/my-love/)

This repository builds a single illustrated page for phones and computers. The artwork lives in `assets/terrace/` and the page in `apps/dedication/`.

With Node 24, run `npm ci`, then `npm run build:pages`. Use `npm run preview:pages` for a local preview at `/my-love/`. Install Chromium with `npx playwright install chromium` and run `npm run test:pages` to check the page at five screen sizes.

The [Pages workflow](.github/workflows/pages.yml) deploys only `dist-pages/` on pushes to `main`.
