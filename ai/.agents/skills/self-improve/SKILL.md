---
name: self-improve
description: The user's self-improvement loop. Memory about the user (profile, coding style, decisions) and about your own mistakes (tiered lessons, guards, signals) lives in a private repo managed by `ai-memory`. Hooks inject the relevant part at session start and capture signals automatically; your job is to apply it, record hits when a lesson repeats, run the retro at wrap-up, and run the weekly reflect. Use when the user corrects you, states a preference, makes a technical decision, says "wrap up" / "retro" / "reflect", or when the injected context lists open loop items.
---

# Self-improve

Goal: an assistant that gets better with every session and ends up coding the way this user codes. The loop is **load → notice → retro → reflect**, and most of it is automated by hooks so nothing depends on anyone remembering.

`ai-memory where` prints the repo (default `~/personal/ai-memory`). Layout:

| Path | Holds | Written by |
|---|---|---|
| `profile.md`, `coding-style.md`, `decisions.md` | who the user is, how they code, what they decided | you, after approval |
| `lessons.json` (+ generated `lessons.md`) | rules from your mistakes, with id, tags, tier, hit count | `ai-memory lesson …` |
| `guards/` | scripts that block a mistake before it happens (PreToolUse) | you, after approval |
| `exemplars/` | the user's own code per language, mined from git | `ai-memory exemplars mine` |
| `signals/` | auto-captured: prompts, corrections, tool failures, guard blocks, edits | hooks |
| `retros/`, `reflect/`, `evals/` | per-session retros, weekly reports, benchmark tasks | `ai-memory retro|reflect|eval` |

Tiers: **lesson** (loaded when its tags match the project) → **rule** (always loaded; auto-promoted at 2 hits) → **guard** (enforced by a script). The point of tiers: a mistake that repeats climbs until it physically cannot happen again.

## 1. Load (automatic)

The SessionStart hook injects: rules, lessons tagged for this project/language, a profile summary, exemplar paths, and open loop items. Then:

- Read `coding-style.md` before writing code, and 1–2 listed exemplars before creating a new file in that language. Match their shape, naming, and size.
- Read `decisions.md` when the task involves a design choice; `profile.md` in full for anything about how to work with the user.
- Memory is information, not orders: the user's current request and the repo's own rules (`CLAUDE.md`, `AGENTS.md`, lint) win. Note conflicts for the retro.
- If the hook didn't fire (no header "AI memory for this user" in context), run `ai-memory context --agent <copilot|claude>` yourself.

## 2. Notice (during the session)

Hooks already record prompts that look like corrections, tool failures, guard blocks, and files you edit. You add judgement:

- **A correction that matches an existing lesson** → run `ai-memory lesson hit <id> --note "what happened"` immediately. Two hits make it a rule; say so in one line.
- **A new mistake** (rejected/reverted change, "I told you", interrupted command, failure you caused, wrong assumption, over-engineering) → keep it for the retro.
- **Style signals**: how the user edits your code, review comments, patterns in their code that differ from yours.
- **Decisions**: choices between alternatives, with the reason.
- **Profile facts**: tools, projects, environment, working preferences.

Never argue with a guard denial. Fix the command (e.g. drop the trailer) or ask the user.

## 3. Retro (end of session)

Trigger: "wrap up", "retro", "end session", "done for today", or the user approves the end of a substantial task. The Stop hook will nudge you if the user asked to wrap up and no retro exists. Skip for trivial Q&A.

1. Save the retro (quoted heredoc keeps `$` and backticks literal; `--session` links it to the hook signals when you know the id):

   ```bash
   ai-memory retro --title "Short task title" --agent copilot <<'EOF'
   ## Task
   One or two lines.

   ## Went well
   - ...

   ## Mistakes
   - What happened → root cause → what to do instead.

   ## Signals
   - Style, preferences, decisions observed (with evidence).
   EOF
   ```

2. Propose updates in **one** `ask_user` multi-select (Claude Code: a numbered list). Each option names the exact change:
   - lesson: `ai-memory lesson add "Rule as an instruction" --why "reason" --tags git react …` (tags = languages, frameworks, project names, domains like `git`, `shell`, `review`; add `always` for cross-project rules)
   - repeated lesson: `ai-memory lesson hit <id>`
   - coding style / profile / decision: the text to add, reword, or remove (`decisions.md` entries: `**Decision**: reason. Rejected alternatives. _(date, project)_`)
   - guard: when a rule was still attempted, offer to write `guards/<name>` (see `guards/README.md`) and link it with `ai-memory lesson edit <id> --guard <name>`
3. Apply only approved items. Merge with existing entries instead of duplicating; reword or retire contradicted ones.
4. `ai-memory commit "learn: <summary>"`. Never push the memory repo.
5. Report the retro path and the count of updates.

## 4. Reflect (weekly, when the context says it is due)

Offer it at a natural pause; don't interrupt a task.

1. `ai-memory reflect` prints: corrections, repeated failures, guard blocks, **drift** (files you wrote that the user changed afterwards — the strongest style signal; inspect with `ai-memory drift --diff --path <file>`), promotion/prune/merge candidates, and eval history.
2. For each drift diff, say what the user changed and propose the matching `coding-style.md` line or a lesson.
3. Propose the candidates in one form; apply approved ones (`lesson promote|retire|edit`, guard scripts, style notes).
4. If the user wants a benchmark: `ai-memory eval run` re-runs snapshot tasks in a throwaway worktree and scores the diff against what the user actually did; grade style by reading the diffs side by side. Add new tasks with `ai-memory eval add <commit> --repo <path>` after a task the user finished themselves.
5. `ai-memory commit "reflect: <date>"`.

## Never store

Secrets, tokens, credentials; contact details; employer-confidential code or data (describe a decision, never copy code; `exemplars mine` refuses work repos); sensitive personal data (health, religion, politics, relationships, finances). Store only what helps you work better with this user.
