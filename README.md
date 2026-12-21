# For Rosemary

## GitHub Pages

Push to `main` to build and publish [the password-protected story](https://deeek.org/my-love/). The Pages source is GitHub Actions. The account domain already serves project paths, so leave the repository custom domain blank.

Run `npm run build:pages` and `npm run preview:pages` to preview the public build at `/my-love/`. The workflow only uploads `dist-pages/`. The Pages build uses the encrypted letters and media under `sealed/`. It skips the local story module, original photos and public directory. A clean checkout can rebuild and publish without the plaintext or password.

### Updating the gift

On the computer with the private originals, edit the local story or ornaments. Run `npm run seal:story` to update the encrypted text. If photos or recordings changed, review the files in `src/keepsakes/` and run `npm run seal:story -- --with-media` instead. That option replaces the online media collection with every supported image, video and audio file in that directory. Keep drafts elsewhere.

Run `npm run build:pages` and test the lock and story before publishing. Commit the updated encrypted files in `sealed/` along with any code changes. Keep the originals, local builds and password out of Git. Run `npm run build` separately to refresh the offline copy.

### Password screen

The local sealing script encrypts the letters and each media item with fresh AES-GCM keys wrapped by the RSA-OAEP public key. Pages encrypts the interface the same way and combines the encrypted parts into a single download. The browser uses PBKDF2 and the entered password to unwrap the private key locally. Refreshing the page locks the chapter again.

The short date password is for surprise value. GitHub Pages serves public files, and the repository and past revisions are public. Anyone who knows or guesses the date can read the full gift. Only include material you are comfortable protecting with a short date. Removing an item from a future deployment does not erase older encrypted copies.

To test a built copy in Bash, use a hidden prompt. The test accepts the deployed URL as an optional argument after the script name.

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
