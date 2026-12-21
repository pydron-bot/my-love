# For Rosemary

## GitHub Pages

Push to `main` to publish [For Rosemary](https://deeek.org/my-love/). The public page displays only the dedication on the illustrated terrace. GitHub Actions uploads `dist-pages/` from the static `dedication/` entry point. The account domain already serves project paths, so leave the repository custom domain blank.

Run `npm run build:pages`, then `node tests/dedication.mjs` to verify the public page or `npm run preview:pages` to see it at `/my-love/`.

## Archived Christmas story

Use `node scripts/build-christmas.mjs` for a separate local copy in `preview/christmas/`. It uses the encrypted files in `sealed/` and is independent of the public deployment.

### Updating the gift

On the computer with the private originals, edit the local story or ornaments. Run `npm run seal:story` to update the encrypted text. If photos or recordings changed, review the files in `src/keepsakes/` and run `npm run seal:story -- --with-media` instead. That option replaces the online media collection with every supported image, video and audio file in that directory. Keep drafts elsewhere.

Run `node scripts/build-christmas.mjs` and test the archived lock and story after changes. Keep the originals, local builds and password out of Git. Run `npm run build` separately to refresh the offline copy.

### Password screen

The local sealing script encrypts the letters and each media item with fresh AES-GCM keys wrapped by the RSA-OAEP public key. The archive build encrypts the interface the same way and combines the encrypted parts into a single download. The browser uses PBKDF2 and the entered password to unwrap the private key locally. Refreshing the page locks the chapter again.

The short date password is for surprise value. GitHub Pages serves public files, and the repository and past revisions are public. Anyone who knows or guesses the date can read the full gift. Only include material you are comfortable protecting with a short date. Removing an item from a future deployment does not erase older encrypted copies.

To test the local archive in Bash, use a hidden prompt.

```bash
read -rs -p 'Gift password: ' code
printf '%s' "$code" | node tests/pages.mjs
unset code
```

To change the six digits, supply the new code to `node scripts/new-lock.mjs` via the same hidden prompt and pipe. Run `npm run seal:story -- --with-media` with the local originals to re-encrypt every part for the new lock. Rebuild and test with that code. Commit the updated `gate/lock.json` and `sealed/` together. Never put the password in source files or workflow arguments.

## Offline edition

Open `preview/For Rosemary.html` in a desktop browser for the offline edition. The file contains all the private material, including any recordings. Keep it and the contents of `dist/` private. The offline edition is separate from GitHub Pages.

## Working locally

Use Node 22.12+ and run `npm ci` followed by `npm run dev`. Vite binds to the local computer. Run `npm run build` to refresh both the standalone file and the static web build in `dist/`. An iPhone can play the static build in Safari once hosted privately. Opening HTML in the Files preview may prevent scripts from running.

`npm test` after building runs a local Chromium walkthrough on phone, tablet and desktop layouts. Install the matching browser first with `npx playwright install chromium` if needed. The test saves private screenshots in `preview/`.

## Personalizing the chapter

Edit `src/personal.js` for the wording and narration scripts. That file, personal media, screenshots and builds are ignored by Git. Back them up privately. A fresh clone uses the password-protected story until you add the local notes file. Its default export is an ordered array of five objects with fields for `id`, `title`, `date`, `text` (paragraphs) and optionally `alt` for the photo.

Add optional media to `src/keepsakes/`. Use each stem once per type, with lowercase extensions. For example, `date.jpg` and `date.m4a` appear with the first date letter. Keep media small since the entire chapter is packaged together. JPEG or WebP photos, short MP4 clips and M4A or MP3 voice memos work best. PNG is also supported.

| File stem | Memory |
| --- | --- |
| music | How you met |
| date | First date |
| ring | Proposal and wedding |
| home | Christmas and family |
| love | Last letter |

Play your recordings using the controls on the letter. The accompaniment quiets during playback. The quartet program, wedding dance and final letter link to YouTube Music. Use the video ID from the YouTube Music watch URL for each song’s `track` value. The instrumental is original. No commercial recordings are bundled.

Use the top left arrow to go back and the hearts to revisit earlier notes. The cover has a restart option after the first note. Only the chapter position is saved locally, where the browser allows storage.

## Friends and family

The tree opens a collection of ornaments after the home letter when `src/keepsakes/ornaments.json` contains contributions. Keep this local file in the ignored keepsakes folder. An empty array `[]` or a missing file leaves the original chapter unchanged. Rebuild to include new messages.

Each ornament displays its `word` as both its label and heading. Keep the `message` anonymous by leaving out signatures and identifying relationships. Use numbered IDs for attachments and keep any contributor list separate from the gift.

```json
[
  {
    "word": "One short description",
    "message": "The person's own words",
    "id": "ornament-01"
  }
]
```

For a Vietnamese message, add `"lang": "vi"` and optionally an English version in `translation`. An optional unique `id` connects the message to files such as `ornament-01.m4a` or `ornament-01.jpg` in the same folder. The hearts fill as Rosemary opens messages during her visit. She can continue to the dance invitation at any point or revisit the collection through the fourth heart in the Tavern.

## Birthday gallery and private studio

### Opening the studio

The gallery computer runs the editor as a systemd user service. On that computer, open [Gallery studio](http://127.0.0.1:4317/). On another device, connect to Tailscale with the gallery owner's account. In the browser, use `http://` followed by the gallery computer's Tailscale IPv4 address and `:4317/`. Use `/preview` for the walk, `/design` for the current design notebook and `/outline` for the original brief. Keep the gallery computer powered on and connected.

Open `/preview#tavern` for the fixed-camera dinner scene. The shortcut finds the first visible Tavern painting with the quartet enabled. Without one, the gallery opens at the entrance. Drag or use the arrow keys to look, tap to zoom and press Escape to return to the painting. The motion and sound controls are independent. The photo button appears when the painting includes the original proposal keepsake.

The service binds to loopback and the configured Tailscale address. For remote requests it checks the client's socket address with the local Tailscale daemon and accepts only untagged devices under the configured login. The browser uses HTTP inside Tailscale. There is no separate editor password. Local users of this computer can also open the editor. Keep the editor off public proxies and never forward its port on the router.

Use `systemctl --user status rosemary-gallery.service` to check the service, `systemctl --user restart rosemary-gallery.service` to reload code changes, or `systemctl --user disable --now rosemary-gallery.service` to stop it and turn off automatic startup. To start it again use `systemctl --user enable --now rosemary-gallery.service`. The installed unit is based on `scripts/rosemary-gallery.service`. Its private configuration is in `~/.config/rosemary-gallery/tailnet.env`, with `GALLERY_TAILNET_IP` and `GALLERY_TAILNET_LOGIN`. If the host is re-enrolled in Tailscale, verify those values before restarting. Keep the configuration outside Git.

For a local-only development session with the service stopped, use Node 22.12+ and run `npm run studio` from the project directory after installing dependencies. The default command listens only on loopback when the Tailscale settings are absent. Run `node tests/studio-access.mjs` to check the remote identity rules.

### Making edits

1. Choose a gallery in the left column. Edit the name, opening inscription and setting. In marble rooms you can change the color palette.
2. Select a painting and scroll down. Choose artwork or upload a JPG, PNG or WebP photo. The gold frame crops from the center. Use **Keepsakes** below the message to include the uncropped photo or add a voice memo, video or text. Give each one a caption.
3. To add another tribute, open the floating gallery and use **Add painting**. Set the title to a short word, paste the message and pick a photo. Leave contributors’ names out. Voice and photo files may identify someone, including through metadata. Review the files before using them.
4. Choose the interaction for each memory. An album uses the keepsakes as pages, a ticket collection uses them as tickets and a decorated tree reveals the keepsakes. The garden uses its first image and note as the background and reflection. Additional garden notes are optional. Put the YouTube video ID from after `v=` in the music fields.
5. Use the up and down arrows to reorder items. The guide lists every painting. The walk shows four at a time and changes the wall as you continue. A new gallery starts hidden. Uncheck **Hide in preview & export** when ready.
6. Choose **Save changes** or press Ctrl+S. **Preview**, **Preview this room** and **Download HTML** save your edits first. **History** loads an earlier draft into the editor. Save again to restore it. Keep a separate private backup of the originals and the gallery folder.

### Files and privacy

Edit `gallery/art/design.md` for the overview and `gallery/art/design/` for the seven gallery notes and preparation checklist. The studio reads these Markdown files on each visit. The original outline is preserved in `gallery/art/Birthday-Galleries.md`.

The studio updates `gallery/art/story.json`, stores new files in `gallery/art/uploads/` and saves earlier drafts in `gallery/art/history/`. Removing a keepsake leaves the file available for earlier drafts. These paths and `src/keepsakes/` stay outside Git. A clone without the private files cannot run this studio. Keep the local `gallery/art/` folder, including its textures and images, and the original `src/keepsakes/` in your private backup.

**Download HTML** makes a standalone copy of the visible galleries. Keep this file private. It is unencrypted, and its contents can be read by anyone with the file. No publishing happens in this editor. GitHub Pages builds only the public dedication. The local studio accepts JPEG, PNG, WebP, M4A, MP3, MP4 and WebM files up to 50 MB each. The standalone export allows 100 MB total referenced media before encoding. Use short clips and web-sized images for phones.

Run `npm run build:gallery` to recreate `preview/Rosemary Gallery.html` from saved edits. The current copy does not change until you rebuild or download again. Run `node tests/studio.mjs` to test edits on a copy of the draft. The sample walkthrough in `node tests/gallery.mjs` expects the original seven-room order and example interactions. Both tests use Playwright Chromium.
