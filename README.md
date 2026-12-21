# For Rosemary

[Public dedication](https://deeek.org/my-love/) · [Private studio guide](docs/studio.md) · [Christmas archive](archive/christmas/README.md)

The birthday gallery and editor run privately. Pushing to `main` publishes only the illustrated dedication to GitHub Pages.

## Where things live

| Folder | Contents |
| --- | --- |
| [apps/gallery](apps/gallery/) | The 3D walk, paintings and [Tavern scene](apps/gallery/tavern/) |
| [apps/studio](apps/studio/) | Editor interface and design notebook styles |
| [apps/dedication](apps/dedication/) | Public landing page |
| [assets](assets/) | Shared illustrations and terrace backgrounds |
| [scripts](scripts/) | Builds, studio server, gallery data and service configuration |
| [tests](tests/) | Browser and access checks for the current apps |
| [docs](docs/) | Studio guide and local design notebook |
| [archive/christmas](archive/christmas/) | Original story, lock screen, encrypted content and its own tests |
| `private/` | Local originals, gallery drafts, uploads and history |

## Working locally

Use Node 22.12+ and run `npm ci` from the repository root. Browser tests use Chromium. Install it with `npx playwright install chromium` if needed.

| Task | Command |
| --- | --- |
| Start the private editor | `npm run studio` |
| Refresh the standalone gallery | `npm run build:gallery` |
| Check the editor and access rules | `npm run test:studio` |
| Walk through the latest gallery export | `npm run test:gallery` |
| Build and verify the dedication | `npm run build:pages && npm run test:pages` |
| Preview the dedication at `/my-love/` | `npm run preview:pages` |
| Build the locked Christmas archive | `npm run build:christmas` |

On the gallery computer, the studio normally runs as a service. Open [the editor](http://127.0.0.1:4317/), [the gallery](http://127.0.0.1:4317/preview) or [the design notebook](http://127.0.0.1:4317/design). See the [studio guide](docs/studio.md) for Tailscale, editing and backup instructions.

## Privacy and deployment

A fresh clone can build the dedication and the locked Christmas archive. The studio and gallery also need the local files. Back up `private/`, `docs/design.md`, `docs/design/`, `docs/Birthday-Galleries.md` and `docs/archive/` privately. The folders `preview/` and `dist/` can contain unencrypted gifts and screenshots.

[GitHub Actions](.github/workflows/pages.yml) uploads only `dist-pages/`. The account domain already serves the project path, so leave the repository custom domain blank.
