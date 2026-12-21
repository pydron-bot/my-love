# Working in my-love

- After each completed project change, run the relevant checks, review the staged diff, commit the change and push it to GitHub. Verify the remote branch contains the commit and report any push failure.
- Use the current branch unless the user requests another. Pushing to `main` triggers GitHub Pages. Keep the public deployment limited to the dedication.
- This repository is public. Respect `.gitignore` and keep the private notebook, family stories, original media, credentials and local exports out of commits. If an edit affects only private files, say that it remains local.

## Tools on hive1

Use these instructions when `hostname -s` returns `hive1`. Check the commands in the current shell with `command -v blender agy claude codex`. They are installed under `$HOME/.local/bin`. On other hosts, check what is available locally.

| Tool | How to use it |
| --- | --- |
| Headless Blender | Run `blender --background --factory-startup --python-exit-code 1 --python script.py` for scripted 3D work without a display. |
| Google Antigravity CLI | Use `agy -p "task"` for a single request. |
| Gemini | Run `agy models` to see available model IDs, then use `agy --model "$MODEL_ID" -p "task"` with a Gemini ID. A standalone `gemini` command may be absent. |
| Claude Code | Use `claude -p "task"` for a single request. |
| Codex CLI | Use `codex exec --sandbox read-only "task"` for review or `codex exec --sandbox workspace-write "task"` for scoped edits. |

### Coordinating development

When delegating, run the CLI from the repository root. Give it a specific task, the files it may touch and the expected result. For example, Gemini in Antigravity can run this command if its terminal permissions allow it.

```sh
codex exec --sandbox read-only "Review apps/gallery/tavern/room.js for mobile rendering issues. Report findings only."
```

The lead agent reviews the result, runs the relevant checks and handles the commit and push. Ask helpers to leave edits uncommitted and avoid concurrent edits to the same files. Respect each tool’s sandbox and approval prompts. Keep private photos, messages, credentials and notebook content out of external requests unless the user authorizes sharing them.
