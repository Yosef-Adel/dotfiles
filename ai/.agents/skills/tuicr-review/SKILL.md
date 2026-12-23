---
name: tuicr-review
description: Run a review loop with the user in tuicr (terminal diff reviewer) — hand off uncommitted changes for review, read their comments, address each one, reply in tuicr, and repeat until they approve. Use after implementing and verifying a non-trivial change, or when the user says they left review comments in tuicr.
---

# tuicr review loop

The user reviews your uncommitted changes in `tuicr` and leaves comments; you address them and reply in the same review session.

## 1. Hand off

1. Summarise the change in 2–4 lines and say what deserves the closest look.
2. Open tuicr in a new tab beside you (for work that's already committed, use `tuicr -r <revset>` instead of `tuicr -w`):
   - In Herdr (`$HC_TERMINAL_ID` is set), start it as a terminal labelled with your space and a new tab id; Herdr shows it as a new tab in your space. `--no-parent` keeps `hc` from typing notes about it into your prompt.

     ```bash
     hc run --bg --rm --no-parent --cwd "$PWD" \
       --label herdr.space="$(hc get "$HC_TERMINAL_ID" --json | jq -r '.labels["herdr.space"]')" \
       --label herdr.tab="tb$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')" \
       -- tuicr -w
     ```

   - In tmux (`$TMUX` is set): `tmux new-window -c "$PWD" 'tuicr -w'`.
   - Otherwise ask the user to run `tuicr -w` in another terminal.
3. Ask them to quit tuicr (`q`) when they've finished, then reply "done" — or "approved". Wait for that reply; don't poll or sleep. (While tuicr is open it can overwrite replies you add to the session.)

## 2. Read the comments

1. `tuicr review list --repo .` prints this checkout's review sessions as JSON. Take the `local` session with the newest `updated_at`; its `anchor` should be the current branch.
2. `tuicr review comments --repo . --session '<slug>'` prints that session's comments as JSON: `id`, `location`, `path` (null for review-level comments), `start_line`, `end_line`, `side`, `comment_type`, `content`, `created_at`.
3. Handle only new comments. Skip the ones you handled in an earlier round and your own replies; `tuicr review add` prints each reply's `id`, so keep track of them (this output has no author field).

## 3. Address them

- Fix what they asked for. Questions get an answer; change code only if the answer reveals a problem.
- If you disagree, or a comment conflicts with a recorded decision, explain why and let the user decide — never skip a comment silently.
- If a comment is ambiguous, ask instead of guessing.
- Re-run the relevant verification after the fixes.

## 4. Reply in tuicr

Reply to each comment where it was left, so the user sees the answer on their next pass:

```bash
tuicr review add --repo . --session '<slug>' --username 'Copilot' \
  --target-file '<path>' --line <start_line> --side <side> \
  'Fixed: moved the retry logic into useRetry (src/hooks/useRetry.ts:12).'
```

- Range comment (`end_line` > `start_line`): add `--end-line <end_line>`.
- File-level comment (`path` set, no line): pass only `--target-file`.
- Review-level comment (`path` null): drop the target flags.
- Running in Claude Code: use `--username 'Claude'`.
- Keep each reply to one or two lines: what you changed (with file:line), or why you didn't.

Then post a short summary in chat, one line per comment. Add your replies while tuicr is closed, then reopen it for the user's next pass the same way as in step 1 (Herdr, tmux, or ask the user). Hand back as in step 1 (summarise, ask them to quit with `q` and reply "done" or "approved"), and wait.

## 5. Finish

The loop ends when the user approves, in chat or with a review-level comment such as "LGTM" or "approved". Leave the tuicr session as it is; it belongs to the user.
