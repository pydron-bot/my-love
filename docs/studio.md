# Birthday gallery and private studio

Run commands from the [repository root](../README.md).

## Opening the studio

The gallery computer runs the editor as a systemd user service. On that computer, open [Gallery studio](http://127.0.0.1:4317/). On another device, connect to Tailscale with the gallery owner's account. In the browser, use `http://` followed by the gallery computer's Tailscale IPv4 address and `:4317/`. Use `/preview` for the walk, `/design` for the current design notebook and `/outline` for the original brief. Keep the gallery computer powered on and connected.

Open `/preview#tavern` for the fixed-camera dinner scene. The shortcut finds the first visible Tavern painting with the quartet enabled. Without one, the gallery opens at the entrance. Drag or use the arrow keys to look, tap to zoom and press Escape to return to the painting. The motion and sound controls are independent. The photo button appears when the painting includes the original proposal keepsake.

The service binds to loopback and the configured Tailscale address. For remote requests it checks the client's socket address with the local Tailscale daemon and accepts only untagged devices under the configured login. The browser uses HTTP inside Tailscale. There is no separate editor password. Local users of this computer can also open the editor. Keep the editor off public proxies and never forward its port on the router.

Use `systemctl --user status rosemary-gallery.service` to check the service, `systemctl --user restart rosemary-gallery.service` to reload code changes, or `systemctl --user disable --now rosemary-gallery.service` to stop it and turn off automatic startup. To start it again use `systemctl --user enable --now rosemary-gallery.service`. The installed unit is based on `scripts/rosemary-gallery.service`. Its private configuration is in `~/.config/rosemary-gallery/tailnet.env`, with `GALLERY_TAILNET_IP` and `GALLERY_TAILNET_LOGIN`. If the host is re-enrolled in Tailscale, verify those values before restarting. Keep the configuration outside Git.

For a local-only development session with the service stopped, use Node 22.12+ and run `npm run studio` from the project directory after installing dependencies. The default command listens only on loopback when the Tailscale settings are absent. Run `node tests/studio-access.mjs` to check the remote identity rules.

## Making edits

1. Choose a gallery in the left column. Edit the name, opening inscription and setting. In marble rooms you can change the color palette.
2. Select a painting and scroll down. Choose artwork or upload a JPG, PNG or WebP photo. The gold frame crops from the center. Use **Keepsakes** below the message to include the uncropped photo or add a voice memo, video or text. Give each one a caption.
3. To add another tribute, open the floating gallery and use **Add painting**. Set the title to a short word, paste the message and pick a photo. Leave contributors’ names out. Voice and photo files may identify someone, including through metadata. Review the files before using them.
4. Choose the interaction for each memory. An album uses the keepsakes as pages, a ticket collection uses them as tickets and a decorated tree reveals the keepsakes. The garden uses its first image and note as the background and reflection. Additional garden notes are optional. Put the YouTube video ID from after `v=` in the music fields.
5. Use the up and down arrows to reorder items. The guide lists every painting. The walk shows four at a time and changes the wall as you continue. A new gallery starts hidden. Uncheck **Hide in preview & export** when ready.
6. Choose **Save changes** or press Ctrl+S. **Preview**, **Preview this room** and **Download HTML** save your edits first. **History** loads an earlier draft into the editor. Save again to restore it. Keep a separate private backup of the originals and the gallery folder.

## Files and privacy

Edit `docs/design.md` for the overview and `docs/design/` for the seven gallery notes and preparation checklist. The studio reads these Markdown files on each visit. The original outline is preserved in `docs/Birthday-Galleries.md`.

The studio updates `private/gallery/story.json`, stores new files in `private/gallery/uploads/` and saves earlier drafts in `private/gallery/history/`. Removing a keepsake leaves the file available for earlier drafts. These paths and `private/keepsakes/` stay outside Git. A clone without the private files cannot run this studio. Include the private `docs/` files, `private/gallery/` folder and original `private/keepsakes/` in your private backup.

**Download HTML** makes a standalone copy of the visible galleries. Keep this file private. It is unencrypted, and its contents can be read by anyone with the file. No publishing happens in this editor. GitHub Pages builds only the public dedication. The local studio accepts JPEG, PNG, WebP, M4A, MP3, MP4 and WebM files up to 50 MB each. The standalone export allows 100 MB total referenced media before encoding. Use short clips and web-sized images for phones.

Run `npm run build:gallery` to recreate `preview/Rosemary Gallery.html` from saved edits. The current copy does not change until you rebuild or download again. Run `npm run test:studio` to check access and test edits on a copy of the draft. The sample walkthrough in `npm run test:gallery` expects the original seven-room order and example interactions. Both tests use Playwright Chromium.

## Restoring an older private backup

Keep the design files in `docs/`. If your backup uses the original layout, restore these paths into the new folders before starting the studio. Keep any newer drafts and photos when combining backups.

| Previous path | Current path |
| --- | --- |
| `gallery/art/` | `private/gallery/` |
| `src/keepsakes/` | `private/keepsakes/` |
| `src/personal.js` | `private/personal.js` |
